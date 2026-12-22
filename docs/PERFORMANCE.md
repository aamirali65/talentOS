# Performance

What the application costs to load, measured rather than estimated, the budget it must stay inside,
and what this measurement cannot see.

**Status:** written 2026-12-15 (task 8.3) against `aamir@c40966b`. Every number below comes from
`npm run perf:report` on this machine, against a production build (`npm run build && npm start`),
with the browser's HTTP cache disabled.

Related: [`SECURITY.md`](SECURITY.md) section 5.2 (finding S-4, the pgTAP RLS tests, is also
scheduled for 8.3 and is blocked — see "Not measured" below), and task 8.3 in
[`LOOP_STATE.md`](LOOP_STATE.md).

---

## 1. How it is measured

```bash
npm run build
npm start                 # leave the production server running on :3000
E2E_USER_EMAIL=... E2E_USER_PASSWORD=... \
E2E_EMPLOYER_EMAIL=... E2E_ADMIN_EMAIL=... \
  npm run perf:report     # exits 1 if a budget is exceeded
```

`scripts/performance-report.mjs` opens Chromium through Playwright at 1280×900, disables the HTTP
cache through CDP, signs in with the same synthetic fixtures the e2e suite uses, and for each route
records:

- **TTFB** from the Navigation Timing entry;
- **LCP** from a `PerformanceObserver` (`largest-contentful-paint`, buffered, sampled 350 ms after
  load);
- **JS / CSS / total transfer** by summing `transferSize` of the resource entries, grouped by
  initiator type;
- **long tasks** (`performance.getEntriesByType("longtask")`).

Each route is navigated **three times with the cache off**, and the reported figure is the median per
metric (bytes and long tasks take the maximum, which is the safe direction). Single samples were not
usable: one run reported 1.7 s TTFB for `/applications` that settled at 181 ms on the next, because
this machine is doing other things while it measures.

It measures what a browser on this machine actually downloaded and rendered. It does not simulate a
phone, a slow network, or a CDN.

## 2. Results (2026-12-15)

Eleven routes across all four roles. Figures are the range over three runs, not a best case.

| Route | TTFB | LCP | JS | CSS | Total |
|---|---|---|---|---|---|
| `/` | 14 ms | 0.30 s | 155 KB | 86 KB | 247 KB |
| `/jobs` | 17 ms | 0.84 s | 160 KB | 86 KB | 261 KB |
| `/login` | 22 ms | 0.14 s | 176 KB | 86 KB | 274 KB |
| `/signup` | 11 ms | 0.15 s | 176 KB | 86 KB | 271 KB |
| `/dashboard` | 202 ms | 1.49 s | 167 KB | 86 KB | 263 KB |
| `/profile` | 200 ms | 0.94 s | 171 KB | 86 KB | 266 KB |
| `/applications` | 181 ms | 0.84 s | 179 KB | 86 KB | 281 KB |
| `/employer/dashboard` | 210 ms | 1.31 s | 175 KB | 86 KB | 280 KB |
| `/employer/jobs` | 170 ms | 1.18 s | 175 KB | 86 KB | 283 KB |
| `/admin/users` | 181 ms | 0.88 s | 176 KB | 86 KB | 279 KB |
| `/admin/health` | 188 ms | 0.92 s | 175 KB | 86 KB | 276 KB |

**Long tasks: zero on every route, in every sample.** Nothing blocks the main thread long enough to
register.

Three observations worth keeping:

1. **The client script is nearly the same on every route (155–180 KB).** That is the framework and
   the shared app shell, not per-page code: the signed-in screens add a few kilobytes at most. A page
   that suddenly ships 300 KB would be a real regression, not noise.
2. **Static pages answer in single-digit milliseconds; signed-in pages take 150–200 ms.** The
   difference is the Supabase round-trips the server components make per request (session read, then
   the page's own queries). That is the honest cost of server-side authorization, and it is the
   number to watch if queries are added.
3. **The stylesheet is 86 KB and it is the same file everywhere.** Locally the server sends static
   assets without `Content-Encoding`, so both the CSS and JS figures are **uncompressed upper
   bounds**; a CDN in front compresses them. The single CSS chunk is ~53 KB on disk and is the
   largest static asset after the JS.

## 3. Budget

| Metric | Budget | Why this number |
|---|---|---|
| JS per route | **220 KB** | Measured ceiling is 180 KB; the budget catches a doubling without failing on a chunk boundary |
| CSS per route | **100 KB** | Measured 86 KB; a Tailwind class that pulls in a new plugin would breach it |
| Total per route | **320 KB** | Measured ceiling 283 KB |
| LCP | **2000 ms** | Measured ceiling 1.49 s on `/dashboard`; `/dashboard`, `/employer/dashboard` and `/employer/jobs` are the ones to watch |
| TTFB | **300 ms** | Measured ceiling 210 ms on authenticated pages |
| Long tasks | **0** | Any long task is a regression worth naming |

The budget lives in `scripts/performance-report.mjs` and is enforced by the script's exit code: the
check throws if a budget key has no measured counterpart, so a renamed metric cannot silently stop
being enforced.

## 4. Not measured

- **Production network and CDN.** Vercel's edge, TLS handshake, and a real RTT are absent; the local
  server is on the same machine as the browser.
- **A low-end phone.** The measurement is a desktop Chromium on this machine. A mid-range Android
  will spend more time on the same 175 KB of script.
- **Cold starts.** Vercel serverless functions pay a start-up cost the local long-running server does
  not.
- **Database latency under load.** One user, one request at a time.
- **The RLS test port (S-4).** Moving the 53 checks in
  [`AUTHORIZATION_TESTS.md`](AUTHORIZATION_TESTS.md) to pgTAP and CI needs a `DATABASE_URL` or a CI
  secret that does not exist on this machine; the checks were last run by hand. It is recorded under
  BLOCKED rather than written as SQL that cannot run.