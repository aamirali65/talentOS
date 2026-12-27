# TalentOS

**Find the right opportunity. Discover the right talent.**

A two-sided AI recruitment platform connecting job seekers with employers. Candidates build a
professional profile, get their CV analysed, discover matched roles and track applications.
Employers publish jobs, review matched talent and manage a hiring pipeline. Administrators moderate
the catalogue, accounts and reports, and can see what the platform is doing.

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage)

---

## Status

The application is built, deployed and runs. This section is the honest state on 2026-12-25, not a roadmap.

| Item | State |
|---|---|
| Repository | `github.com/aamirali65/talentOS` (public) |
| Branches | `main` carries the combined `aamir` + `ahmed` work; `aamir` is the iteration branch, in sync with `origin/aamir` |
| Pull request | [`#1`](https://github.com/aamirali65/talentOS/pull/1) merged into `main` at `daf6b89` on 2026-12-22; the `verify` job is green on pushes and pull requests |
| Supabase project | `ejfygjaiubomcqsuatae`. Auth, storage and the schema in `supabase/migrations/` (15 applied files) are in use; one rate-limit proposal awaits the owner |
| Deployment | Live at **https://talentos-work.vercel.app** from `main` (Vercel GitHub integration); Google sign-in hands off to `accounts.google.com` with the production callback. `/api/health` still reports `database: degraded` until the optional server keys are added - see [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) |
| Local gate at the demo-board change | `tsc --noEmit` 0 · eslint 0 · `format:check` clean · **461 unit tests in 57 files** · `next build` exit 0 · **84 Playwright tests in 21 spec files** (full 83-test suite passed at `d7ec655`; the affected jobs, home and accessibility specs — 15 tests — passed on the demo-board change) |

What works end to end, as a signed-in person rather than as a claim:

- **Candidate** — sign up, confirm, onboard, upload a CV (PDF or Word), keep a version history
  (make current, remove) and accept an AI-extracted draft, edit profile sections (headline, summary, experience, education, skills, projects,
  certifications), browse and search jobs, save them, apply with explicit consent, track application
  status, read the notification inbox, manage settings.
- **Employer** — sign in to its own workspace, edit the company, create and manage jobs, browse
  discoverable candidates with a scored shortlist and reasons, save and shortlist candidates,
  review applicants, schedule and manage interviews, and see dashboard figures counted from its
  own rows.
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

The job board carries 100 seeded demo roles plus demo applications across both employer fixtures.
To recreate them (the script reads the public Supabase URL/key from `.env.local` and needs the
fixture password in `SEED_PASSWORD`):

```bash
SEED_PASSWORD=... node scripts/seed-demo-jobs.mjs          # add if missing
SEED_PASSWORD=... node scripts/seed-demo-jobs.mjs --reset  # delete and recreate the demo jobs
```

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
- [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) — Vercel and Supabase setup, the production
  verification checklist, troubleshooting and open owner actions
- [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md) — route groups, feature modules, auth
  and request flow, AI abstraction, and where employer code attaches
- [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) — task breakdown, dependencies, delivered
  phases and the remaining backlog
- [API_CONTRACT.md](API_CONTRACT.md) — interaction transport, shared types, matching, visibility
  and AI provider contract
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) — schema, the authorization matrix, migrations
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokens, type, components
- [docs/ENVIRONMENT_SETUP.md](docs/ENVIRONMENT_SETUP.md) — accounts, keys and what each one is for
- [docs/collaboration/](docs/collaboration/) — branch rules and the cross-team request log