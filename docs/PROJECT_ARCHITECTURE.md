# Project architecture

How the code is arranged and how a request moves through it. Written 2026-12-27 against
`main@ffd3a47` (task 0.3). It describes the structure that exists; measured behaviour lives in
`docs/COMPLETION.md`, `docs/TESTING_GUIDE.md` and `docs/LOOP_STATE.md`.

---

## 1. Stack and shape

| Layer | Choice |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript strict |
| Styling | Tailwind CSS 4 with the tokens and primitives in `docs/DESIGN_SYSTEM.md` |
| Data and auth | Supabase (PostgreSQL, Auth, Storage) through `@supabase/ssr` and `@supabase/supabase-js` |
| AI | Optional Google Gemini call behind `src/lib/ai/provider.ts`; every feature has a deterministic fallback |
| Hosting | Vercel from `main` (see `docs/DEPLOYMENT_GUIDE.md`) |

There is no separate backend service and no public REST API beyond the health probe and the auth
callback. Pages and server actions read and write Supabase directly, on the server, with the
signed-in user's cookie session, so row-level security (RLS) is the database boundary. The role
guards in `src/lib/auth/` are the application boundary.

## 2. Top-level layout

```text
src/
  app/          routes (route groups), layouts, route handlers, server actions at the route edge
  components/   shared UI primitives (ui/) and app chrome (shared/)
  features/     domain modules: auth, candidate, employer, admin, notifications, reports
  lib/          cross-cutting code: auth, supabase, ai, matching, jobs, nav, env
  types/        shared TypeScript contracts (UserRole, matching inputs and results)
  test/         test-only stubs (server-only stub for Vitest)
  proxy.ts      Next 16 proxy (formerly middleware): session refresh + optimistic redirect
```

A feature module holds its own server actions (`actions.ts`), read queries (`queries.ts`), pure
validation/ranking/list logic and colocated `*.test.ts` files, and its React components under
`components/`. Route files under `src/app/` stay thin: guard, load, render.

## 3. Route groups

| Group | Layout | Paths | Guard / audience |
|---|---|---|---|
| `(marketing)` | skip link + column | `/`, `/jobs`, `/jobs/[id]` | Public. The page owns its `<main>` and header; signed-in navigation comes from `PublicHeader`/session profile |
| `(auth)` | centered narrow column + skip link | `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding` | Auth screens for guests; `/onboarding` handles a signed-in account's remaining essentials through its own session check |
| `(candidate)` | `requireRoleForCurrentUser(["candidate"])` + `AppShell` | `/dashboard`, `/profile` and every section (`/profile/cv`, `experience`, `education`, `skills`, `projects`, `certifications`), `/applications`, `/saved-jobs`, `/notifications`, `/settings` | Candidate only |
| `(employer)` | `requireRoleForCurrentUser(["employer"])` + `AppShell` | `/employer/dashboard`, `/employer/company`, `/employer/jobs` (create, edit, skills, applications, applicant detail, matches), `/employer/candidates`, `/employer/candidates/[id]`, `/employer/saved-candidates`, `/employer/shortlist`, `/employer/interviews` | Employer only. This is Ahmed's feature area; Aamir's files are the shared layers it calls |
| `(admin)` | `requireRoleForCurrentUser(["admin"])` + `AppShell` | `/admin`, users, companies, jobs, categories, reports, analytics, audit, health, settings | Admin only; admin cannot be self-assigned at signup |

The candidate, employer and admin layouts call `await connection()` first, so every page in them
is request-time and cannot be prerendered without a session. Job routes under the employer group use one slug name
`[id]`; Next rejects two different slug names at the same level (for example `[jobId]` next to
`[id]/applications`).

Route handlers and special files:

- `src/app/auth/callback/route.ts` - OAuth and email-link callback (section 4.3).
- `src/app/api/health/route.ts` - public liveness/readiness probe (section 6).
- `src/app/error.tsx` - shared error boundary with a retry control.
- `src/app/layout.tsx` - fonts (Google Sans Flex + Geist Mono), metadata and the no-JS reveal fallback.

## 4. Request flow, auth and session

### 4.1 Proxy (`src/proxy.ts`)

Next 16's proxy refreshes the Supabase auth cookie on every matched request (everything except
static assets) and performs an **optimistic** redirect: a request to a protected prefix with no
user and no `sb-*auth-token` cookie goes to `/login?next=<pathname>`. The protected prefixes in
`src/proxy.ts` are `/dashboard`, `/settings`, `/admin`, `/employer`, `/onboarding` and
`/profile`. It is deliberately not the authorization boundary. If the session cookie exists but the validation call fails, it does not
log the user out; the layout guard decides.

### 4.2 Server-side authorization

- `src/lib/auth/authorization.ts` - pure `decideAuthorization(profileRead, allowedRoles)` returning
  `{ allowed: true, userId, role }` or `{ allowed: false, reason }` with reason
  `unauthenticated | forbidden | suspended | unavailable`.
- `src/lib/auth/roles.ts` - `requireRoleForCurrentUser(allowedRoles)` (cookie session, used by
  layouts, pages and actions) and `requireRole(accessToken, allowedRoles)` (bearer token). Both read
  the role from the `profiles` table on the server; no client-supplied role is trusted.
- Each app layout maps the refusal: `unauthenticated` -> `/login`, `suspended` -> `/onboarding`,
  `forbidden` -> `/`, `unavailable` -> throw (rendered by the error boundary, not disguised as a
  logout).
- `src/lib/auth/session-profile.ts` - one read path for shell/header display (role, name, email,
  and an employer's company name); returns null for guests and failed reads on public pages.
- `src/lib/auth/role-home.ts` and `src/lib/auth/onboarding-state.ts` - where each role lands after
  sign-in and when onboarding still has missing essentials.
- `src/lib/auth/roles.test.ts`, `authorization.test.ts`, `role-home.test.ts` pin the decisions.

### 4.3 Auth flows and callback

All auth server actions live in `src/features/auth/actions.ts` (with form components in
`src/features/auth/components/` and pure validation in `validation.ts`):

- **Email/password:** `signUpAction` creates the account with role and full name in metadata and
  `emailRedirectTo = ${NEXT_PUBLIC_APP_URL}/auth/callback?next=/onboarding`. If Supabase returns no
  session (confirmation required), the user goes to `/verify-email`; otherwise to `/onboarding`.
  `signInAction` honours a safe explicit `next`, otherwise `landingPathFor` chooses the role home.
- **Google:** `signInWithGoogleAction` probes Supabase first, then redirects to the provider URL
  with `redirectTo = ${NEXT_PUBLIC_APP_URL}/auth/callback` (login) or with
  `next=/onboarding&role=<role>` (signup, so a Google employer is not left as a candidate). If the
  provider is unavailable it returns to the screen with `notice=google`.
- **Password reset:** `requestPasswordResetAction` sends a link to
  `${NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`; `updatePasswordAction` saves the new
  password.
- **Sign out:** `signOutAction`.

`src/app/auth/callback/route.ts` accepts `code` (PKCE; exchanged with
`exchangeCodeForSession`) or `token_hash` + `type` (email OTP; verified with `verifyOtp`). On
success it applies an OAuth signup role through `applyOAuthRole` (only to a profile created within
the last two minutes), then redirects to the safe explicit `next` or, with none, to
`landingPathFor`. Expired or used links land on `/login?error=link`.

### 4.4 Supabase access

`src/lib/supabase/server.ts` is `server-only`:

- `createServerSupabase()` - cookie-bound `@supabase/ssr` client for Server Components, Server
  Actions and route handlers, using shared cookie options (`cookie-options.ts`).
- `createServerClient(accessToken?)` - stateless bearer client for token-based checks.
- `getCurrentUser()` - verified current user or null.

There is no browser Supabase client holding a session; auth cookies are httpOnly.

## 5. Feature modules

| Module | Responsibility |
|---|---|
| `features/auth` | Sign-in/up/Google, onboarding, password reset, validation, landing resolution, auth form state |
| `features/candidate/profile` | Headline, summary, visibility, location, completion score and completion list |
| `features/candidate/cv` | Upload/extract (PDF, Word), version history, deterministic parser, AI draft, redaction, limits, queries and actions |
| `features/candidate/experience`, `education`, `skills`, `projects`, `certifications` | Section validation, CRUD actions, entry/form components |
| `features/candidate/applications` | Apply with a selected CV and explicit consent, tracking, withdrawal, status history, validation |
| `features/candidate/saved-jobs`, `recommendations` | Saved jobs, ranked open jobs for the candidate on the deterministic matcher |
| `features/candidate/settings` | Account details and password change |
| `features/employer/company` | Company profile, verification state and actions (Ahmed's) |
| `features/employer/jobs` | Job CRUD, validation, status control, skill attachment, list helpers (Ahmed's) |
| `features/employer/applications` | Applicant lists, shortlist, status transition controls and validation (Ahmed's) |
| `features/employer/discovery`, `matching`, `interviews`, `dashboard` | Candidate discovery/saved, ranked talent matches, interview scheduling/management, dashboard aggregate statistics (Ahmed's) |
| `features/admin` | User suspension/roles, company verification, job moderation, catalogue, reports, analytics, audit, platform health/configuration, reference actions and components |
| `features/notifications` | Inbox queries, mark-read actions, row/mark-all components; rows are written by database triggers |
| `features/reports` | Candidate job-report form and validation |

Shared UI lives in `src/components/ui/` (button, input, label, select, textarea) and
`src/components/shared/` (app shell/navigation, public header, skip link, form messages, submit
button, AOS init). Cross-cutting helpers live in `src/lib/`: `env.ts` (required/optional variable
validation), `jobs/discovery.ts` (search/filter parsing), `matching/score.ts` (deterministic
matcher and shared types), `nav/` (active path, breadcrumbs), `urls.ts`, `forms.ts`, `dates.ts`.

### Where Ahmed's employer code attaches

Ahmed's paths are `src/app/(employer)/**` and `src/features/employer/**`. They use Aamir's shared
layers rather than private copies:

- the `(employer)` layout uses `requireRoleForCurrentUser(["employer"])`, `getSessionProfile()`,
  `AppShell`, and the `"/employer"` proxy prefix;
- job matching calls `scoreMatchSync` and the shared `src/types/matching.ts` contract;
- it reads candidate data through the employer-visible database views (`candidate_directory`,
  `candidate_skills_directory`, `candidate_contact`, `employer_resume_path`), created by approved
  migrations;
- shared UI primitives and tokens come from `src/components/ui/` and `docs/DESIGN_SYSTEM.md`.

Cross-boundary needs go through `docs/collaboration/REQUESTS.md` (for example R-007/R-008/R-009/
R-010 for the logo bucket, resume path, status audit and skills view; R-013 for the remaining
logo-upload control).

## 6. AI service abstraction

`src/lib/ai/provider.ts` is the only provider surface:

- `isAiConfigured()` is true only when `AI_PROVIDER=google` and `AI_API_KEY` is set.
- `generateJson(prompt, schema)` makes one `generateContent` request to the Gemini API with a JSON
  response schema, a 20 s timeout and no retries. Any failure, timeout or malformed answer returns
  `null`; the caller never has to catch.
- `aiModelName()` defaults to `gemini-flash-lite-latest` and uses `AI_MODEL` when set.
- The key is read from the environment and never logged; CV text is not logged.

Callers degrade to deterministic code:

- `features/candidate/cv/parse.ts` parses the extracted text into a draft without AI;
  `features/candidate/cv/ai.ts` and `ai-draft.ts` try the AI draft over that result and fall back
  to the deterministic draft when the provider is unavailable or not configured.
- Contact fields are redacted (`cv/redact.ts`, finding S-8) before CV text is sent to the provider.
- `src/lib/matching/score.ts` is fully deterministic (`ALGORITHM_VERSION = "det-v1"`): weighted
  criteria (required/preferred skills, experience, education, location, work arrangement),
  renormalised when a criterion does not apply, no protected attributes, and explanations on each
  criterion. It drives candidate recommendations and employer talent matches; it has no AI
  dependency.

## 7. Data boundary and database-owned rules

The schema is applied through 15 migrations in `supabase/migrations/` (see
`docs/DATABASE_DESIGN.md` and `docs/AUTHORIZATION_TESTS.md`). The patterns the application relies
on:

- RLS is enabled on public tables; each user reads only their own rows, employers only their
  company's jobs and applications, admins platform-wide.
- Candidate discoverability is exposed through controlled views (`candidate_directory`,
  `candidate_skills_directory`) and definer functions with explicit grants (`candidate_contact`,
  `employer_resume_path`) instead of widening base-table policies.
- Database triggers write the audit trail, guard status transitions/verification/moderation/
  suspension, maintain profile completion and create notification rows; a few rules are enforced
  by constraints and partial unique indexes (for example one primary CV per candidate).
- Storage buckets `resumes` (private, storage RLS) and `company_logos` (public, size/MIME limited)
  were created by migrations.

Application code still repeats ownership filters where it makes intent readable, but it never
bypasses RLS: the service-role key is not used by page or action queries and is not on the
development machine.

## 8. Testing and verification map

- Pure logic is colocated as `*.test.ts` and run by Vitest (`npm run test`): auth decisions,
  validations, matching, list parsers, CV parsing/redaction/AI fallback, admin calculations, etc.
- Playwright specs in `e2e/` drive the real app against the shared Supabase project for public,
  candidate, employer, admin, accessibility, session cookie, CV, jobs, notifications and reports
  flows (`docs/TESTING_GUIDE.md`).
- `scripts/performance-report.mjs` enforces per-route budgets (`docs/PERFORMANCE.md`).
- CI runs lint, typecheck, format check, unit tests and build on every push and pull request; the
  production verification checklist is in `docs/DEPLOYMENT_GUIDE.md`.