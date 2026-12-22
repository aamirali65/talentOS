# TalentOS

**Find the right opportunity. Discover the right talent.**

A two-sided AI recruitment platform connecting job seekers with employers. Candidates build a
professional profile, get their CV analysed, discover matched roles and track applications.
Employers publish jobs, review matched talent and manage a hiring pipeline. Administrators moderate
the catalogue, accounts and reports, and can see what the platform is doing.

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage)

---

## Status

The application is built and runs. This section is the honest state on 2026-12-15, not a roadmap.

| Item | State |
|---|---|
| Repository | `github.com/aamirali65/talentOS` (public) |
| Branch under work | `aamir`, 59 commits ahead of `main`, in sync with `origin/aamir` |
| Pull request | [`#1`](https://github.com/aamirali65/talentOS/pull/1) — `aamir` into `main`, open for the owner to merge. The `verify` job (lint, typecheck, format, unit tests, build) is green on every push; the Vercel check fails only because the project has no environment variables yet |
| Supabase project | `ejfygjaiubomcqsuatae`. Auth, storage and the schema in `supabase/migrations/` (15 files) are applied and in use |
| Deployment | **Not deployed.** The Vercel project exists but has no environment variables; see [BLOCKED](docs/LOOP_STATE.md) |
| Local gate at `6880b33` | `tsc --noEmit` 0 · eslint 0 · `format:check` clean · **453 unit tests in 55 files** · `next build` exit 0 · **81 Playwright tests passed** · performance budget met on all 11 measured routes |

What works end to end, as a signed-in person rather than as a claim:

- **Candidate** — sign up, confirm, onboard, upload a CV (PDF or Word), keep a version history
  (make current, remove) and accept an AI-extracted draft, edit profile sections (headline, summary, experience, education, skills, projects,
  certifications), browse and search jobs, save them, apply with explicit consent, track application
  status, read the notification inbox, manage settings.
- **Employer** — sign in to its own workspace, edit the company, create and manage jobs, browse
  discoverable candidates with a scored shortlist and reasons, save and shortlist candidates.
- **Administrator** — accounts (suspend, restore, role), companies (verify, reject), jobs
  (moderate), reports (resolve), analytics, audit log viewer, system health, catalogue management,
  settings.
- Every read is authorised by row-level security in the database and re-checked on the server; an
  account can only ever see its own data, its own company or, as an admin, the platform.

## Run it locally

```bash
cp .env.example .env.local    # then fill the three required values
npm install
npm run dev                   # http://localhost:3000
```

Required: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Optional: `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (database checks and CLI migrations),
`AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` (CV reading; without it the deterministic parser is used).

Synthetic fixture accounts exist on the shared project and share one password, supplied out of band;
they are listed in [docs/LOOP_STATE.md](docs/LOOP_STATE.md) and are never in this repository.

## Verify it

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build
npx playwright test                       # needs the E2E_* fixture variables
npm run build && npm start                # then, in another shell:
npm run perf:report                       # exits non-zero when a budget is breached
```

## Documentation

- [docs/MASTER_SPEC.md](docs/MASTER_SPEC.md) — the product source of truth
- [docs/LOOP_STATE.md](docs/LOOP_STATE.md) — every iteration, what was verified, and what is blocked
- [docs/COMPLETION.md](docs/COMPLETION.md) — the completion report: what was built, how it was
  verified, what is deliberately not done
- [docs/SECURITY.md](docs/SECURITY.md) — threat model, controls, 13 findings and their disposition
- [docs/PERFORMANCE.md](docs/PERFORMANCE.md) — measured load cost and the enforced budget
- [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md) — what is tested at which layer, and the commands
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) — schema, the authorization matrix, migrations
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokens, type, components
- [docs/ENVIRONMENT_SETUP.md](docs/ENVIRONMENT_SETUP.md) — accounts, keys and what each one is for
- [docs/collaboration/](docs/collaboration/) — branch rules and the cross-team request log