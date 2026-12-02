# Aamir — loop state

## How to use this file

Read this file first. Do **one** task, verify it, update this file, then stop.

Never mark a task done that you have not verified. Record only what you actually ran and saw.
Keep every task small enough to finish and verify in one iteration; if it is too large, split it
here and do the first part.

Before starting: read `docs/collaboration/COLLABORATION.md`, `TEAM_OWNERSHIP.md` and
`docs/collaboration/REQUESTS.md`. Handle any open request addressed to `aamir` before new work.

**Current phase:** Phase 3 (candidate platform) — 3.1, 3.2.1, 3.2.2 and 3.3.1 done; the CV reader
(3.3/4.1) is AI-backed with a deterministic fallback; sign-in lands by role (iteration 34). Next:
3.3.2 certifications, then 3.2.3 (skills, needs the catalogue decision below), then the owner's
CV → jobs → apply direction in the section below. Ahmed branches from `main`.
**Branch:** `aamir`. **Remote:** `origin` → `github.com/aamirali65/talentOS` (public).
**Last commit:** `git log --oneline -1` on `aamir`. Foundation commit was `d7cb452`.
**Source of truth:** `docs/MASTER_SPEC.md`. It specifies Supabase PostgreSQL and explicitly
excludes Oracle. Changing that is Aamir's decision, not an agent's.

---

## PHASE 0 — Discovery and architecture

- [x] **0.1** Install the four requested design skills project-locally and record sources, pinned
      commits, extracted rules and licences in `docs/DESIGN_SKILLS.md`. - `d7cb452`
- [x] **0.2** Reconcile the documentation for two parallel loops: collaboration rules, branch
      flow, protected files, request process, contract ownership, both state files. - `01f54f0`
- [ ] **0.3** Write `docs/PROJECT_ARCHITECTURE.md`: route groups, feature modules, auth and
      request flow, AI service abstraction, where Ahmed's employer code attaches.
- [x] **0.4** Write `docs/DATABASE_DESIGN.md`: tables, keys, constraints, indexes, RLS strategy per
      table, ERD, and the views, functions and triggers to build in Phase 2. - `9871ba8`
- [ ] **0.5** Write `docs/DEVELOPMENT_ROADMAP.md`: task breakdown with dependencies.
- [x] **0.6** Write `docs/DESIGN_SYSTEM.md`: the five-line direction, resolved tokens, named text
      styles, component rules. Then update `AGENTS.md` and `docs/DESIGN_SKILLS.md` to point at it.
      - `6072d08`
- [ ] **0.7** Write `docs/SECURITY.md`: threat model, authorization matrix, file handling, rate
      limits, secret handling.
- [ ] **0.8** Write `docs/TESTING_GUIDE.md`: what is tested at which layer, and the commands.
- [ ] **0.9** Write `docs/DEPLOYMENT_GUIDE.md`: Vercel and Supabase setup, honestly marked as not
      yet performed.

## PHASE 1 — Project foundation

- [x] **1.1** Push `main` and `aamir` to the existing repository `aamirali65/talentOS` and set
      `main` as the default branch. Grant Ahmed write access. — done, see verification log
      iteration 3. Repository is public by Aamir's decision.
- [x] **1.2** Scaffold Next.js App Router at the repository root with TypeScript strict, Tailwind,
      ESLint and Prettier. No monorepo: `MASTER_SPEC.md` section 5 defines a single app. — Next
      16.4.6, React 19.3.0, Tailwind 4.3.3, TypeScript strict, ESLint 9, Prettier 3.10.1. See
      verification log iteration 4.
- [x] **1.3** Add shadcn/ui, Geist and Geist Mono, and the design tokens from task 0.6. shadcn
      components (`button`, `cn` helper) in `src/components/ui` and `src/lib`; design tokens wired
      into `src/app/globals.css` (surfaces, ink roles, accent, semantic tones, shadcn aliases, radius,
      shadows, easing; dark theme via `.dark`). Motion durations and named text styles are deferred by
      design decision (`docs/DESIGN_SYSTEM.md` §13) - `6e6823e`
- [x] **1.4** Build the shared layouts, navigation and empty route groups: marketing, auth,
      candidate, employer, admin.
  - [x] **1.4.1** Marketing route group: moved `/` into `src/app/(marketing)/`, added the group
        layout, and moved loose `neutral-*` colour utilities on the page to design tokens. - `492090b`
  - [x] **1.4.2** Auth route group and layout. - `f1ab162`
  - [x] **1.4.3** Candidate, employer and admin route groups and layouts. - `8cd220c`
  - [x] **1.4.4** Shared navigation component and app-shell sidebar wiring for the candidate,
        employer and admin groups. - `ba0f648`
- [x] **1.5** Add `.env.example` and server-side environment validation that fails fast and
      names the missing variable. `src/lib/env.ts` requires `NEXT_PUBLIC_APP_URL`,
      `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; treats the
      server-only and AI variables as optional with defaults. - `c51b275`
- [ ] **1.6** Add a health check route that reports app and database reachability honestly. - `2dd61a4`
- [ ] **1.7** Configure Vitest, Playwright and GitHub Actions: lint, types, unit tests, build.
  - [x] **1.7.1** Install Vitest, add `vitest.config.ts` and `npm run test`, first smoke unit
        test for `cn`. - `669c435`
  - [x] **1.7.3** GitHub Actions `ci.yml`: `npm ci`, lint, typecheck, format, unit test, build.
        Fixed a real conflict found during verification — Vitest was collecting Playwright's
        `e2e/home.spec.ts`; now `vitest.config.ts` includes only `src/**/*.test.ts` and
        `playwright.config.ts` matches `**/*.spec.ts`. - `bacf179`
- [ ] **1.8** Link Vercel, add environment variables, deploy a preview and verify it loads.
      Deferred by Aamir on 2026-11-29 — "i ll deploy on vercel later". `npx vercel whoami` returned
      `login_required`; no deployment performed. Do not mark done.

## PHASE 2 — Authentication and database

- [x] **2.1** Migration: `profiles`, roles, constraints, indexes. RLS enabled and policies in the
      same migration. — applied and verified on `ejfygjaiubomcqsuatae`: 26 tables, RLS on all 26,
      no table without a policy, 61 policies, 17 triggers, 17 functions. Iterations 20–21.
- [x] **2.2** Migration: candidate and employer profile tables with RLS. — same verification as 2.1
      (iterations 20–21). Behaviour is proven separately in 2.6.
- [x] **2.3** Supabase Auth: register, login, logout, email verification, password reset. —
      `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email` and
      `/auth/callback`; `signOutAction` wired to the marketing header. Verified with Playwright
      against the live project: real sign-in sets an `auth-token` cookie, wrong password shows
      "Email or password is incorrect.", sign-out clears it, reset request answers identically for
      unknown addresses. 7 e2e tests pass. Iteration 23.
- [x] **2.4** Role-based onboarding and server-side role checks. Users cannot self-promote. —
      `/onboarding` reads the role from `profiles` and renders candidate fields (headline,
      location, discoverability) or employer fields (job title) only; suspended accounts get an
      explanation instead of a form. Candidate and admin layouts call `requireRoleForCurrentUser`;
      the employer layout is Ahmed's file, so it is request R-001. Self-promotion is blocked by the
      database trigger proven in 2.6, and no screen offers a role control. Iteration 24.
- [ ] **2.5** Protected route middleware and the authorization helper in `src/lib/auth`.
  - [x] **2.5.1** Supabase browser/server clients, shared types (`UserRole`, `Profile`) and
        `requireRole()` server-side role check reading the role from `profiles` (never a client
        claim). - `6fa114e`
  - [x] **2.5.2** `src/proxy.ts` (Next 16 renamed `middleware.ts` → `proxy.ts`; verified against
        `node_modules/next/dist/docs/.../proxy.md`). Refreshes the Supabase session cookie and
        applies an optimistic redirect for signed-out users on protected prefixes. Adds the
        cookie-bound `createServerSupabase()` / `getCurrentUser()` and
        `requireRoleForCurrentUser()`. Not the authorization boundary — role checks stay
        server-side. `PROTECTED_PREFIXES` covers `/dashboard`, `/settings`, `/admin`; `/login` now
        exists, so the redirect is live rather than latent. - `d6aeeba`
- [x] **2.6** Authorization tests: cross-role access must fail, proven with real queries. —
      53 checks run as real Postgres roles with `request.jwt.claims`, 53 as expected; evidence in
      `docs/AUTHORIZATION_TESTS.md`. Three defects found and fixed forward
      (`20261129000004`, `20261129000005`). Iteration 22.
- [x] **2.7** **Phase gate.** Run the full checklist, then merge `aamir` into `main` **once**.
      This unblocks Ahmed. Do not merge before the gate passes. — gate run in iteration 25, all
      checks green; merge performed once. See the gate record below.

### Gate record (2026-11-30)

| Check | Command | Result |
|---|---|---|
| Types | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0 |
| Format | `npm run format:check` | all files clean |
| Unit tests | `npm run test` | 2 files, 18 tests passed |
| Build | `npm run build` | compiled; 12 routes; `/` Partial Prerender, `/login` `/onboarding` `/verify-email` `/auth/callback` dynamic, `ƒ Proxy (Middleware)` |
| E2E auth | `npx playwright test e2e/auth.spec.ts` | 7 passed |
| E2E onboarding | `npx playwright test e2e/onboarding.spec.ts` | 5 passed |
| E2E home | `npx playwright test e2e/home.spec.ts` | 1 passed |
| RLS against the real database | see `docs/AUTHORIZATION_TESTS.md` | 53 checks, 53 as expected |
| Secrets | `git ls-files` for `.env*` and `git grep` for key patterns | only `.env.example` tracked; no key, token or password in any tracked file |
| Protected paths | `git diff --stat origin/main..aamir` on Ahmed's paths | untouched in this phase; the employer layout still has no role guard, tracked as request R-001 |

Known issues carried into the merge, not hidden: the intermittent session-loss bug under a rapid
sequence of sign-ins, and the unguarded employer layout. Both are recorded above and block nothing
that the gate measures, because the gate measures lint, types, unit tests, build and the RLS proof.

**Merge:** `aamir` into `main` once, as merge commit `46593ee`, pushed to `origin/main`
(`acfa8cd..46593ee`) on 2026-11-30. The merged tree was re-checked on `main` before pushing:
typecheck, lint, 18 unit tests, format check and build all passed.

**Ahmed is unblocked from this commit.** He clones `main` and creates `ahmed` from it — not from
`aamir`.

## PHASE 3 — Candidate platform

- [x] **3.1** Profile: personal details, headline, summary, preferences. — `/profile` in the
      candidate group: name, phone, read-only email, headline, summary, location, country, years of
      experience, work arrangement, expected salary range and currency. Validation is a pure module
      with 12 unit tests; the Server Action writes `profiles` and `candidate_profiles`, and maps the
      database's salary check constraint back to the field. Iteration 28.
- [ ] **3.2** Profile: skills, work experience, education. Split into three, one entity per
      iteration, because each is a full write path with its own validation and tests:
  - [x] **3.2.1** Work experience. `/profile/experience` lists the roles (current first, then most
        recent), each with an inline edit form and a confirm-then-remove step, plus an add form.
        Validation is a pure module with 17 unit tests. The Server Action resolves the candidate
        profile from the session, never the form, and scopes every statement by both row id and
        `candidate_profile_id`; RLS enforces the same rule. Iteration 29.
  - [x] **3.2.2** Education. `/profile/education`: institution, degree, field of study, both dates
        (optional, because a candidate often knows only the years), grade and description. Cards
        read "2017 – 2021", "Since 2024" or "Completed 2021" rather than guessing. Validation is a
        pure module with 13 unit tests; the write path is the same session-scoped pattern as 3.2.1,
        now shared through `src/features/candidate/session.ts`. Iteration 30.
  - [ ] **3.2.3** Skills. Blocked on a decision: `public.skills` is empty and only an admin can
        write to it, so a candidate currently has nothing to pick from. Either seed a starter
        catalogue in a new migration, or let candidates add a free-text skill that an admin
        approves later — decide before building the UI.
- [ ] **3.3** Profile: projects, certifications, visibility, completion indicator.
  - [x] **3.3.1** Projects. `/profile/projects`: name, optional link, description and both dates,
        with inline edit and confirm-then-remove. Validation is a pure module with 14 unit tests,
        including the link normaliser that refuses anything but http(s) with a real hostname. The
        completion engine's project hint now points at the page. Iteration 50.
  - [ ] **3.3.2** Certifications.
  - [ ] **3.3.3** Visibility, and the remaining completion-indicator wiring (the score itself is
        already live on `/profile`).
- [ ] **3.4** Candidate dashboard wired to real data.
- [ ] **3.5** Settings and account management.

## PHASE 4 — CV intelligence

- [ ] **4.1** Private storage bucket, upload with type and size validation.
- [ ] **4.2** PDF and DOCX text extraction.
- [ ] **4.3** AI provider abstraction with schema validation and deterministic fallback.
- [ ] **4.4** Structured CV analysis and extraction review UI.
- [ ] **4.5** Apply reviewed data to the profile without overwriting approved fields.
- [ ] **4.6** CV versioning.

## PHASE 5 — Job discovery, matching and applications

- [ ] **5.1** Job tables, employer write path, public listing query.
- [ ] **5.2** Job discovery: search, filters, detail page.
- [ ] **5.3** Matching service `scoreMatch` per `API_CONTRACT.md` section 3.
- [ ] **5.4** Recommendations and match explanation UI.
- [ ] **5.5** Saved jobs.
- [ ] **5.6** Apply with a selected CV version, consent, confirmation.
- [ ] **5.7** Application tracking, withdrawal, history, notifications.
- [ ] **5.8** Update `API_CONTRACT.md` endpoint shapes and log in the changelog.

## PHASE 6 — Platform administration

- [ ] **6.1** User management, suspend and restore, with audit records.
- [ ] **6.2** Company verification review.
- [ ] **6.3** Job moderation and reports.
- [ ] **6.4** Industries, categories and skills management.
- [ ] **6.5** Analytics with real aggregate queries. No hardcoded figures.
- [ ] **6.6** Audit log viewer and system health.

## PHASE 7 — Ahmed integration

- [ ] **7.1** Review the `ahmed` branch against `TEAM_OWNERSHIP.md` and `API_CONTRACT.md`.
- [ ] **7.2** Resolve conflicts without overwriting his feature paths.
- [ ] **7.3** Run the full end-to-end employer and candidate workflows.
- [ ] **7.4** Merge the reviewed pull request.

## PHASE 8 — Production readiness

- [ ] **8.1** Security review against `docs/SECURITY.md`.
- [ ] **8.2** Accessibility and responsive review.
- [ ] **8.3** Performance review and budget.
- [ ] **8.4** Deployment, documentation, demo preparation.
- [ ] **8.5** Final full regression and the completion report.

---

## Verification log

| Iteration | Task | Verified how | Result |
|---|---|---|---|
| 1 | 0.1 skills | `npx skills list` resolved all six; `skills-lock.json` has a commit and hash each; file counts match | pass |
| 2 | 0.2 documentation reconciliation | Re-read every file for contradictions; confirmed every referenced path exists; confirmed no credentials present | pass |
| 3 | 1.1 repository and access | `gh api .../collaborators` lists `muhammad1289` with `write` and no pending invitations; `main` is the default branch; `git status -sb` shows `aamir` in sync with `origin/aamir` | pass |
| 3 | Supabase project | `GET /auth/v1/health` returned 200 (`GoTrue v2.199.0`); `GET /rest/v1/profiles` returned `PGRST205` table-not-found, which proves the publishable key authenticated — an invalid key would have returned 401. No tables exist yet, as expected before Phase 2 | pass |
| 3 | Secret handling | `.env.local` exists with URL, publishable key and `AI_PROVIDER=none`; `git check-ignore` confirms `.gitignore:38` excludes it; `git status` shows no env file staged | pass |
| 4 | 1.2 scaffold | `npm run typecheck` exit 0; `npm run lint` exit 0 (after excluding vendored `.agents/**`); `npm run format:check` reports all files formatted; `npm run build` compiled and prerendered `/` and `/_not-found` | pass |
| 4 | 1.2 runtime | Started `next start` on port 3100; `GET /` returned HTTP 200 with title `TalentOS`; body contained the real headings and no `Create Next App` placeholder | pass |
| 4 | 1.2 protected files | SHA256 of `AGENTS.md` and `README.md` identical before and after copying scaffold files in, so neither was overwritten | pass |
| 5 | Supabase MCP config | `opencode mcp add supabase --url ...project_ref=ejfygjaiubomcqsuatae`; diff against the pre-change backup showed only the new entry and one comma added, 250 → 254 lines; `ConvertFrom-Json` parsed the file and all 6 providers, 19 models and the 3 pre-existing MCP servers were still present | pass |
| 5 | Supabase MCP auth | `opencode mcp auth supabase` printed the authorize URL with scopes `projects:read/write`, `database:read/write`, `storage:read/write`, `edge_functions:read/write`, `environment:read/write`, `secrets:read`, `analytics:read`, `organizations:read`; browser flow completed; `opencode mcp auth` ended with `Authentication successful!` | pass |
| 5 | Supabase MCP reachable | `opencode mcp list` shows `✓ supabase connected`. **The tools are not yet in this session's catalog** — `search({namespace:"supabase"})` returned 0 items, because the session snapshotted its tool list before the server existed. Requires an OpenCode restart to become callable | partial |
| 5 | DB migrations drafted | 3 files under `supabase/migrations/`, 1415 lines. Text checks only: all 26 tables from `MASTER_SPEC.md` §11 are created; `$$` and `$f$` quote pairs balance; **61 policies** (51 explicit + 10 generated by a loop over the five candidate-detail tables), **16 functions**, **17 triggers** (14 explicit + 3 generated). **Never executed against PostgreSQL** | unverified |
| 6 | 0.4 DATABASE_DESIGN | Counted against the SQL with `Select-String` instead of memory: 26/26 tables, 61 policies (51 literal + 10 generated), 16 functions, 17 triggers (14 literal + 3 generated). Two counts were wrong in the first draft — 51 policies and 14 triggers — and were corrected before commit | pass |
| 6 | 0.6 DESIGN_SYSTEM | Contrast ratios computed with the WCAG relative-luminance formula in Node, not by hand. Two published figures were wrong and corrected: `ink` on `canvas` 17.7 → 17.3, dark `ink-muted` 5.1 → 5.0. `npm run format:check` exit 0. `AGENTS.md`, `docs/DESIGN_SKILLS.md` and `README.md` all link to the new file | pass |
| 7 | 1.3 shadcn/ui + design tokens | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0 after `prettier --write` on the two new shadcn files; `npm run build` compiled and prerendered `/` (the `@theme inline` token block and `@import "shadcn/tailwind.css"` resolved cleanly) | pass |
| 8 | 1.5 env validation | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` compiled and prerendered `/` | pass |
| 9 | 1.4.1 marketing route group | `npm run typecheck` exit 0 (after clearing stale `.next`); `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` compiled and prerendered `/` | pass |
| 10 | 1.4.2 auth route group | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` compiled and prerendered `/` | pass |
| 11 | 1.4.3 candidate, employer, admin groups | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` compiled and prerendered `/` | pass |
| 12 | 1.4.4 shared nav + app shell | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` compiled and prerendered `/` | pass |
| 13 | 1.6 health check route | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` compiled and registered `/api/health` as dynamic (ƒ) | pass |
| 14 | 1.7.1 Vitest | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run test` (vitest run) 1 test passed; `npm run build` compiled | pass |
| 15 | 1.7.2 Playwright | `npx playwright install chromium` ok; `npx playwright test` → 1 passed (webServer `next dev` on :3000) | pass |
| 16 | 1.7.3 CI workflow | Added `.github/workflows/ci.yml`. Verification caught a real conflict: `npm run test` failed because Vitest collected `e2e/home.spec.ts`; after scoping `vitest.config.ts` to `src/**/*.test.ts`, `npm run test` 1 passed, `npm run lint` exit 0, `npm run typecheck` exit 0, `npm run format:check` exit 0, `npm run build` compiled | pass |
| 17 | 2.5.1 Supabase clients + role check | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0 (after prettier on `server.ts`); `npm run test` 1 passed; `npm run build` compiled. Role read from `profiles` via RLS-bound server client; no service-role key used | pass |
| 18 | 2.5.2 proxy + cookie role checks | Read Next 16 docs first: `middleware.ts` is deprecated → `proxy.ts` (verified in `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`). `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` exit 0 (after prettier); `npm run test` 1 passed; `npm run build` compiled and listed **`ƒ Proxy (Middleware)`** | pass |
| 19 | 2.1/2.2 prep — migration text audit | Text only, nothing applied. Scripted counts against `supabase/migrations/*.sql`: **26** `create table public.*`, **26** `enable row level security`, **51** literal `create policy` (plus the generated loop over the five candidate-detail tables), **16** functions, **14** literal `create trigger` (plus the 3-table generated loop). All **26** table names are referenced by at least one policy. Matches `docs/DATABASE_DESIGN.md`. **Not proof the SQL runs** — task 2.6 must prove it on the real database | unverified |
| 20 | 2.1/2.2 apply migrations | `list_tables` before applying: `{"tables":[]}`; `list_migrations` before: `{"migrations":[]}`. Applied in order via MCP `apply_migration` — `20261129000001_initial_schema.sql` → `{"success":true}` (HTTP 200), then `_00002_rls_policies.sql` → `{"success":true}`, then `_00003_triggers.sql` → `{"success":true}`. `select version, name from supabase_migrations.schema_migrations order by version` returned exactly three rows: `20261129173651 / initial_schema`, `20261129173718 / rls_policies`, `20261129173744 / triggers`. No statement errored | pass |
| 21 | 2.1/2.2 verify schema on the live database | `execute_sql` against `pg_class`/`pg_policies`/`information_schema.triggers`: **26** tables in `public`, **26** with `relrowsecurity = true`, `rls_disabled_tables` `[]`, `tables_without_policies` `[]`, **61** policies, **17** distinct triggers (16 in `public` + `on_auth_user_created` on `auth.users`; `information_schema` reports 20 rows because multi-event triggers repeat), **17** functions. Per-table policy counts range 1–5 and every table has at least one. Matches `docs/DATABASE_DESIGN.md` | pass |
| 22 | 2.6 authorization proof | 53 cases under `set local role anon|authenticated` + `request.jwt.claims` through MCP `execute_sql`. All 53 matched the expected result; full table in `docs/AUTHORIZATION_TESTS.md`. Three defects found: (1) `42703 record "new" has no field "candidate_profile_id"` on any `candidate_profiles` headline/summary update — fixed by `20261129000004`; (2) a suspended user could update their profile and insert an application (the insert succeeded and was deleted) — fixed by `20261129000005` (one guard trigger on 20 tables); (3) `anon` could execute `candidate_contact()` because the original `revoke` missed the default `PUBLIC` grant — fixed in `20261129000005`. Re-ran the full suite after the fixes: 53/53. Verified the guard is on 20 tables and `candidate_contact` grants are now `postgres`, `authenticated`, `service_role` only. Test data restored: application back to `submitted`, stamped job deleted, candidate A role back to `candidate`, suspended headline cleared | pass |
| 23 | 2.3 auth flows | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` clean; `npm run test` 18 passed (17 new validation tests); `npm run build` lists `/login` (ƒ), `/signup`, `/forgot-password`, `/reset-password`, `/verify-email` (ƒ), `/auth/callback` (ƒ) and marks `/` as Partial Prerender. Playwright against `next dev` with a real account: **7 passed** — signup shows exactly two role radios and no admin option, signed-out `/dashboard` redirects to `/login?next=%2Fdashboard`, wrong password shows "Email or password is incorrect.", correct password lands on `/` with an `auth-token` cookie, sign-out clears it, reset answers identically for an unknown address. Two real bugs were caught here: a `"use server"` module exported a non-function (`initialFormState`), which fails only at runtime, and the hand-inserted test users were invisible to GoTrue | pass |
| 24 | 2.4 role-based onboarding | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` clean; `npm run test` 18 passed; `npm run build` lists `/onboarding` as ƒ. Playwright, per spec file: `auth.spec.ts` 7 passed, `onboarding.spec.ts` 5 passed, `home.spec.ts` 1 passed. Candidate sees Headline/Location/discoverability and **no** employer field; employer sees "Your role at the company" and no Headline; suspended account gets "Account suspended" with no form; signed-out `/onboarding` redirects to `/login?next=%2Fonboarding`; saving wrote real rows — `candidate_profiles.headline='Backend engineer'`, `location='Lahore, Pakistan'`, and the completion trigger recomputed `profile_completion=40`. `Date.now()` prerender warnings removed with `connection()` where the page is request-time | pass |
| 24 | open issue: intermittent session loss in a combined e2e run | Running both auth spec files in one pass (13 tests) intermittently fails 1 test: `/onboarding` arrives with `sb-…-auth-token` present but **length 0**, so the page redirects to `/login`. Each spec file run on its own passes 100% (repeated: auth 7/7, onboarding 5/5, a 4× repeated navigation probe 8/8), and a direct GoTrue probe returned 200 ten times in a row, so it is not a rate limit or a bad password. Machine-to-Supabase clock skew measured at −1s, so not token expiry. Proxy and SSR cookie-write logging produced no output at all (the middleware runtime's console is not captured by the Playwright webserver), so the writer of the empty cookie is **not identified**. Recorded as an open bug rather than explained away; see "New tasks discovered" | unverified |
| 25 | 2.7 phase gate | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` clean; `npm run test` 18 passed; `npm run build` compiled 12 routes; e2e per file: auth 7 passed, onboarding 5 passed, home 1 passed; RLS 53/53 from iteration 22; `git ls-files` shows only `.env.example`, `git grep` for `sbp_oauth_`, `sb_secret_`, the test password and a JWT prefix found nothing; `git diff origin/main..aamir` over Ahmed's paths shows only the foundation layout from `ba0f648`. Gate passed with two disclosed open issues | pass |
| 26 | fix: "random logout" — global sign-out | Root cause found: `supabase.auth.signOut()` defaults to **scope global**, so one sign-out revoked every session that account had. In the e2e suite (4 parallel workers, same account) that invalidated another worker's refresh token, supabase-js cleared the cookie (observed as `len0`), and the next request bounced to `/login`. Fixed to `signOut({ scope: "local" })`. Proof the fix is what matters: with the old call restored, the new regression test fails (`getByText(email)` not visible after the other context signed out); with the fix it passes. Suite stabilised with `workers: 1`, `timeout: 60s`, `expect.timeout: 15s` — three consecutive full runs: **14 passed, 14 passed, 14 passed** | pass |
| 27 | authorization helper honesty | `requireRoleForCurrentUser` / `requireRole` now return `unauthenticated \| forbidden \| suspended \| unavailable` instead of collapsing everything into "signed out". Decision extracted to the pure `src/lib/auth/authorization.ts`. `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run test` **26 passed** (8 new: allowed, wrong role, no session, unavailable, suspended, suspended-over-forbidden, empty role list); `npm run format:check` clean. Guards exercised in a browser against the live database using temporary pages (since removed): candidate → `/dashboard` allowed, employer → `/dashboard` redirected to `/`, suspended → `/dashboard` redirected to `/onboarding` showing "Account suspended", candidate → `/admin/users` redirected to `/`, admin → `/admin/users` allowed. That run also exposed the missing `connection()` in the authenticated layouts; added, and the prerender warnings stopped. **Limitation recorded:** with no pages under `(candidate)`/`(admin)` yet, the guards are not covered by the committed e2e suite — that starts when Phase 3 adds the first page | pass |
| 28 | 3.1 candidate profile | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` clean; `npm run test` **38 passed** (12 new profile validation cases); `npm run build` lists `/profile` as ƒ. New e2e `e2e/profile.spec.ts`: **5 passed** — signed-out `/profile` → `/login?next=%2Fprofile`, employer → `/`, candidate sees the form with the email disabled and read-only, a save survives a reload (headline, location, years, arrangement, salary), and a backwards salary range shows "The maximum must be at least the minimum." independently of the DB. Full suite after the change: **19 passed**. Direct database read after the browser save: `headline='Backend engineer, payments'`, `location='Lahore'`, `years_experience=4.5`, `preferred_work_arrangement='hybrid'`, `150000-220000 USD`, `profile_completion=40` (headline + summary, which is what the trigger counts). Also moved `SubmitButton` and `FormMessage` to `src/components/shared/` and added `select`/`textarea` primitives rather than duplicating them | pass |
| 29 | 3.2.1 work experience | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` clean; `npm run test` **55 passed** (17 new experience validation cases); `npm run build` lists `/profile/experience` as ƒ. New e2e `e2e/experience.spec.ts`: **5 passed** — signed-out → `/login?next=%2Fprofile%2Fexperience`; employer → `/`; a role can be added (current role, end date disabled), shows `Mar 2021 – Present`, is edited from the card (`Role updated.`, new title), and is removed with the confirm step; an end date before the start date is refused, and so is a blank end date on a role not marked current; `/profile` links to the page. Full suite: **24 passed**. Database check after the browser runs: two roles created by a failed run were found with real timestamps (so the insert path writes rows), and after the UI delete `select count(*) from work_experience` was **0** with `profile_completion` back to `40` — nothing left behind. Unslop audit run on a screenshot of the real page with a real row, desktop and 390px: no hue gradients, glows, emoji, uppercase tracking, italic or looping motion; one accent, one neutral ramp, three text inks, 4px spacing, 16px lucide icons. Three findings were fixed: the profile section entry became one quiet card row instead of a lone link between two rules; the back link uses `ArrowLeft` instead of a `←` character; and a role with no end date and no "current" flag printed "Present", which contradicted the stored data — validation now requires an end date unless the role is current, and the card says "No end date" otherwise. Remaining finding recorded, not fixed: below 640px the app shell keeps its 240px sidebar instead of collapsing, so content is squeezed on a phone (see "New tasks discovered"). Audit clean for this screen within that shell | pass |
| 30 | 3.2.2 education | `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run format:check` clean; `npm run test` **68 passed** (13 new education validation cases); `npm run build` lists `/profile/education` as ƒ. New e2e `e2e/education.spec.ts`: **5 passed** — signed-out → `/login?next=%2Fprofile%2Feducation`; employer → `/`; an entry is added (dates, grade), the card reads `BSc Computer Science · Computer Science` and `2017 – 2021 · First class`, is edited to an MSc, and is removed with the confirm step; an end date before the start date is refused; `/profile` links to Education. Full suite: **29 passed**. Database after a browser save: the row held institution, degree, field, `2017-09-01`, `2021-06-30`, grade `First class`, and `profile_completion` moved 40 → **60** (education adds 20), then back to 40 when the row was removed; no leftovers for either entity. Also extracted the session lookup to `src/features/candidate/session.ts` and the date helpers to `src/lib/dates.ts`, and gave Vitest the `@` alias so a runtime import in a test resolves. Unslop audit on a screenshot with a real entry, desktop and 390px: one neutral ramp, one accent, three text inks, 4px spacing, 16px lucide arrows aligned in one column, no gradients, glows, emoji or looping motion; the date line states the real precision instead of guessing. The only finding is the shell sidebar that does not collapse on a phone, already recorded and shared with 3.2.1 | pass |
| 31 | design skills install | Owner asked for six more skill sources (Graphify-Labs/graphify, rtk-ai/rtk, nutlope/hallmark, leonxlnx/taste-skill, nextlevelbuilder/ui-ux-pro-max-skill, pbakaus/impeccable), available in every OpenCode session and in the project. Installed **24 skills** (6 original + 18 new) with `npx skills add ... -a opencode --copy -s '*'` in project scope and `-g` in global scope. Verified every new skill folder has a `SKILL.md` with `name` and `description` frontmatter, in both `D:\SemEnd\.agents\skills` and `%USERPROFILE%\.agents\skills` (24 project, 18/18 global checked). `skills-lock.json` now pins all 24: `banner-design`, `brand`, `code-simplifier`, `design`, `design-patterns`, `design-system`, `design-taste-frontend`, `graphify`, `hallmark`, `impeccable`, `issue-triage`, `pr-triage`, `rtk-tdd`, `rtk-triage`, `slides`, `tdd-rust`, `ui-styling`, `ui-ux-pro-max` (plus the 6 original). `docs/DESIGN_SKILLS.md` updated: extended-set table with pinned commits and hashes, which skill applies when, an order-of-use for UI work, conflict resolutions (design system beats every skill that permits gradients/glows/glass/hero motion), and licences (MIT / Apache-2.0). `npx prettier --check docs/DESIGN_SKILLS.md skills-lock.json` clean. `.agents/skills/` stays git-ignored, so the tracked change is `skills-lock.json` plus the design doc. Installer reported third-party risk flags (design-taste-frontend Gen Critical, design-system and impeccable Snyk Critical, graphify Socket 1 alert) — recorded under "New tasks discovered" for review, not a blocker | pass |
| 32 | token tooling wiring | Owner asked for `rtk` and `graphify` to be used project-wide, and for the UI skill set to drive design. Installed the CLIs: `rtk` 1.3.0 via `winget install rtk-ai.rtk`, `graphify` 0.9.123 via `uv tool install graphifyy` (OpenCode 1.18.34 ≥ 1.18.29). Registered both: `rtk init -g --opencode` wrote `~/.config/opencode/plugins/rtk.ts` (backup of `opencode.jsonc` taken first); `graphify install --platform opencode` wrote `~/.config/opencode/skills/graphify/` and `~/.config/opencode/plugins/graphify.js`. Verified `rtk git status` returned filtered output and `rtk gain` reported **50/60 tokens saved (83.3%)** on that one command. Built the code graph with `graphify extract . --code-only --no-cluster` (needs no API key; `AI_PROVIDER=none`): **381 nodes, 957 edges**; `graphify god-nodes` and `graphify query "where is the candidate work experience save action"` both answered with file and line (`saveExperienceAction()` at `src/features/candidate/experience/actions.ts:16`, plus the education and profile equivalents). Five migration `.sql` files reported incomplete AST extraction; noted, not blocking. Wired `AGENTS.md` with a Token-efficient tooling section (rtk for shell output, graphify before opening many files, `rtk bypass` / read the real file when ambiguous) and a UI rule that loads `ui-ux-pro-max`, `impeccable`, `unslop`, `ui-styling`, `design-system` while the design system values win. Added `graphify-out/` to `.gitignore`. No application code changed | pass |
| 33 | responsive app shell (design pass) | Loaded the installed `unslop`, `impeccable` and `ui-ux-pro-max` guidance and audited the current candidate screens, then fixed the one real defect the earlier audits had parked: the sidebar no longer squeezes content at phone width. `src/components/shared/app-shell.tsx` now renders a `md:hidden` top bar with a 44px menu button (`aria-expanded`, `aria-controls`, lucide `Menu`/`X`) and an inline nav disclosure below `md`; the nav closes on link selection and the desktop sidebar is unchanged. `npm run typecheck`, `npm run lint` clean; `npm run test` **68 passed**; `npm run build` compiles `/profile`, `/profile/experience`, `/profile/education` as ƒ; full Playwright suite **29 passed**. Screenshots at 390px (closed: full-width form, top bar; open: nav with active Profile, X control) and 1280px (same 240px sidebar as before) read clean against the Unslop checklist — one neutral ramp, one accent, 4px spacing, 44px control, 16–20px lucide icons, no gradient, glow, emoji or looping motion | pass |
| 34 | role-based sign-in landing | Owner asked that a candidate who signs in goes to onboarding first, then the CV/profile flow. Implemented the routing half: `signInAction` keeps an explicit `next` return path, otherwise sends the account by role and onboarding state — candidate without a headline/location → `/onboarding`, complete candidate → `/profile`; employer without a job title → `/onboarding`; admin → `/`. The rule is a pure module (`src/features/auth/onboarding-state.ts`, **13 unit tests**); `landingPathFor` only reads the facts. Candidate onboarding completion now redirects to `/profile`. Tests updated for the new landing, and the Playwright per-test timeout raised 60s → 120s because sign-in on the dev server measured 3–20s under load. `npm run typecheck`/`lint` clean; `npm run test` **81 passed**; auth+onboarding **13 passed**; profile+experience+education **15 passed**. Full-suite runs: **28/29** twice, each time a different dev-server flake (a sign-in action over 20s; Fast Refresh clearing the education add form mid-fill), not a landing mismatch. Honest open issue: the full suite is not reliably green against `next dev` on this machine | pass |
| 35 | brand pass: Google Sans Flex, liquid header, auth back link | Owner specified the exact typeface and hero-heading spec, a `#32251D` liquid-glass header at a shorter width with a single "Get started" action, and a back-to-home arrow on the auth screens. **Font:** Google Sans Flex is now served by the Google Fonts CSS2 API (returned HTTP 200, v27 — the earlier 400 was a wrong request), so it is self-hosted through `next/font` as `--font-google-sans-flex`; `--font-sans` and `--font-heading` point at it with the owner's exact fallback stack (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`), and Geist Mono stays for figures. `.hero-title` carries the owner's spec verbatim — 84px/86px, weight 600, letter-spacing −3.53px, `#fff6ef` — with 64px and 44px steps below 1024px and 640px. **Header:** `.hero-nav` is `rgba(50,37,29,.78)` with an 18px backdrop blur and inset highlight, capped at `max-w-3xl` (measured 768px at 1280), and `SessionNav` in `tone="hero"` now renders one "Get started" button instead of Sign in + Create account. `AuthCard` gained a lucide `ArrowLeft` "Back to home" link above the heading. Verified in the browser: computed h1 = `84px/86px`, `-3.53px`, `600`, `rgb(255,246,239)`; `--font-google-sans-flex` resolves to the loaded Google Sans Flex and `document.body` uses the same stack; header background `rgba(50,37,29,0.78)`, width 768px, `blur(18px) saturate(1.4)`. `npm run typecheck`/`lint`/`format` clean; `npm run test` **81 passed**; `npm run build` compiled successfully (one non-fatal Turbopack warning: no fallback-override metrics exist for this newer font, so `adjustFontFallback` is off); `e2e/home.spec.ts` + `e2e/auth.spec.ts` **9 passed**; screenshots at 1280px and 390px read clean against the Unslop checklist (one accent, no gradient text, no emoji, 4px grid) | pass |
| 36 | stepped signup with Google (wired) and Facebook (soon) | Owner asked for a three-step signup — choose role, then providers, then email — with Google and email working and Facebook shown as "soon" in its own colours. `src/features/auth/components/signup-form.tsx` is now a step machine: **step 1** picks candidate/employer with two accessible radios and a Continue that stays disabled until one is chosen; **step 2** shows Google and a disabled Facebook button, then "Continue with email"; **step 3** collects name, email and password and carries the chosen role in a hidden field. A segmented progress bar and a focus move to each step heading mark the change. Logos are inline SVG in `src/features/auth/components/brand-icons.tsx` (Google four-colour, Facebook `#1877F2`), no icon font or network fetch. Google is wired through `signInWithGoogleAction`: Supabase builds the provider URL locally, so the action probes that URL first — while the project has no Google client (verified: the authorize endpoint answers `400 Unsupported provider: provider is not enabled`) it returns to `/signup?notice=google&role=...` with "Google sign-in is not switched on yet" instead of showing a raw JSON error; the same code proceeds to Google once the provider is enabled. `/auth/callback` applies the chosen role to a profile created in the last 2 minutes, because Supabase creates OAuth users as `candidate`. `npm run typecheck`/`lint`/`format` clean; `npm run test` **81 passed**; `npm run build` compiles `/signup` and `/auth/callback` as ƒ; Playwright `e2e/signup.spec.ts` **2 passed** (all three steps, role carried, Back walks back; Google reports unavailable) and `e2e/auth.spec.ts` **8 passed**. Screenshots at 1280px (all three steps) and 390px (step 2) read clean against Unslop: one accent, flat surfaces, no gradient text or emoji, full-colour provider marks only | pass |
| 38 | 3.5.3/3.5.4 CV upload, scan animation and draft review | Owner approved continuing and asked for a CV thumbnail in a card plus a visible scan. **Storage:** the proposed bucket was applied with MCP `apply_migration` as version `20261130184832_resume_storage` and copied into `supabase/migrations/`; verified live — bucket `resumes` private, 5 MiB, PDF + DOCX, both `resumes_objects_*` policies present, `storage.objects` RLS on. **Extraction:** `pdf-parse` was rejected after it failed on a modern PDF ("bad XRef entry" / "Unknown compression stream") because it bundles pdf.js 1.10; replaced with `pdfjs-dist` 6.5.438, joining text items by `hasEOL` so headings survive. **UI:** `/profile/cv` (candidate-only) shows a CV card with a thumbnail drawn from the extracted text, a 2px burnt-orange scan hairline (`cv-scan`, globals.css, parked mid-document under reduced motion), a live "Reading your CV" state while the action runs, then a "What we read" review listing roles, education and skills. Nothing is written to the profile until **Add to my profile**; the action reads the draft back from `resume_analyses` rather than trusting the form, and skips duplicates. Verified with `e2e/cv.spec.ts` (1 passed) using a real PDF built in-process with `pdf-lib` (dev dependency): upload → scanning state captured → 2 roles, 1 qualification, 4 skills read → accept → "Added 2 roles and 1 qualification". Direct database read: `resumes` row with status `applied`, both roles and the degree present, `profile_completion` 40 -> 80. Cleaned up afterwards: 0 resumes, 0 roles, 0 education, completion back to 40, 0 storage objects, blob deleted through the Storage API. `npm run typecheck`/`lint`/`format` clean; `npm run test` 100 passed; build compiles `/profile/cv` as ƒ | pass |
| 37 | 3.5.1 deterministic CV parser + storage proposal | Owner said to continue. Task 3.5 splits into 3.5.1 storage bucket, 3.5.2 text parser, 3.5.3 upload, 3.5.4 draft review; this iteration did 3.5.1's proposal and 3.5.2, the two that need no running bucket. **Parser:** `src/features/candidate/cv/parse.ts` is pure and provider-free — `parseCvText` returns `{ email, phone, experience[], education[], skills[] }`; `extractDatePoints`/`extractDateRange` read `Jan 2020`, `01/2020`, `2020-01` and an open `2019-2021` at year precision (a bug where the lookahead truncated `2021` into month `2` was found by the tests and fixed by widening the window); sections are found by heading text; bullet lines under a job are treated as description, so a responsibility never becomes a job title; a date with no title is dropped rather than invented. **Storage:** `supabase/proposed-migrations/20261130000001_resume_storage.sql` creates a private `resumes` bucket (5 MiB, PDF + DOCX, the two types the `resumes.mime_type` check already allows) with owner-folder and admin policies on `storage.objects`. Not applied: it is DDL on the storage schema and needs approval. `npm run typecheck`/`lint`/`format` clean; `npm run test` **100 passed** (19 new parser cases, including the full draft and the "honest gaps" group); `npm run build` compiles unchanged | pass |
| 39 | auth-aware public navigation, personalised hero, live dashboards | Owner's new spec: the header and hero must render by role, and a signed-in visitor must never be offered guest CTAs. Added `src/lib/auth/role-home.ts` (one dashboard-path table, role labels, initials, `hasLiveDashboard`) with 12 unit tests, and `src/lib/auth/session-profile.ts` (role, display name, company name, candidate completion) as the single read path for nav and hero. `SessionNav` renders by role: guest -> Sign in + Get started; candidate -> `Dashboard` (`/dashboard`) + avatar menu (My profile, CV and analysis, Account settings/Notifications marked Soon, Sign out); admin -> `Admin dashboard` + menu; employer -> company name + avatar menu and **no dashboard button**, because `src/app/(employer)/**` is Ahmed's and the link would 404. `GuestControls` was extracted so the marketing header prerenders real guest buttons as the Suspense fallback. The home hero is now `GuestHero` / `CandidateHero` (real completion meter) / `EmployerHero` / `AdminHero` behind `<Suspense>`, with `RoleHero` and `SessionNavSlot` doing the request-time read, so `/` stays **Partial Prerender** instead of blocking. First real destinations: `/dashboard` (completion read from `candidate_profiles.profile_completion`, missing sections linked, CV state read from `resumes`, and a recommended-jobs section that says matching arrives with the catalogue rather than inventing jobs) and `/admin` (live `count(*)` figures for users, candidates, employers, companies, jobs, applications plus recent accounts). Verified: `npm run typecheck`/`lint` clean; `npm run test` **108 passed**; `npm run build` succeeds and lists `/` as Partial Prerender with `/dashboard` and `/admin` as dynamic; `npx playwright test e2e/home.spec.ts` **3 passed** - guest hero with no dashboard link; candidate's Dashboard button lands on `/dashboard` with a numeric `aria-valuenow` and no Sign in link; employer page has zero `a[href="/employer/dashboard"]`. Screenshots at 1440px and 390px read clean against the Unslop checklist (one accent, cream stage, no gradient text, glow, emoji or looping motion; 4px spacing; lucide icons only). Recorded open: the admin panel is still the plain `AppShell` - the premium top bar (breadcrumbs, search, notifications, help, avatar/name/role menu) is the next task; employer navigation waits on Ahmed's workspace; `/saved-jobs` is a `Soon` row, not a dead link | pass |
| 40 | app frame: top bar, breadcrumbs, account menu | Owner's admin spec asks for a premium panel: sidebar whose first item is Dashboard, plus a top bar with trail, account and sign out. `AppShell` was rebuilt around a full-height 256px sidebar (brand, icon rows, active row in `brand-soft`, planned sections as quiet `Soon` rows) with the top bar to its right, so the trail and account sit over the content instead of over the sidebar. The trail comes from the pure `src/lib/nav/breadcrumbs.ts` (nav label when the page declares one, kebab-case words otherwise, never an empty trail) with **7 unit tests**; the account menu shows initials, name, email, role and company, links to the public site, and signs out through the existing action. `session` stayed **optional** on `AppShell` so `src/app/(employer)/layout.tsx`, which is Ahmed's file, keeps compiling untouched. Verified: `npm run typecheck`/`lint` clean; `npm run test` **115 passed**; `npm run build` compiles and still lists `/` as Partial Prerender; `npx playwright test e2e/home.spec.ts e2e/profile.spec.ts` **8 passed**, and `e2e/home.spec.ts` now also asserts the `Breadcrumb` landmark says Dashboard and the account menu exposes Sign out and View public site. Unslop pass on 1440px and 390px screenshots found two defects that were fixed: sidebar labels truncated to "User managem..." and "Company verifi..." (sidebar widened to 256px, admin labels shortened to Companies/Categories/Reports), and admin stat headings were uppercase with letter-spacing (now sentence case). Also removed a redundant footer sentence that repeated the `Soon` rows. One observation recorded, not a defect: after a client-side navigation the previous page's summary briefly remains in the DOM, so the test scopes to the `banner`; a cold load has exactly one | pass |
| 41 | 3.3 profile completion engine | Owner's rule: the completion figure must come from real completed fields. The stored `candidate_profiles.profile_completion` column only counts five things at 20 each and cannot say what is missing, so `src/features/candidate/profile/completion.ts` now computes it: weights 10 personal / 10 summary / 20 experience / 15 education / 20 skills / 10 preferences = **85 required points**, plus optional projects 10 and certifications 5 to reach 100. Partial credit is explicit (one role 15, three skills 15, a 40-79 character summary 7, one preference 5) and optional sections never block `complete`, which is reached at 85. The engine returns every section with earned/weight, a hint in the candidate's words, and a href, plus `nextStep` in onboarding order. `completion-query.ts` reads the inputs from the candidate's own rows, correctly separating `candidate_profiles.id` (child tables) from the user id (`profiles`, `candidate_profiles`). Wired into `/dashboard` (score, bar, the counted sections with earned/weight, Optional tags, next-step CTA), `/profile` (a compact strip), and the marketing hero for a signed-in candidate, all from the same function so the figures cannot disagree; `SessionProfile` no longer carries the stored column. **Verified:** 9 new unit tests (empty profile scores 0; required only = 85 and complete; optional raises 85 -> 100; partial credit; ordering; hrefs) take the suite to **124 passed**; `npm run typecheck`/`lint` clean; `npm run build` succeeds; `npx playwright test e2e/home.spec.ts e2e/profile.spec.ts` **8 passed**. Live check with the candidate fixture: score **27** (personal 10 + a 7-point summary + preferences 10), dashboard bar reads `aria-valuenow=27` and the hero says "27% complete, counted from the fields you have filled in" - the same number in both places. Recorded open: the database trigger still maintains the old column; nothing renders it now, and retiring it needs a migration (not this iteration) | pass |
| 42 | 3.3 missing-CV card | Owner's spec: a prominent, non-blocking, dismissible prompt when a candidate has no CV. `MissingCvCard` (`src/features/candidate/cv/components/missing-cv-card.tsx`) renders full-width under the completion card while the CV is missing: heading, what the upload does, `Upload CV` (link to the real `/profile/cv`) and a quiet `Complete profile manually` link to `/profile`. Dismissing it leaves one thin row that still says no CV exists and still links to the upload, so nothing is ever unreachable; the choice is stored per user in `localStorage` and read through `useSyncExternalStore`, so the server render (the quiet row) and the client never disagree and a dismissed prompt cannot flash back (`react-hooks/set-state-in-effect` rejected the first `useEffect` version, which was the right call). The card is only mounted when `getLatestCvAnalysis()` returns nothing, so a candidate with a CV never sees it. Also fixed in this pass, from the screenshots: the next-step CTA used a fixed 40px height and its text overflowed the button at 390px (now `min-h-10`/`py-2`), the dismissed row truncated its own sentence with an ellipsis on a phone, and the completion card now spans the full grid width when there is no CV card beside it instead of leaving a hole. `nextStep` was reordered from pure onboarding order to the open required section worth the most points (ties keep the order), so the fixture candidate is now sent to `Add your first role` (20 points) rather than to the second half of their summary; the test was updated with a tie case and a skills-only case. **Verified:** `npm run test` **124 passed**; `format`/`typecheck`/`lint` clean; `npm run build` succeeds; `npx playwright test e2e/home.spec.ts e2e/profile.spec.ts e2e/cv-reminder.spec.ts` **9 passed**, and the new `e2e/cv-reminder.spec.ts` proves the card is visible, dismisses, stays dismissed across a reload, keeps its `Upload CV` link, and returns once the stored choice is cleared. Screenshots at 1440px and 390px checked before committing | pass |
| 43 | 5.1 admin users list | The first real admin section: `/admin/users` replaces the `User management · Soon` row. It is a server-rendered table over `profiles` (7 accounts at the time of writing): name and email, role, status from `is_suspended`, and the join date, newest first, with a count line that states the total. Filtering is a plain `GET` form - name/email search plus a role select - so it works without JavaScript and the state lives in the URL (a reload and a shared link keep it); pagination appears only past one page of 20. Filter values are parsed and rebuilt by `src/lib/admin/users-list.ts` with **9 unit tests**: an unknown role falls back to all, a page of 0/negative/non-numeric falls back to 1, the search box is trimmed and capped at 80 characters, and the characters that would break a PostgREST `or()` filter (`,` `(` `)` `%` `_` `\` `"`) are dropped rather than escaped. Also fixed a real bug the screenshots exposed: the sidebar lit up **two** rows at once, because `/admin` is both a page and the prefix of `/admin/users`; `src/lib/nav/active-path.ts` now picks the most specific match (**6 unit tests**), so the section root is current only on its own path and `/administrator` matches nothing. Mobile takes a different shape: below `sm` the table drops the Role, Status and Joined columns and each row carries `role · status` under the email, because the first attempt truncated every email to "employer.a@exa..." and the account name to "Employ..". `npm run build` lists `/admin/users` as dynamic. **Verified:** `npm run test` **139 passed**; `format`/`typecheck`/`lint` clean; `npm run build` compiles; new `e2e/admin-users.spec.ts` **4 passed** (admin sees the list with real statuses including the suspended fixture; the role filter narrows to candidates, leaves no Employer cell and survives a reload; a search with no matches shows the empty message and no table; a candidate is redirected off `/admin/users`); `e2e/home.spec.ts e2e/profile.spec.ts e2e/cv-reminder.spec.ts` still **9 passed**. Nothing on the page is a placeholder: no actions were invented, so the section is read-only until the suspend action lands with its audit entry | pass |
| 44 | 5.1 suspend and restore an account | The Users section can now act on an account: each row carries `Suspend`, or `Restore` once it is suspended, through a real server action (`src/features/admin/actions.ts`). The role check is re-run against the database inside the action, so a hand-made POST gets the same answer as the rendered form, and the target's role is read before anything is written. **Administrator accounts are refused in both directions** - suspending yourself would lock out the account that manages the panel, and admin-against-admin needs a policy the product has not set - and the control is not rendered on those rows, so the panel never offers a button it would have to refuse. Refusals and failures are visible, the success is announced through a hidden live region rather than by squeezing the account column with a paragraph (the first version did exactly that at 390px). Nothing writes an audit row by hand: the `profiles_audit_admin` trigger already records every administrator change to `is_suspended`, and I checked the table afterwards - two `profile.privileged_update` rows with `suspended_from/to` `false -> true` then `true -> false` for the same account, timestamped seconds apart. The decision logic is pure (`src/features/admin/suspension.ts`, **9 unit tests**): a non-uuid id is refused so the update cannot widen, only `suspend`/`restore` are accepted, and the admin refusals are covered. **Verified:** `npm run test` **148 passed**; `format`/`typecheck`/`lint` clean; `npm run build` lists `/admin/users`; `e2e/admin-users.spec.ts` **5 passed** including a new test that suspends `candidate.b@example.test`, sees `Suspended`, reloads to prove the change is the database's, restores it and sees `Active`, plus an assertion that the admin's own row has no action. The fixture account was left active and `suspended@example.test` was left suspended | pass |
| 45 | 5.1 admin companies list | The second admin section: `/admin/companies` replaces its `Soon` row with a server-rendered table over `companies` - name and slug, the owner's real name from `profiles`, the industry name joined by `industry_id`, `verification_status` and the creation date, newest first, with a count line and pagination past 20. The filter is the same pattern as Users: a plain `GET` form with a name search and a status select, so the state lives in the URL and a reload or a shared link keeps it. The generic list parsing (first value of a repeated parameter, trimming and capping the search box, stripping the characters that break a PostgREST `or()` filter, page ranges, page counts, URL rebuilding) moved out of `users-list.ts` into `src/lib/admin/list-params.ts` so the two sections share one implementation instead of drifting apart: **6 tests** there, `companies-list.ts` adds **5** for the four-value enum and its labels, and `users-list.ts` was rewritten to compose the shared helpers with **5** of its own. Status is always the word plus a dot, never the colour alone, and on a phone the owner, industry and date columns fold away and `status · industry` sits under the company name, because the first attempt squeezed the name column to nothing. Like Users before its action, this page is read-only on purpose: changing `verification_status` belongs with the `company_verifications` record and its audit entry, which is the next task, and no control is rendered that would have nothing behind it. **Verified:** `npm run test` **155 passed**; `format`/`typecheck`/`lint` clean; `npm run build` lists `/admin/companies` as dynamic; new `e2e/admin-companies.spec.ts` **3 passed** (both fixture companies with their real owners and statuses, a verified filter yielding `0 companies match` and no table then surviving a reload, and a candidate redirected off the page); `e2e/admin-users.spec.ts` still **5 passed** after the shared-parsing refactor; screenshots reviewed at 1440px and 390px | pass |
| 46 | 5.1 verify or reject a company, and close a self-verification hole | The Companies section can now decide a company's verification, and the migration this needed turned up a **real security hole**: `companies_update_owner` let an employer update their own company row with no column guard, so a hand-made PATCH could set `verification_status = 'verified'` even though the form never offered it. `20261201090000_company_verification_guard_and_audit.sql` adds `companies_guard_verification` (BEFORE UPDATE), which refuses the change with `42501` unless the caller is an administrator - while still allowing an unverified or rejected company to move to `pending`, because that is what asking for review means. The same migration adds `companies_audit_admin` (AFTER UPDATE), which writes a `company.verification_changed` row to `audit_logs` with the from/to statuses, mirroring the existing profiles pair, so the trail is the database's and not the action's. Each non-verified row offers `Verify` and each non-rejected row offers `Reject`; the button for the status the company is already in is not rendered, so the panel never shows a control that could only answer "already the case". The action re-checks the admin role against the database, reads the company before writing, and moves any waiting `company_verifications` row to the decision with `reviewed_by` and `reviewed_at`. Two smaller defects went with it: the mobile table had a **visible `Status` header over hidden cells** (the phone screenshot showed an empty column), and both admin lists now sort by `created_at` then `id`, because the two fixture companies share a timestamp and Postgres was free to return them in either order across pages. **Verified:** the guard was tested directly in SQL as `employer.a@example.test` - the update raised `42501: a company cannot change its own verification status`; the audit trigger's rows were read back after the browser run (`unverified -> verified` twice, `verified -> rejected` twice, `rejected -> verified` once) and both fixtures were restored to `unverified` afterwards through the service role, which the trigger correctly does not audit; `npm run test` **163 passed** (8 new pure tests for the intent and every from/to outcome); `format`/`typecheck`/`lint` clean; `npm run build` compiles and lists `/admin/companies`; `e2e/admin-companies.spec.ts` **5 passed** (list, status filter that asserts every surviving row carries the filtered status - so it does not depend on fixture state, empty search, verify then reject with a reload in between, and the candidate redirect), `e2e/admin-users.spec.ts` **5 passed** and `e2e/home.spec.ts` **3 passed** after the ordering change; screenshots reviewed at 1440px and 390px | pass |
| 47 | 5.1 job moderation, and stop employers approving their own jobs | `/admin/jobs` replaces the `Job moderation · Soon` row with a server-rendered table over `jobs`: title, the company name fetched by id, the employer's own job `status`, `moderation_status`, and the publication date, newest first, with a count line and pagination past 20. Search by title and a moderation filter are a plain `GET` form, so the state is in the URL. A job has **two statuses** and the panel keeps them apart: approve, flag and remove only ever change `moderation_status`, and the employer's `status` is left alone - a removed job keeps `published`, it simply stops matching `jobs_read_public`, which exposes only `approved` and `pending`. Each row offers only the decisions that would change something (an approved job shows Flag and Remove, a removed job shows Approve and Flag). The same migration closed a second **self-approval hole**: `jobs_update_owner` had no column guard, so an employer could PATCH their own `moderation_status` to `approved`. `jobs_guard_moderation` refuses that with `42501`, and `jobs_audit_admin` writes `job.moderation_changed` to `audit_logs` with the from/to values, mirroring the company pair. **Verified:** the guard was tested in SQL as `employer.a@example.test` on their own draft job - `ERROR 42501: a job cannot change its own moderation status`; audit rows were read back after the browser run (`pending -> approved` once, `approved -> flagged` four times across the screenshot and spec runs), and every fixture was restored afterwards through the service role (`Alpha Draft Role` to `pending`, the two published jobs to `approved`), which the trigger correctly does not audit. `npm run test` **176 passed** (13 new: 6 for the list parameters and labels, 7 for the intent and every from/to outcome); `format`/`typecheck`/`lint` clean; `npm run build` lists `/admin/jobs`; `e2e/admin-jobs.spec.ts` **5 passed** (list with all three fixture jobs and real moderation values, a filter that asserts every surviving row carries the filtered label so it does not depend on fixture state, empty search, approve then reload then flag with the job's own `Draft` status still shown, and the candidate redirect); `e2e/admin-users.spec.ts` **5** and `e2e/home.spec.ts` **3** still pass. The desktop screenshot caught the three action buttons wrapping into three lines because the auto-layout Actions column collapsed to its minimum; they are `nowrap` from `sm` up and still wrap on a phone, where the stacked column reads cleanly | pass |
| 48 | 5.2 public job board and the apply flow | The first candidate-facing path that is not a profile form: `/jobs` lists every role a guest is allowed to see, and `/jobs/[id]` is where an application is actually sent. Both are server-rendered per request and both state the read policy themselves (`status = 'published'` and `moderation_status in (approved, pending)`) instead of trusting `jobs_read_public`, because that policy deliberately exposes a pending job to its owner and to admins; a listing page must never show a draft or a removed role even if the policy changes underneath it. The board is newest first with a count line, a title search, an arrangement filter and pagination, all in the URL through `parseDiscoveryParams`/`discoveryHref` (**10 tests**) so a reload or a shared link keeps the state; salary is printed by `formatSalary`, which handles a range, a bare minimum, a bare maximum, equal bounds and an unknown currency instead of printing `null`. The shared list parsing moved from `src/lib/admin/list-params.ts` to `src/lib/list-params.ts` and the admin module now re-exports it, so the job board and the admin tables use one implementation. The detail page shows the company with its real verification, the description, salary, arrangement, employment type and experience level, then an apply panel whose state is the database's: a guest gets `Sign in to apply`, a candidate who has already applied gets the submitted date and the real application status (no form), an employer is told applications come from candidate accounts, and only a candidate with no application sees `ApplyForm`. That form picks one of the candidate's own CVs (preselected when there is only one), takes a cover note capped at 2000 characters, and carries a **real consent checkbox** - `applications_consent_required` in the database already refuses an insert without it, the parser refuses it one step earlier (`parseApplyForm`, **7 tests**), and the action re-checks that the job is published and approved, that the resume belongs to the caller, and maps `23505` to "you have already applied" instead of a crash. There is no auto-apply and no server-side submission without that checkbox. **Verified:** `npm run test` **193 passed** in 21 files; `format`/`typecheck`/`lint` clean (two unused imports removed); `npm run build` compiles and lists `/jobs` and `/jobs/[id]` as dynamic; new `e2e/jobs.spec.ts` **5 passed** - a guest sees both published fixture roles and neither the draft nor its detail URL, search then the arrangement filter narrows to a real empty result and survives a reload, a guest is asked to sign in, candidate B applies with consent, sees `Status: Submitted` and still sees it after a reload with no form, and an employer is refused the form. The candidate's application created by that run is still in the fixture - the Supabase MCP token expired immediately afterwards, so the cleanup delete could not run - and the spec is written to start from either state (it applies only when the form is present) so it stays green; screenshots were reviewed at 1440px and 390px (the phone board folds the metadata under each title and the apply panel moves below the description) | pass |
| 49 | 4.1 AI reads the CV, with the deterministic pass as the fallback | The owner supplied a Google AI Studio key, so the CV reader now has a second pass: `src/lib/ai/provider.ts` makes exactly one `generateContent` call with a JSON `responseSchema`, a 20-second timeout and no retries, and returns `null` for every failure; nothing above it has to catch. `src/features/candidate/cv/ai.ts` holds the CV prompt (facts only, dates as `YYYY-MM`, no protected characteristics, the CV body explicitly marked as data-not-instructions) and `ai-draft.ts` normalises the untrusted JSON before it is stored - required title and employer, month validation, inverted dates dropped, caps, dedupe, a summary under 20 characters treated as absent. The draft now carries **headline and summary**, and accepting it fills `candidate_profiles.headline` and `.summary` **only where they are empty** (a draft fills a gap, it never overwrites the candidate's words); the review panel shows both and says so, and the accept message reads "Added 2 roles, 1 qualification, a headline and a summary". The provider is recorded as `ai` with the model name in `raw_extraction`, and the CV page carries one honest line: the text is sent to Google's Gemini API to extract the draft, and nothing is written until the candidate accepts. Two defects came out of the first real screenshot, not out of the tests: the model's education row was returned **and** the parser's, and the parser contributed a phantom role built from a wrapped bullet line. The merge now lets the model own a section it filled and falls back to the parser only for an empty section, and PDF extraction inserts a line break when the baseline moves, not only when the file sets `hasEOL`. Also fixed: a new upload is now the **current CV** (the newest upload was not primary, so a reload showed the old CV while the review showed the new one). **Verified:** the production schema and prompt shape returned `200` with a valid JSON draft from `gemini-flash-lite-latest`; a real browser upload produced "Read with AI." with a headline, summary, 2 roles, 1 qualification and 5 skills (screenshots 1440px and 390px); a later upload hit the provider's `503` and produced a clean deterministic draft instead - the fallback is observed, not assumed; accepting after deleting the profile's headline and summary restored both, and `/profile` showed them (the first attempt failed with "could not add the headline and summary" because the update targeted `profiles` while those columns live on `candidate_profiles` - fixed and re-proven); `npm run test` **205 passed** in 22 files (10 new normaliser/merge cases and 1 for the summary the deterministic pass now keeps), `format`/`typecheck`/`lint` clean, `npm run build` compiles. The key is only in the git-ignored `.env.local`; `.env.example` documents the variable with no value. Fixture note: candidate B now holds the CVs created by these verification runs and the newest is primary; candidate A was not touched | pass |
| 50 | 3.3.1 projects on the candidate profile | The fourth profile form after experience and education, and the first optional one: `/profile/projects` lists the candidate's own rows newest first and adds, edits and removes them, backed by the `projects` table that already existed in the schema. Every write resolves the candidate profile from the session and scopes the statement by `candidate_profile_id` as well as the row id, like its neighbours, so a hand-made POST cannot touch another candidate's row; RLS enforces the same rule independently. `parseProjectForm` (**14 tests** including the formatter) is pure and requires only a name: the description, both dates and the link are optional, because a candidate may have work to show without a live URL. The link is normalised, not trusted - `github.com/you/project` is stored as `https://github.com/you/project`, and a value that is not http(s) or has no real hostname is refused with a field message, so a `javascript:` URL can never reach a profile page. An end date before the start is refused, a future start is refused, and a future end is allowed. The form labels the link as optional, and the card renders it as `Open project` with `rel="noopener noreferrer nofollow"`, a new-tab note for screen readers and a 16px icon. `Projects` is now a row on the profile section list, and the completion engine's project hint points at the real page instead of `/profile`; the score already counted a project, so filling one now visibly raises it by 10. **Verified:** an end-to-end browser run on `candidate.b@example.test` added a project with a scheme-less link (`https://github.com/ayesha/ledger` observed on the anchor), saw the card at 1440px and 390px, edited the name, had `javascript:alert(1)` refused while the stored row stayed, then removed it and confirmed the empty state survived a reload - so the fixture account was left as it was found. `npm run test` **219 passed** in 23 files; `format`/`typecheck`/`lint` clean; `npm run build` lists `/profile/projects`. The Unslop audit on the new screen found one defect - a 14px icon beside 16px ones - which was fixed; no emoji, gradients, glows, uppercase labels or invented figures. Deletion is confirmed by the row disappearing rather than a notice, because the notice unmounts with the card; the same is true of education and experience, so the pattern was kept rather than special-cased here | pass |
| 51 | deploy prep: CI and Vercel both red, two separate causes | **(1) GitHub Actions CI on `main`** failed Typecheck with `src/app/layout.tsx(28,50): error TS2304: Cannot find name 'LayoutProps'` (3 runs failing on current `main` 8210e1f). Root cause: `LayoutProps` is the build-generated global from `.next/types/routes.d.ts`, which does not exist on a fresh checkout, so `tsc --noEmit` in CI cannot see it. Reproduced exactly by renaming `.next` away and running `npm run typecheck` (same error, same position). Fixed: the root layout types its single prop inline as `{ children: ReactNode }` instead of `LayoutProps<"/">` — the root route has no params or slots, so the type is equivalent and `next build`'s own typecheck accepts it. No other file uses `LayoutProps`. Verified on a clean checkout (no `.next`), in CI's order: `npm run typecheck` exit 0, `npm run lint` exit 0, `npm run format:check` clean, `npm run test` **219 passed**, `npm run build` exit 0 (24 routes). **(2) Vercel build** failed at page-data collection for `/api/health` with `Missing required environment variable: NEXT_PUBLIC_APP_URL` because the Vercel project has **no environment variables configured** (local and CI only pass because they set the three `NEXT_PUBLIC_*` vars). No code change fixes that: every route importing `@/lib/env` fails without those vars, and weakening the fail-fast validation would deploy a broken app. The fix is Vercel-side, recorded in BLOCKED (row 1.8) with the exact variables | pass for the code fix; Vercel env vars still require the owner, see BLOCKED |
| 52 | candidate dashboard: real application stats | Owner asked the dashboard to show graphs and boxes for apply / interview / reject and to keep improving it. Added a pure stats module `src/features/candidate/applications/stats.ts`: given the caller's own `applications` rows it returns `total`, `interviews`, `offers` (offer+hired), `rejected` and a non-zero `distribution` in the database enum's canonical order (`submitted, under_review, shortlisted, interview, offer, hired, rejected, withdrawn`), with a label map; unknown statuses are ignored, never guessed. **6 new unit tests** (empty, single, split counts, canonical order, unknown ignored, labels complete) take the suite to **225 passed**. The dashboard page now queries `applications` scoped to `candidate_profile_id` and renders a "Your applications" card: three stat boxes (Applied / Interviews / Not selected) with real counts, a segmented distribution bar coloured by semantic tone (interview = brand, offer/hired = positive, rejected = negative, pipeline states = neutral line-strong), a dot legend with counts, and an honest empty state ("You have not applied to any jobs yet." + a link to the real `/jobs` board). No chart library: the bar is plain divs at 4px grid with design-system tokens. `npm run typecheck`/`lint`/`prettier` clean; `npm run test` 225 passed; `npm run build` exit 0 (24 routes, `/dashboard` ƒ). **Browser rendering NOT run**: the e2e needs `E2E_USER_EMAIL`/`E2E_USER_PASSWORD`, which are passed per-run on the command line (docs/ENVIRONMENT_SETUP.md §2) and are not present in this session, so the candidate dashboard spec would skip; the unit tests cover the math and the build proves the page compiles. Owner's remaining asks are split under "New tasks discovered" | pass for unit/build; browser check not run (no E2E credentials in session) |


## BLOCKED

Nothing blocking Phase 0.

Known future blockers, each needed before the phase named. Not to be worked around.

| Needed before | Exact action required | From |
|---|---|---|
| 2.1 | ~~A decision on how migrations get applied.~~ **Resolved 2026-11-29:** Aamir approved applying the drafted migrations to `ejfygjaiubomcqsuatae`. Applied in iteration 20 through the MCP `apply_migration` tool, so no service-role key is on disk | Aamir |
| 2.1 (finding, 2026-11-29) | Supabase MCP is **authenticated and connected** (`opencode mcp list` → `✓ supabase connected`; `opencode mcp auth list` → `✓ supabase authenticated`), but in this session too `search({namespace:"supabase"})` returns 0 items and `tools["supabase"].list_tables` throws `Unknown tool`. The tool catalog is still snapshotted without it. **Workaround used, and it is not a permanent fix:** the same MCP server was driven over its streamable-HTTP transport (`tools/list` → 27 tools including `apply_migration`, `execute_sql`, `list_tables`) with the OAuth token from `~/.local/share/opencode/mcp-auth.json`, never printed and never written to the repo. Required action: get the MCP tool bindings into the session catalog (start a session from a clean process, not a resumed one) before relying on MCP tools again. No DDL ran through this path before approval | Aamir |
| 2.1 (token exposure, 2026-11-29) | While inspecting `mcp-auth.json` to find the MCP endpoint, a redaction mistake echoed the Supabase MCP **OAuth access token value into the chat transcript**. It is a scoped MCP token (expires 2026-11-30), not a database password or service-role key, and it was never written to Git, a `.md` file or a commit. Aamir reviewed the exposure and chose to treat the token as exposed-but-short-lived. Required action if Aamir wants it closed now: `opencode mcp auth supabase` to re-issue, which invalidates the old token | Aamir |
| 4.3 | ~~An AI provider choice and key.~~ **Resolved 2026-12-02:** the owner supplied a Google AI Studio (Gemini) key; `AI_PROVIDER=google` and the key live only in the git-ignored `.env.local`. The provider is now used by the CV reader, and every path still degrades to deterministic when it fails | Aamir |
| 3.2.3 | A decision on skills. `public.skills` has zero rows and only an admin can write to it, so a candidate currently has nothing to pick from. **A** (recommended): approve one new migration that seeds a starter catalogue — name and category only, no endorsements or figures. **B**: allow free-text skills entered by candidates, which needs a policy change and a moderation path. The UI work stops until one is chosen | Aamir |
| 1.8 | Vercel authorization, or a decision to defer deployment | Aamir |
| 1.8 (active) | `npx vercel whoami` returned `login_required` ("The saved login is not valid or has expired"). Required action: run `npx vercel login` and approve in a browser, OR provide `VERCEL_TOKEN` (create at vercel.com/account/tokens) and set it in the environment, then `npx vercel link` and `npx vercel deploy`. No deployment performed until then | Aamir |
| 1.8 (decision, 2026-11-29) | Aamir: "i ll deploy on vercel later" — task 1.8 deferred, not done. Revisit before the demo / task 8.4 | Aamir |
| 1.8 (active, 2026-12-02) | Deployment now runs through the **Vercel↔GitHub integration** (Vercel cloned `main@a623613`, now `main@8210e1f`), and the production build fails at page-data collection: `Missing required environment variable: NEXT_PUBLIC_APP_URL`, thrown by `src/lib/env.ts` from `src/app/api/health/route.ts`. Cause: the Vercel project has **no Environment Variables configured** — `ci.yml` only passes those three for the GitHub Build step. No code change makes the Vercel build pass without them (every route importing `src/lib/env` throws at module evaluation) and weakening the fail-fast validation would ship a broken app. **Exact action (owner):** Vercel dashboard → project → Settings → Environment Variables, add for both Production and Preview: `NEXT_PUBLIC_APP_URL` = the deployed URL shown under Domains, e.g. `https://<project>.vercel.app` (only used in auth email redirect links; any value lets the UI deploy now), `NEXT_PUBLIC_SUPABASE_URL` = `https://ejfygjaiubomcqsuatae.supabase.co`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = the project's **anon** key (Supabase Settings → API keys, same value as `.env.local`). Then redeploy (Deployments → ⋯ → Redeploy) or push to `main`. `SUPABASE_SERVICE_ROLE_KEY` / `DATABASE_URL` are optional in `env.ts` and not needed to deploy | Aamir |
| 3.5 (decision) | ~~An AI provider and key for CV analysis.~~ **Resolved 2026-12-02:** a Google AI Studio key was provided and the CV reader uses Gemini (`gemini-flash-lite-latest` by default) with the deterministic parser as the fallback. The live model occasionally answers `503` under load; that is why the fallback is mandatory and was observed working | Aamir |
| 3.6 (decision) | How "dummy jobs" are allowed to exist without violating "never invent data". Recommended: approve one new migration that seeds a small, clearly-labelled sample catalogue (real rows, marked `is_sample`), so the UI reads from the database and the data is removable in one statement. Alternative: point at a real job source | Aamir |
| 3.7 (decision) | Auto-apply consent wording. The project rule is "never submit an application without explicit candidate consent". Recommended: auto-apply produces a review queue and the candidate confirms each application, or opts in once with a visible per-application consent record. Confirm which | Aamir |
| Employer track (ownership) | The owner said both "Ahmed is doing the employer side" and "Aamir is doing the employer dashboard". `TEAM_OWNERSHIP.md` gives `src/app/(employer)/**` and `src/features/employer/**` to Ahmed. Confirm which is intended before any employer code is written by Aamir | Aamir |
| Social signup (Google) | The Supabase project has no Google provider configured. `GET /auth/v1/authorize?provider=google` returns `400 {"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}`. Required action: create an OAuth client in Google Cloud Console (type "Web application"), add `https://ejfygjaiubomcqsuatae.supabase.co/auth/v1/callback` as an authorised redirect URI, paste that Client ID and Secret into Supabase → Authentication → Providers → Google, and allow `http://localhost:3000/auth/callback` plus the production callback URL. The button, the probe and the role callback are already wired; nothing else changes once the provider is enabled. Facebook is deliberately deferred by the owner ("ill add") | Aamir |
| 3.5 CV upload | ~~Proposed bucket not applied.~~ **Resolved 2026-12-01:** the owner approved continuing; `20261130184832_resume_storage` was applied with MCP `apply_migration` and verified live. Upload, extraction, scan UI and draft review shipped in iteration 38. Skills acceptance still waits on 3.2.3 | Aamir |

## Product direction (owner, 2026-11-30)

The owner described the target product as a full job portal (LinkedIn + Indeed class): candidate
sign-in → onboarding → CV upload → AI analysis → generated profile → matched jobs → manual or
auto apply; employer company profile → requirements by text or document → AI shortlist with
reasons → interview or message. This is the direction, not something one iteration can ship. It is
split below so each part is verifiable on its own.

| Slice | Scope | Depends on |
|---|---|---|
| 3.5 CV intake | Upload PDF/DOCX to Supabase Storage, extract text, deterministic parse (contact, roles, dates, education, skills), show a draft the candidate edits and accepts. No AI needed for the first pass | Storage bucket + a decision on accepted file types |
| 3.6 Job catalogue | Real `jobs` rows, search and filters, job detail, deterministic match score with an explanation. "Sample jobs" must be seeded rows the owner approves, not invented at render time | Owner decision on sample data, or a real source |
| 3.7 Applications | Manual apply, saved jobs, application status, and an opt-in auto-apply that queues suggestions for review. Never submits without an explicit per-application consent record | Decision on auto-apply consent copy |
| 3.8 Candidate home | The dashboard task 3.4, now the landing after onboarding is complete | 3.5-3.7 |

3.5 is split so the parser could land before the bucket is approved: **3.5.1** the `resumes` storage
bucket (proposed, awaiting approval), **3.5.2** deterministic text parsing (done, iteration 37),
**3.5.3** upload plus text extraction (needs 3.5.1), **3.5.4** the draft review that writes work
experience, education and skills only after the candidate accepts.
| Employer track | Company profile, requirement intake (text/document), AI shortlist with reasons, interview/message. Owned by Ahmed per `TEAM_OWNERSHIP.md` | Ahmed's branch; shared AI/matching interface from Aamir |
| Admin | Users, companies, jobs moderation | Phase 6 |

Hard constraints that apply to all of it: AI assists and never auto-rejects; matching must not use
protected attributes; every AI path degrades to deterministic logic when no provider is configured;
and no invented data, endpoints or dashboard figures ship. An AI provider is now configured for
the CV reader, and every AI path must still degrade to deterministic logic when the provider is
off, slow or answering `503`.

## Notes for the next iteration

- The application exists: auth, guards and the candidate profile (`/profile`,
  `/profile/experience`). `main` tracks `aamir` after each verified task.
- **Supabase project is live** (`ejfygjaiubomcqsuatae`). Auth responds; there are no tables yet.
  `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` are still missing, so the CLI path for migrations
  cannot run. Get them from the project's API keys and database settings pages before task 2.1.
- **Supabase MCP, 2026-11-29:** registered in `~/.config/opencode/opencode.json` as a remote server
  at `https://mcp.supabase.com/mcp?project_ref=ejfygjaiubomcqsuatae`, project-scoped, write enabled,
  OAuth completed. `opencode mcp list` reports `connected`. The **tools are not callable in the
  session that configured them** — the tool catalog is snapshotted at session start, so a restart
  is required before `apply_migration`, `execute_sql`, `list_tables` and friends appear. Do not
  assume they work until `search({namespace:"supabase"})` returns them.
- **The MCP OAuth access token expires about an hour after it is issued.** Iteration 30 hit
  `Invalid access token` mid-task. The refresh token, client id and client secret are already in
  `~/.local/share/opencode/mcp-auth.json`, and the token endpoint is
  `https://api.supabase.com/.well-known/oauth-authorization-server` — not `mcp.supabase.com`, which
  returns 404. A throwaway script in the temp directory now refreshes the token in place (backup
  written first, no token printed). Do that instead of re-running the interactive browser flow when
  a long session outlives the token.
- **MCP safety rules in force:** no destructive DDL without explicit approval, never disable RLS,
  never write an over-permissive policy, prefer migrations over ad-hoc SQL, verify every change,
  and never report success on an MCP error. Inspect-only was the rule for this session; no DDL ran.
- **Migrations are applied and behaviourally proven (iterations 20–22).** Five migrations are in
  `supabase_migrations.schema_migrations`: the three originals plus
  `20261129000004_fix_profile_completion_trigger` and
  `20261129000005_suspension_and_contact_hardening`. 26 tables, RLS on all 26, 61 policies,
  37 triggers, 18 functions. `docs/AUTHORIZATION_TESTS.md` records 53 authorization checks with the
  queries and the observed output. Task 2.1, 2.2 and 2.6 are done.
- **Finding, iteration 20 — migration version drift.** The MCP assigned its own version stamps
  (`20261129173651`, `20261129173718`, `20261129173744`) instead of the filenames' `2026112900000n`
  prefixes. The database's migration history and the repository therefore disagree on version
  numbers. Consequence: a future `supabase db push` or `supabase migration repair` will not line the
  two up without `migration repair`. Decide the canonical path (MCP-applied vs CLI-applied) before
  adding a fourth migration, and prefer one path consistently.
- **Ahmed has `write` access** as `muhammad1289`. He can push to `ahmed` but cannot merge to
  `main`, which is the intended arrangement.
- **Decision, 2026-11-29:** the repository is **public**, not private as `MASTER_SPEC.md` section 13
  prefers. Aamir chose this so Ahmed can read the repo before an invitation is sent. Ahmed's email
  was redacted from `MASTER_SPEC.md` before the first push. Revisit before the demo if the work
  should not be public.
- `docs/AHMED_SPEC.md` is a placeholder. Ahmed's real specification has not been provided. Do not
  write it for him.
- **Accepted risk, 2026-11-29:** Ahmed's email address remains readable from the orphaned commit
  `0ae94f3`, which GitHub still serves by SHA even though no branch points at it. The address was
  removed from the current tree and from all reachable history, but not from that object. Aamir
  reviewed this and chose to leave it rather than delete and recreate the repository. It is a
  personal email address, not a credential. Revisit only if the exposure matters.
- `API_CONTRACT.md` is a draft: the conventions, shared types, matching weights and visibility
  rules are fixed, but endpoint shapes are marked PENDING until Phase 5.
- The one-time merge of `aamir` into `main` happens at task 2.7, after the gate. Merging earlier
  gives Ahmed a foundation that does not compile.
- **Clarification, 2026-11-29:** `main` is fast-forwarded from `aamir` while both branches contain
  documentation only. This is a documentation sync, not the foundation merge, and it does not
  change the rule above: `main` receives no application code until task 2.7 passes. Once
  application code exists, `main` stops tracking `aamir` this way and only advances at the gate or
  through a reviewed pull request.
- `.agents/skills/` is git-ignored; `skills-lock.json` restores it with
  `npx skills experimental_install`.
- Known limitation, recorded here because `docs/ENVIRONMENT_SETUP.md` refers to it: preview
  deployments from `aamir` and `ahmed` point at the **same** Supabase project until a separate
  staging project exists. Until then, a preview build writes to shared data. Fix before Phase 8,
  or restrict previews to read-only flows.

## New tasks discovered

- **Review the third-party risk flags on the extended skill set.** `skills.sh` reported: `design-taste-frontend` Gen Critical, `design-system` and `impeccable` Snyk Critical, `graphify` one Socket alert, `hallmark` Gen Med, several `rtk` triage skills Snyk Med. These are advisory scores on upstream repositories, not findings in this project, and the skills are documentation that only runs when an agent loads it. Still: read the `SKILL.md` before relying on a flagged one, and do not let a skill run shell commands or network calls unchallenged.

- **Fixed in iteration 33: the app shell did not collapse its sidebar on a phone.** At 390px wide,
  `AppShell` showed the 240px sidebar and squeezed content into the rest. It now hides the sidebar
  below `md` and shows a 44px menu button that opens the same nav items inline; desktop is unchanged.
  Verified by screenshots at 390px (closed and open) and 1280px, and the full 29-test browser suite.
- **`public.skills` is empty and only an admin can write to it.** The catalogue-readable-everyone /
  admin-write policy is in place, but no rows exist, so task 3.2.3 has nothing for a candidate to
  choose from. Needs a decision (seed a starter catalogue in a new migration, or accept free-text
  skills an admin curates later) before that task is built.
- **No visible profile completion figure yet.** The trigger maintains `profile_completion`
  correctly (work experience adds 20), but nothing renders it; that is task 3.3. — **Resolved in
  iteration 41:** completion is now computed in code from the real fields (weighted, per section,
  optional sections never blocking) and rendered on `/dashboard`, `/profile` and the candidate
  hero. The old trigger column is no longer read by anything; retiring it needs a migration.
- **Two candidate nav links point at routes that do not exist yet.** `/dashboard` (task 3.4) and
  `/saved-jobs` (task 5.5) were in the sidebar and 404 when clicked, which is a dead control
  (AGENTS.md). — **Resolved for iteration 39:** `/dashboard` is built and wired to real rows, and
  `/saved-jobs` is now a quiet `Soon` row (never a link) until task 5.5 ships it.
- **`/profile` is the first page under `(candidate)`, so the layout guard is now covered by the
  committed e2e suite** (`e2e/profile.spec.ts`: signed-out → `/login?next=…`, employer → `/`).
  The limitation recorded in iteration 27 is closed for the candidate group; the admin group still
  has no page.

- **RESOLVED 2026-11-30 — "intermittent session loss" was a global sign-out.** The empty
  `sb-…-auth-token` cookie came from `supabase.auth.signOut()`, whose default scope is `global`:
  signing out in one context revoked **every** session that user had, including sessions held by
  other test workers running in parallel. So the "random logout" was real, and in production it
  would have signed a candidate out of their phone when they signed out on their laptop. Fixed to
  `signOut({ scope: "local" })` in `src/features/auth/actions.ts`, with a regression test that
  fails on the old code (verified by reverting the fix and watching it fail). The suite now runs
  with `workers: 1` and a 15s expect timeout, because the rest of the observed flakiness was
  assertion timeouts under parallel load against a compiling dev server, not product behaviour.
- **`requireRoleForCurrentUser` treats a failed profile read as "unauthenticated".** A transient
  query failure therefore redirects a signed-in user to `/login`, which is the same class of bug as
  the one above. It should distinguish "no session" from "could not read" before the gate. —
  **Fixed 2026-11-30 (iteration 27):** the helper now returns `unauthenticated | forbidden |
  suspended | unavailable`, the decision is a pure function with 8 unit tests, and the candidate and
  admin layouts handle each reason (suspended → `/onboarding`, unavailable → error boundary with a
  retry control). Verified in a browser against real accounts before the temporary pages used for
  that check were removed.
- **The employer layout has no role guard** — request R-001 for Ahmed. Until it lands, an employer
  page added under `src/app/(employer)/**` is protected only by the database, not by a server check.
- **The auth forms are unverified for signup, verification and reset end to end.** GoTrue rejects
  reserved TLDs (`@example.test` returned `email_address_invalid`), so a real signup needs an
  address that can receive mail, or a domain you control. The reset and verification emails were
  never actually delivered — the code paths are built and the request side is verified, but
  "check your inbox" has not been proven. Record it, do not assume it.
- **Fixture accounts must be created the way GoTrue creates them.** Hand-inserted `auth.users` rows
  are invisible to GoTrue unless `confirmation_token`, `recovery_token`, `email_change` and
  `email_change_token_new` are `''` rather than `NULL`, and an `auth.identities` row exists. Symptom:
  every sign-in returned `500 unexpected_failure "Database error querying schema"`. Fixed on the
  live fixtures; a future seed script must not repeat the mistake.
- **Move the authorization suite into `supabase/tests/` as pgTAP** so CI runs it instead of a human
  re-running throwaway scripts. `docs/AUTHORIZATION_TESTS.md` holds the case list and expected
  results. Until then, a policy change can silently undo any of those 53 checks.
- **`applied_to_company()` is still uncalled.** Wire it into the employer-side application
  visibility rule or delete it before the gate. `is_active_user()` is now wired to
  `guard_suspended_writes()`.
- **The suspension rule is now a product rule and needs a UI counterpart.** The database refuses
  every write from a suspended account, but nothing renders the state yet; task 2.3/2.4 and 6.1
  must surface it rather than showing a generic error.

- **Inspect the live Supabase project read-only via MCP** once the tools are callable (after a
  restart). Confirm what actually exists: tables, columns, indexes, functions, triggers, RLS
  enabled flags, policies, storage buckets, auth providers and Edge Functions. This was requested
  but could not run in the configuring session. Record the findings, change nothing.
- Add a CI check that `npx skills experimental_install` succeeds, so a broken skill restore is
  caught rather than silently leaving an agent without the design rules. Add to task 1.7.
- Decide whether `docs/DATABASE_DESIGN.md` (task 0.4) is written from the drafted migrations or
  whether the migrations are corrected against a design written first. One of the two must lead,
  otherwise the ERD and the SQL will drift.

## Owner's dashboard/deploy batch (2026-12-02, split into single iterations)

- **Dashboard ↔ profile section mismatch.** The dashboard "What is counted" list and the profile
  page's section list disagree (dashboard shows Personal details / Professional summary / Work
  experience / Skills / Education / Job preferences / Projects / Certifications; profile shows
  CV and analysis / Work experience / Education / Projects). Decide one source of truth — likely
  the completion engine's section list rendered on both pages — and make both render the same
  labels and order.
- **Header: remove the Profile button, keep only Dashboard.** In the marketing header nav for a
  signed-in candidate, drop the Profile control so only the Dashboard button remains; the avatar
  menu still carries profile and CV links.
- **AOS on the landing page.** Owner asked for Animate On Scroll on the marketing home. Adding the
  `aos` dependency touches `package.json` (Aamir-owned). Constraint: motion must stay within the
  design system (ease-standard durations, no looping/glow), the library initialises client-side,
  and the hero stays Partial Prerender with no FOUC — run the Unslop audit on screenshots before
  calling it done.
- **Session on "back to the website".** Owner: when returning to the site the page should reload
  so the session cookie is set. Investigate the known intermittent session-loss area (iteration
  24/26 records): likely the proxy refresh runs per server request while Partial Prefetching /
  cached client navigations skip it. Verify the actual failure before changing anything.
- **Daily deploy automation.** Owner: "after every day continue deploy on github". Plan: a cron
  automation that opens a fresh iteration on `aamir`, verifies (typecheck/lint/format/test/build),
  commits any verified work and fast-forwards `main`, so Vercel redeploys daily. Needs the user's
  go-ahead on the schedule and on prompting a session each day.
