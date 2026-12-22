# Testing guide

**Status:** written 2026-12-19 (task 0.8). Describes what is tested at which layer, how each layer
is run, and what each layer proves — and what it deliberately does not prove. Every command below
runs locally; CI runs the same commands on GitHub Actions.

The application is a real Next.js 16 app talking to a real Supabase project (`ejfygjaiubomcqsuatae`).
Tests are not mocked against a fake database or a stub API. Sign-in, job creation, applications and
admin actions all hit the live database through its row-level-security policies.

## 1. Layers

| Layer | Tool | What it covers | Where |
|---|---|---|---|
| **Unit** | Vitest | Pure modules: auth validation, form parsing, matching scores and ranking, onboarding destination, completion engine, admin catalogue/audit/reference logic, shadcn helpers | `src/**/*.test.ts` |
| **Accessibility gate** | Playwright + axe-core | WCAG 2.0/2.1 A and AA on the public screens, 390px viewport overflow, skip-link tab order, page title naming the product exactly once | `e2e/accessibility.spec.ts` |
| **End-to-end** | Playwright | Real browser, real Supabase, real sign-in: public guest flow, candidate, employer, admin — every read and write that a demo takes | `e2e/**/*.spec.ts` |
| **Type safety** | `tsc --noEmit` | Every source file type-checks under strict TypeScript | — |
| **Lint** | ESLint | `eslint` over the whole source tree | — |
| **Format** | Prettier | `prettier --check` over tracked source (markdown is deliberately ignored) | — |
| **Production build** | `next build` | Every route registers, server/client boundary compiles, no prerender failures | — |
| **Performance budget** | `scripts/performance-report.mjs` | Production build in Chromium: TTFB, LCP, JS/CSS/total transfer, long tasks, each route across all four roles; fails when a budget is breached | `scripts/performance-report.mjs` |

## 2. Commands

```bash
# Type safety
npm run typecheck          # tsc --noEmit

# Lint
npm run lint               # eslint

# Format check (markdown is not checked by design)
npm run format:check       # prettier --check

# Unit tests (Vitest, node environment, `src/**/*.test.ts` only)
npm run test               # vitest run

# Production build
npm run build              # next build

# Full local gate (typecheck, lint, format, tests, build)
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build

# End-to-end: start the dev server in one shell, then run the suite in another
npm run dev
E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… \
E2E_USER_EMAIL=… E2E_USER_PASSWORD=… \
E2E_USER_B_EMAIL=… E2E_USER_B_PASSWORD=… \
E2E_EMPLOYER_EMAIL=… E2E_EMPLOYER_PASSWORD=… \
E2E_SUSPENDED_EMAIL=… E2E_SUSPENDED_PASSWORD=… \
  npx playwright test

# Performance report: production build, then measure
npm run build && npm start
# in another shell:
npm run perf:report        # exits non-zero when a budget is exceeded
```

### Environment variables for e2e

Five synthetic fixture accounts share one out-of-band password; they are listed in
`docs/LOOP_STATE.md` and **never in this repository**. Pass the values on the command line for one
run:

| Variable | Purpose |
|---|---|
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | admin fixture |
| `E2E_USER_EMAIL` / `E2E_USER_PASSWORD` | candidate A fixture |
| `E2E_USER_B_EMAIL` / `E2E_USER_B_PASSWORD` | candidate B fixture |
| `E2E_EMPLOYER_EMAIL` / `E2E_EMPLOYER_PASSWORD` | employer fixture |
| `E2E_SUSPENDED_EMAIL` / `E2E_SUSPENDED_PASSWORD` | suspended-account fixture |

Without them the sign-in e2e cases skip and the anonymous cases still run. Values are never written
to a spec or a `.env` file, because this repository is public.

### Running e2e locally

1. Stop anything on port 3000 (`rtk bypass "Get-NetTCPConnection -LocalPort 3000"` or cancel the
   dev-server shell job).
2. `npm run dev` — the webServer config in `playwright.config.ts` can also start it (`reuseExistingServer` is `false` in CI).
3. `npx playwright test` — serial execution (`workers: 1`, one shared Supabase project; parallel workers caused intermittent session loss from `signOut()` revoking every session of a shared account, fixed in iteration 26).
4. A single spec: `npx playwright test e2e/auth.spec.ts`.

## 3. What each layer proves

**Unit tests** prove a module behaves for every input combination without a browser, a cookie jar or
the database. They are the fast feedback loop: validation messages, score renormalisation when a
job omits a criterion, the onboarding destination rule, catalogue slug derivation.

**Accessibility gate** proves defects the type checker cannot see: colour contrast that misses WCAG
AA on the sunken well (found and fixed in iteration 8.2), duplicate product names in page titles,
and a keyboard order whose first stop is not the skip link. It runs four public screens per role.

**End-to-end** proves the claim "this works": a candidate signs in for real, uploads a CV, applies to
a job, sees the notification arrive; an employer creates a job and browses candidates; an admin
suspends an account and reads the audit row it wrote. It is the slowest layer (about 20 minutes for
the full suite) and is the layer that fails when a real integration breaks.

**Type check / lint / format / build** prove the tree is internally consistent before anything is
run in a browser. CI gates the merge on all of them.

**Performance budget** proves no route regresses past its budget (JS ≤ 220 KB, CSS ≤ 100 KB, total
≤ 320 KB, LCP ≤ 2000 ms, TTFB ≤ 300 ms, zero long tasks). The numbers are local to this machine,
not a phone on a train — see `docs/PERFORMANCE.md` section 4.

## 4. Honest limits

- **Not measured:** production network conditions, phone CPU, cold starts, database load under
  concurrent users, and email delivery (SMTP is not configured from this machine).
- **Not run against a reset database:** the admin and CV specs mutate fixture state, so a full
  suite assumes a freshly reseeded project; non-idempotent runs leave drift that was restored by
  hand after the last green run (recorded in LOOP_STATE.md iteration 66).
- **Not applied:** the rate-limit migration (`supabase/proposed-migrations/20261215090000_rate_limits.sql`)
  and the pgTAP port of the 53 authorization checks — both blocked on the owner (see BLOCKED in
  `docs/LOOP_STATE.md`). The 53 authorization checks were instead proven by hand against the live
  database in iteration 22 and recorded in `docs/AUTHORIZATION_TESTS.md`.
- **Not deployed:** Vercel has no environment variables, so a production deploy cannot run from this
  machine (task 1.8, owner-deferred).

## 5. CI

`.github/workflows/ci.yml` runs, on every push and pull request:

1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm run format:check`
5. `npm run test`
6. `npm run build` (with placeholder Supabase env values so route registration compiles)

The `verify` job is green on the `aamir` branch push and on pull request #1. The separate Vercel
check on the pull request is red only because the project has no environment variables — not
because of the code.

## 6. Adding a test

- **Unit:** add `src/**/*.test.ts`. Vitest is scoped to that glob so Playwright specs are never
  collected as unit tests. Keep the module pure where possible (`server-only` is stubbed in
  `vitest.config.ts`).
- **Accessibility:** add to `e2e/accessibility.spec.ts` within the existing public-screens,
  390px, skip-link or title blocks.
- **End-to-end:** add `e2e/*.spec.ts`. Use the shared `signIn()` helper from `e2e/sign-in.ts` for
  authenticated flows — it retries the intermittent provider refusal instead of each spec rolling its
  own. Never hardcode a fixture password in a spec.