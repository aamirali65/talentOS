import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * Phase 8.2: accessibility and responsive review, as a gate rather than a
 * one-off look.
 *
 * The scan is axe-core over the WCAG 2.0 and 2.1 A and AA rule sets on the
 * screens a demo actually visits. It found two real defects the type checker
 * cannot see: `ink-muted` (#7A6A5E) on the sunken well (#F1EAE1) measured
 * 4.34:1 where 4.5 is required, and every page title carried the product twice
 * ("Dashboard — TalentOS · TalentOS") because the root layout appended a
 * template to titles that already named it. A third fix, the skip link, came
 * out of walking the keyboard order by hand: the first tab stop was the logo,
 * so reaching the content on an app screen meant tabbing through the whole
 * sidebar.
 */

const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";
const employerEmail = process.env.E2E_EMPLOYER_EMAIL ?? "";
const employerPassword = process.env.E2E_EMPLOYER_PASSWORD ?? "";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoViolations(page: Page): Promise<void> {
  // The marketing page animates in on scroll; waiting for the load event keeps
  // axe from scanning a half-mounted tree.
  await page.waitForLoadState("load");
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = violations
    .map(
      (v) => `${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target.join(" ")}`,
    )
    .join("\n");

  expect(summary, summary).toBe("");
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scroll: doc.scrollWidth,
      client: doc.clientWidth,
      widest: [...document.querySelectorAll("body *")]
        .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
        .slice(0, 3)
        .map((el) => `${el.tagName.toLowerCase()} ${el.className}`),
    };
  });

  expect(
    overflow.scroll,
    `page is ${overflow.scroll}px wide at a ${overflow.client}px viewport; widest: ${overflow.widest.join(" | ")}`,
  ).toBeLessThanOrEqual(overflow.client + 1);
}

test("the public pages have no accessibility violations", async ({ page }) => {
  for (const path of ["/", "/jobs", "/login", "/signup"]) {
    await page.goto(path);
    await expectNoViolations(page);
  }
});

test("a candidate's screens have no accessibility violations", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  for (const path of [
    "/dashboard",
    "/profile",
    "/profile/cv",
    "/jobs",
    "/applications",
  ]) {
    await page.goto(path);
    await expectNoViolations(page);
  }
});

test("an employer's and an admin's screens have no accessibility violations", async ({
  page,
}) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, employerEmail, employerPassword);
  if (page.url().includes("/onboarding")) {
    await page.getByLabel("Your role at the company").fill("Talent lead");
    await page.getByRole("button", { name: "Save and continue" }).click();
  }
  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 45_000 });
  await expectNoViolations(page);

  await page.goto("/employer/jobs");
  await expectNoViolations(page);

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin/users");
  await expectNoViolations(page);
});

test("no screen scrolls sideways on a 390px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const path of ["/", "/jobs", "/login"]) {
    await page.goto(path);
    await expectNoHorizontalOverflow(page);
  }

  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");
  await sharedSignIn(page, candidateEmail, candidatePassword);
  for (const path of ["/dashboard", "/profile", "/profile/cv", "/applications"]) {
    await page.goto(path);
    await expectNoHorizontalOverflow(page);
  }
});

test("the first tab stop is a skip link that lands on the main landmark", async ({
  page,
}) => {
  for (const path of ["/jobs", "/login"]) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement?.textContent?.trim()),
      `first tab stop on ${path}`,
    ).toBe("Skip to content");

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${path}#main$`));
    expect(
      await page.evaluate(
        () => `${document.activeElement?.tagName}#${document.activeElement?.id}`,
      ),
    ).toBe("MAIN#main");
  }

  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");
  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/dashboard");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe(
    "Skip to content",
  );
});

test("a page title names the product exactly once", async ({ page }) => {
  await page.goto("/login");
  expect(await page.title()).toBe("Sign in — TalentOS");

  await page.goto("/jobs");
  const title = await page.title();
  expect(title.endsWith("— TalentOS")).toBe(true);
  expect(title.split("TalentOS")).toHaveLength(2);
});
