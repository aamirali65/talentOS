# Deployment guide

How TalentOS is deployed, which pieces are verified, and what still needs the owner's action.
Written 2026-12-25 against `main@3cab1d4`. It names environment variables and their source
dashboards; it never contains a key, password or token.

---

## 1. What is deployed

The Vercel GitHub integration builds every push to the release branch. CI runs separately and
does not deploy.

| Item | State |
|---|---|
| Repository | `github.com/aamirali65/talentOS` (public) |
| Production URL | **https://talentos-work.vercel.app** (also the repository homepage) |
| Vercel project | `talentos` in team `aamirali65s-projects`, linked to the GitHub repo |
| Release branch | `main` |
| Framework preset | Next.js 16 App Router; build command `npm run build`; no `vercel.json` |
| Last verified deployment | `main@3cab1d4`: GitHub Actions `verify` success, Vercel status success. Pages return 200; `/api/health` returns 503 `database: degraded` |
| First verified deployment | PR #1 merged to `main` at `daf6b89` (2026-12-22); deployment completed and production checks passed |
| Supabase project | `ejfygjaiubomcqsuatae`; 15 migration files in `supabase/migrations/` applied; one rate-limit proposal not applied |
| Google OAuth | Provider enabled, but production login is **not working** until `NEXT_PUBLIC_APP_URL` is corrected and the Supabase redirect URLs are updated (section 6.1) |

There is no `vercel deploy` step from this workspace. The Vercel CLI is logged out here and no
`VERCEL_TOKEN` is present; configuration changes happen in the Vercel dashboard.

## 2. Vercel setup

### 2.1 One-time import

1. Vercel -> **Add New -> Project** -> import `aamirali65/talentOS`.
2. Project name `talentos`; root directory is the repository root; framework preset **Next.js**
   (default install `npm install`, build `npm run build`).
3. Use Node **22.x**, matching `.github/workflows/ci.yml`.
4. Add the environment variables in 2.2 for Production (and Preview if previews should build).
5. Deploy. A push to `main` then produces a production deployment automatically; other branches
   produce previews that share the production Supabase project (finding S-7 in `docs/SECURITY.md`).

### 2.2 Environment variables

Required variables are validated at module load by `src/lib/env.ts`; a missing one fails the build
or request with `Missing required environment variable: <name>`.

| Variable | Required | Scope | Production value / source | Notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | yes | build + server | `https://talentos-work.vercel.app` | Also displayed on `/admin/health`; build-time value, so changing it needs a redeploy |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | build + server | `https://ejfygjaiubomcqsuatae.supabase.co` | Also builds the CSP `connect-src` allow-list in `next.config.ts` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | build + server | Supabase -> Project Settings -> API keys -> publishable key | Public by design; access is limited by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | no | server only | Supabase -> Project Settings -> API keys (secret) | Bypasses RLS. Needed by the `/api/health` database probe; never name it `NEXT_PUBLIC_*` and never commit it |
| `DATABASE_URL` | no | server only | Supabase -> Project Settings -> Database -> connection string | Its presence gates `/api/health`; not required for page traffic |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` | no | server only | `AI_PROVIDER=google` plus a Google AI Studio key; `AI_MODEL` defaults to `gemini-flash-lite-latest` | With no provider or key the app uses the deterministic matcher and CV parser |

Current state: the three required variables are present in Vercel (the build passes), but
`NEXT_PUBLIC_APP_URL` is still `http://localhost:3000`, and the two optional server keys are not
configured. Both effects are covered in section 6.

### 2.3 Changing a variable

Vercel -> project -> **Settings -> Environment Variables** -> edit -> **Save**, then
**Deployments -> latest deployment -> Redeploy** (or push a new commit to `main`). Environment
changes do not apply to already-built deployments, and `NEXT_PUBLIC_*` values are build-time.

Preview deployments: the same variable names are needed. `NEXT_PUBLIC_APP_URL` for a preview
should be that preview's own URL, and the matching callback URL must be allowed in Supabase.
Previews are not configured or verified here, and they share the production database (S-7).

## 3. Supabase setup

### 3.1 Project, schema and storage

The shared project is `ejfygjaiubomcqsuatae` (URL `https://ejfygjaiubomcqsuatae.supabase.co`).

- **Migrations:** 15 files live in `supabase/migrations/` and were applied to the live project
  through the Supabase MCP `apply_migration` tool (starting at iteration 20, later features in
  follow-up iterations). Applied migrations are immutable: fix forward with a new migration.
- Agents and contributors do not write to `supabase/migrations/`; a proposed migration goes under
  `supabase/proposed-migrations/` and needs approval. One proposal is open and **not applied**:
  `supabase/proposed-migrations/20261215090000_rate_limits.sql` (R-012 / S-3).
- **Storage buckets** are created by migrations:
  - `resumes` - private candidate CVs, created by `20261130184832_resume_storage.sql` with storage
    RLS policies.
  - `company_logos` - public, 2 MiB limit, `image/png`, `image/jpeg`, `image/webp`, created by
    `20261210120000_company_logo_storage.sql`. The employer upload control itself is still
    unbuilt (Ahmed's 2.2).
- `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` are not stored on this development machine; see
  `docs/ENVIRONMENT_SETUP.md` for local variable names.

### 3.2 Authentication configuration

The app builds every callback from `NEXT_PUBLIC_APP_URL` and uses the single route
`/auth/callback`. The route exchanges a PKCE `code` (OAuth and some email links) or verifies a
`token_hash` + `type` (other email links), then redirects by role or to an explicit safe `next`.

In Supabase -> **Authentication -> URL Configuration**:

| Setting | Value |
|---|---|
| Site URL | `https://talentos-work.vercel.app` |
| Redirect URL | `https://talentos-work.vercel.app/auth/callback` |
| Redirect URL (local dev) | `http://localhost:3000/auth/callback` |

Confirm the redirect allow-list actually contains the production callback. If a `redirectTo` is not
allowed, Supabase falls back to the Site URL, which can send users to the wrong host.

- **Email/password:** enabled. Signup sends `emailRedirectTo` to
  `${NEXT_PUBLIC_APP_URL}/auth/callback?next=%2Fonboarding`; password reset goes to
  `/auth/callback?next=%2Freset-password`. Confirmation and reset **delivery** is not proven
  (S-10): SMTP is not configured and no delivered email has been verified. The app handles an
  unconfirmed account with `/verify-email`.
- **Google:** the Google Cloud OAuth client is configured and the provider is enabled in
  Supabase. The authorized redirect URI in Google Cloud is the Supabase callback:
  `https://ejfygjaiubomcqsuatae.supabase.co/auth/v1/callback`. `/signup` and `/login` post to the
  Google sign-in action; the action probes Supabase first and returns `notice=google` if the
  provider is unavailable. A real Google login has not been completed end to end yet.
- **Facebook:** deliberately deferred by the owner.

### 3.3 Optional server keys and `/api/health`

`/api/health` is the public liveness/readiness probe. It returns:

- `200 {"status":"ok","checks":{"app":{"status":"ok"},"database":{"status":"ok"}}}` when both
  `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` are non-empty and a REST request to the Supabase
  project with the service-role key succeeds;
- `503 {"status":"degraded","checks":{"app":{"status":"ok"},"database":{"status":"degraded"}}}`
  otherwise. Missing variable names are written to the server log only, never to the response
  (finding S-11).

The two keys are not needed for normal page rendering, sign-in or database reads through RLS.

## 4. Local production check

```bash
cp .env.example .env.local        # fill NEXT_PUBLIC_APP_URL=http://localhost:3000 and the Supabase values
npm ci
npm run build
npm start                         # http://localhost:3000
curl http://localhost:3000/api/health
```

Stop `npm run dev` before `npm run build`; running both at once has broken builds on this machine.
The local check proves the build starts and the pages render; it does not prove Vercel
configuration.

## 5. CI, release and verification

### 5.1 CI

`.github/workflows/ci.yml` runs on every push and pull request:

1. Node 22, `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm run format:check`
5. `npm run test` (Vitest)
6. `npm run build` with placeholder `NEXT_PUBLIC_APP_URL=http://localhost:3000`,
   `NEXT_PUBLIC_SUPABASE_URL=https://ejfygjaiubomcqsuatae.supabase.co` and a placeholder key

CI needs no repository secrets. It does not run Playwright, performance checks or deploy.

### 5.2 Release flow

1. Work on `aamir` or `ahmed`; open a pull request into `main`.
2. Wait for `verify` to pass on the pull request and on the branch push.
3. Merge the pull request into `main` (owner action, or the documented owner authorization).
4. Vercel builds the new `main` commit and reports the deployment on the GitHub commit status.
5. Verify the deployment is live (below).

### 5.3 Production verification checklist

| Check | How | Expected |
|---|---|---|
| CI on release commit | `gh run list --branch main` | `verify` success |
| Vercel deployment | GitHub commit statuses API: context `Vercel` | `success`, "Deployment has completed" |
| Public routes | `curl -I https://talentos-work.vercel.app/` and `/login`, `/signup`, `/jobs` | HTTP 200 |
| Role guard | `/employer/dashboard` unauthenticated | 307 to `/login?next=%2Femployer%2Fdashboard` |
| Real data | open `/jobs` | seeded live rows render (for example "Alpha Published Role") |
| Auth | sign in with a documented fixture account using its out-of-band password | lands on `/dashboard` |
| Security headers | response headers on `/login` | CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` |
| Application URL | `/admin/health` as an admin | shows `https://talentos-work.vercel.app`, not localhost |
| Health probe | `curl -i https://talentos-work.vercel.app/api/health` | 200 when the optional keys are configured; 503 degraded otherwise |

### 5.4 Verification record

- **2026-12-22: PR #1 merged**, `main@daf6b89`: GitHub Actions `verify` success, Vercel status
  success ("Deployment has completed"). `/`, `/jobs`, `/login`, `/signup` returned 200;
  `/employer/dashboard` redirected to login; `/jobs` showed live rows; security headers were
  present; a real fixture sign-in landed on `/dashboard`. `/api/health` answered
  `{"status":"degraded","checks":{"app":{"status":"ok"},"database":{"status":"degraded"}}}`.
- **2026-12-25 recheck**, `main@3cab1d4`: CI run success, Vercel status success; `/`, `/jobs`,
  `/login`, `/signup` returned 200; `/api/health` still 503 degraded. `/admin/health` on the live
  site showed Application URL `http://localhost:3000`.

## 6. Troubleshooting

### 6.1 Google login redirects to `http://localhost:3000/auth/callback?code=...`

Diagnosed 2026-12-22 on production. Cause: Vercel has `NEXT_PUBLIC_APP_URL=http://localhost:3000`;
the Google action sends `redirectTo = ${NEXT_PUBLIC_APP_URL}/auth/callback`, so Google returns the
code to localhost. The same wrong value breaks confirmation and reset email links.

Fix (owner, in dashboards):

1. Vercel -> Settings -> Environment Variables -> `NEXT_PUBLIC_APP_URL` =
   `https://talentos-work.vercel.app` for Production and Preview -> Save.
2. Vercel -> Deployments -> latest -> Redeploy. (The value is build-time and not applied to an
   existing deployment.)
3. Supabase -> Authentication -> URL Configuration -> Site URL =
   `https://talentos-work.vercel.app`; Redirect URLs add
   `https://talentos-work.vercel.app/auth/callback` (keep `http://localhost:3000/auth/callback`
   for local development) -> Save.
4. Confirm `/admin/health` shows the production Application URL, then complete a real Google
   login on production.

### 6.2 `/api/health` returns 503 `database: degraded`

Add both `SUPABASE_SERVICE_ROLE_KEY` (the real service-role secret) and `DATABASE_URL` in Vercel's
environment variables, then redeploy. If both are already set, read the Vercel server log for the
route: it names the missing variable or reports the HTTP status returned by the Supabase REST
probe. Do not put either value in a `NEXT_PUBLIC_*` variable.

### 6.3 Vercel build fails on a required environment variable

The message names the variable. Add it to Vercel for Production and Preview (section 2.2) and
redeploy. Do not weaken validation in `src/lib/env.ts` to get a build through.

### 6.4 Confirmation or reset links point to the wrong host, or `?error=link`

`NEXT_PUBLIC_APP_URL` must be the deployed origin and the matching `/auth/callback` URL must be in
the Supabase redirect allow-list. `error=link` means the code or token was expired or already
used; request a new email. If the Google action redirects back with `notice=google`, Supabase
reported the provider unavailable (or the probe failed).

### 6.5 Preview deployment touches real data

Previews use the production Supabase project (S-7). Treat preview links as production access; use
a separate staging project or restrict previews to read-only flows before sharing them widely.

## 7. Rollback

- **Deployment rollback:** Vercel -> Deployments lists earlier production deployments; promote a
  previous working deployment (or redeploy its commit) from the dashboard. This was not exercised
  in this environment.
- **Code rollback:** revert the bad commit on `main` with a new commit rather than rewriting shared
  history, then let Vercel deploy it. Never force-push `main`.
- After either, rerun the checklist in 5.3. Environment variables are evaluated per deployment, so
  confirm the target deployment's build had the intended values.

## 8. Known limitations and owner actions

| Item | State |
|---|---|
| Google OAuth end to end | Broken on production until 6.1 is done; then one real Google login and consent with a test account |
| `/api/health` | 503 `database: degraded` until the optional service-role key and database URL are added to Vercel |
| Preview isolation (S-7) | Previews share the production Supabase project; no staging project |
| Email delivery (S-10) | SMTP not configured; confirmation/reset delivery unproven |
| Rate limits (S-3) | Proposal not applied; R-012 awaits the owner |
| pgTAP port (S-4) | Needs `DATABASE_URL` or a CI secret |
| Admin MFA (S-6), account deletion/export (S-9) | Owner/dashboard or service-role work, not built |
| Employer logo upload control (Ahmed 2.2) | Bucket exists; control not built |
| AI provider in production | Not verified in this run; without an AI provider the deterministic path is used |
| Upload malware scanning | Not present (accepted risk in `docs/SECURITY.md` 5.2) |
| Vercel/Supabase dashboard changes from this workspace | Not possible without the owner's login or token |

Related: `docs/ENVIRONMENT_SETUP.md` (variable names), `docs/SECURITY.md` (findings and
dispositions), `docs/LOOP_STATE.md` (BLOCKED rows and iteration log).