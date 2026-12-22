/*
 * Phase 8.3 performance report: the first-load cost of every route, measured in
 * a real browser against a production build (`npm run build && npm start`),
 * with the HTTP cache switched off so the numbers are bytes that actually
 * crossed the wire.
 *
 *   npm run build
 *   npm start            (leave it running)
 *   npm run perf:report  (exits 1 if a budget is exceeded)
 *
 * The account fixtures are read from the same E2E_* variables the Playwright
 * suite uses; without them the signed-in routes are skipped, not faked.
 *
 * What this cannot tell you: production network latency, a low-end phone's CPU,
 * or anything on Vercel's CDN. It is a regression baseline on this machine.
 */
import { chromium } from "@playwright/test";

const BASE = process.env.PERF_BASE_URL ?? "http://localhost:3000";
const PASSWORD = process.env.E2E_USER_PASSWORD ?? "";

/*
 * Budgets, and why they are these numbers. Every route measured on 2026-12-15
 * shipped 155-180 KB of script and 86 KB of stylesheet, and rendered its largest
 * element in 0.14-1.5 s on this machine. The budget sits a little above that, so
 * it catches a regression that doubles a route rather than failing on noise.
 * The tightest page is /employer/jobs at ~1.5 s LCP: watch that one first.
 *
 * The keys must match the measured field names; the check below throws if a
 * budget has no counterpart, so a renamed metric cannot silently go unchecked.
 */
const BUDGET = {
  jsKb: 220,
  cssKb: 100,
  totalKb: 320,
  lcp: 2000,
  ttfb: 300,
  longTasks: 0,
};

const groups = [
  { email: null, routes: ["/", "/jobs", "/login", "/signup"] },
  {
    email: process.env.E2E_USER_EMAIL,
    routes: ["/dashboard", "/profile", "/applications"],
  },
  {
    email: process.env.E2E_EMPLOYER_EMAIL,
    routes: ["/employer/dashboard", "/employer/jobs"],
  },
  { email: process.env.E2E_ADMIN_EMAIL, routes: ["/admin/users", "/admin/health"] },
];

/** One uncached navigation's numbers, as this page sees them. */
async function sample(page) {
  return await page.evaluate(async () => {
    const nav = performance.getEntriesByType("navigation")[0];
    const resources = performance.getEntriesByType("resource");
    const sum = (type) =>
      resources
        .filter((entry) => (entry.initiatorType || "other") === type)
        .reduce((total, entry) => total + (entry.transferSize || 0), 0);

    const lcp = await new Promise((resolve) => {
      let value = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) value = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      setTimeout(() => resolve(Math.round(value)), 350);
    });

    return {
      ttfb: Math.round(nav.responseStart),
      lcp,
      jsKb: Math.round(sum("script") / 1024),
      cssKb: Math.round(sum("link") / 1024),
      totalKb: Math.round(
        resources.reduce((total, entry) => total + (entry.transferSize || 0), 0) / 1024,
      ),
      longTasks: performance.getEntriesByType("longtask").length,
    };
  });
}

/** Median per metric; bytes and long tasks are taken as the max, which is the safe direction. */
function medianOf(samples) {
  const metrics = Object.keys(samples[0]);
  const result = {};
  for (const metric of metrics) {
    const values = samples.map((entry) => entry[metric]).sort((a, b) => a - b);
    result[metric] =
      metric === "jsKb" ||
      metric === "cssKb" ||
      metric === "totalKb" ||
      metric === "longTasks"
        ? Math.max(...values)
        : values[Math.floor(values.length / 2)];
  }
  return result;
}

const browser = await chromium.launch();
const rows = [];

for (const group of groups) {
  if (group.email && !PASSWORD) {
    console.warn(
      `skipping ${group.routes.length} routes: no password for ${group.email}`,
    );
    continue;
  }

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });

  if (group.email) {
    await page.goto(`${BASE}/login`);
    await page.getByLabel("Email").fill(group.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(/dashboard|admin|onboarding/, { timeout: 60_000 });
  }

  for (const route of group.routes) {
    // Three uncached navigations, reported as the median. A single sample on a
    // machine that is doing something else is not a measurement: it produced a
    // 1.7 s TTFB for one route that settled at 160 ms on the next run.
    const samples = [];
    for (let pass = 0; pass < 3; pass += 1) {
      await page.goto(`${BASE}${route}`, { waitUntil: "load" });
      await page.waitForTimeout(800);
      samples.push(await sample(page));
    }
    rows.push({ route, ...medianOf(samples) });
  }

  await context.close();
}

await browser.close();

const overBudget = [];
for (const row of rows) {
  for (const [metric, limit] of Object.entries(BUDGET)) {
    const measured = row[metric];
    if (typeof measured !== "number") {
      throw new Error(`budget "${metric}" has no measured counterpart (${row.route})`);
    }
    if (measured > limit) {
      overBudget.push(`${row.route} ${metric}=${measured} > ${limit}`);
    }
  }
}

console.table(rows.map((row) => ({ ...row, ...budgetsForDisplay() })));

if (overBudget.length > 0) {
  console.error("\nOver budget:\n" + overBudget.map((line) => `  ${line}`).join("\n"));
  process.exit(1);
}

console.log(`\nAll ${rows.length} routes within budget.`);

/** The limits, printed beside the measurements without overwriting them. */
function budgetsForDisplay() {
  return {
    "budget jsKb": BUDGET.jsKb,
    "budget cssKb": BUDGET.cssKb,
    "budget totalKb": BUDGET.totalKb,
    "budget lcp": BUDGET.lcp,
    "budget ttfb": BUDGET.ttfb,
  };
}
