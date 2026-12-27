# Development roadmap

The task breakdown, what each task depends on, and what is left. Written 2026-12-27 against
`main@ffd3a47` (task 0.5). The task numbers match `docs/LOOP_STATE.md` and the phase plan in
`docs/MASTER_SPEC.md`; the iteration log there is the evidence for each status.

---

## 1. How to read this

- **Done** means implemented, verified and committed; the evidence is the task line and the
  iteration row in `docs/LOOP_STATE.md`.
- **Owner** means a dashboard action or decision only the owner can make; it is recorded under
  `BLOCKED` in `docs/LOOP_STATE.md`.
- Dependencies point from a task to the work it needs first. The phases ran roughly in order, with
  `aamir` and `ahmed` working in parallel after the phase gate.

```text
0.x docs -> 1.x foundation -> 2.x data, auth, authorization -> phase gate 2.7
                                                     |
             +---------------------------------------+-----------------------------------+
             |                        |                                  |                    |
       3.x candidate profile   4.x CV pipeline                   6.x admin              5.x jobs
             |                        |                                  |                    |
             +------------------------+----------------------------------+--------------------+
                                             |
                                      7.x Ahmed integration (employer workspace)
                                             |
                                      8.x security, accessibility, performance, deployment
```

Every application feature also depends on the applied schema and RLS from 2.1/2.2; every UI task
depends on the shared primitives and tokens from 1.3/0.6.

## 2. Delivered phases

### Phase 0 - Discovery and architecture (all done)

| Task | Deliverable | Depends on |
|---|---|---|
| 0.1 | Design skills installed and recorded | - |
| 0.2 | Collaboration rules, branch flow, state files, requests | 0.1 |
| 0.3 | `docs/PROJECT_ARCHITECTURE.md` | 0.2, current tree |
| 0.4 | `docs/DATABASE_DESIGN.md` | 0.2 |
| 0.6 | `docs/DESIGN_SYSTEM.md`, `AGENTS.md` pointers | 0.1 |
| 0.7 | `docs/SECURITY.md` (threat model, findings, dispositions) | 0.4, 0.6 |
| 0.8 | `docs/TESTING_GUIDE.md` | 1.7, 8.5 |
| 0.9 | `docs/DEPLOYMENT_GUIDE.md` | 1.8, 8.4 |
| 0.5 | this file | all phases |

### Phase 1 - Project foundation (all done)

| Task | Deliverable | Depends on |
|---|---|---|
| 1.1 | Repository, `main` default branch, collaborator access | - |
| 1.2 | Next.js App Router scaffold, TypeScript strict, Tailwind | 1.1 |
| 1.3 | UI primitives, fonts, design tokens | 0.6, 1.2 |
| 1.4 | Shared layouts, navigation, empty route groups | 1.3 |
| 1.5 | `.env.example`, fail-fast `src/lib/env.ts` | 1.2 |
| 1.6 | `/api/health` probe without leaking variable names | 1.5 |
| 1.7 | Vitest, Playwright, GitHub Actions `verify` | 1.2 |
| 1.8 | Vercel GitHub integration, env vars, live production deployment | 1.1, 1.5 |

### Phase 2 - Authentication, database and authorization (all done)

| Task | Deliverable | Depends on |
|---|---|---|
| 2.1 | `profiles`, roles, constraints, indexes, RLS | 1.5, 1.6 |
| 2.2 | Candidate/employer profile tables and RLS | 2.1 |
| 2.3 | Supabase Auth: register, sign in/out, verification, reset | 2.1 |
| 2.4 | Role-based onboarding and server-side role checks | 2.3 |
| 2.5 | Request proxy and authorization helper (`src/lib/auth`) | 2.3, 2.4 |
| 2.6 | Authorization tests with real queries | 2.2, 2.4, 2.5 |
| 2.7 | Phase gate: full checklist, merge to `main` | 2.1-2.6 |

### Phase 3 - Candidate profile (all done)

| Task | Deliverable | Depends on |
|---|---|---|
| 3.1 | Personal details, headline, summary, preferences, visibility | 2.4 |
| 3.2 | Skills, work experience, education sections | 3.1 |
| 3.3 | Projects, certifications, completion indicator | 3.2 |
| 3.4 | Candidate dashboard wired to real data | 3.1-3.3 |
| 3.5 | `/settings` account management | 2.3, 3.1 |

### Phase 4 - CV pipeline (all done)

| Task | Deliverable | Depends on |
|---|---|---|
| 4.1 | Private `resumes` bucket, upload validation | 2.1 |
| 4.2 | PDF/DOCX text extraction | 4.1 |
| 4.3 | AI provider abstraction, schema validation, deterministic fallback | 4.2, AI key decision |
| 4.4 | Structured CV analysis and review UI | 4.3 |
| 4.5 | Apply reviewed data without overwriting approved fields | 4.4 |
| 4.6 | CV version history: list, make current, remove | 4.1, 4.2 |

### Phase 5 - Job discovery, matching and applications

| Task | Deliverable | Depends on | Status |
|---|---|---|---|
| 5.1 | Job tables, employer write path, public listing query | 2.2 | **Done in substance** - tables and public query landed in iterations 20-23/48; Ahmed's job write path merged. The checkbox needs reconciliation |
| 5.2 | Search, filters, job detail | 5.1 | Done |
| 5.3 | Deterministic `scoreMatch` per contract | 5.1, 3.1-3.3 | Done |
| 5.4 | Recommendations and match explanations | 5.3 | Done |
| 5.5 | Saved jobs | 5.2 | Done |
| 5.6 | Apply with selected CV version, consent, confirmation | 4.6, 5.1 | Done |
| 5.7 | Tracking, withdrawal, history, notifications | 5.6 | **Done in substance** - tracking/withdrawal in iteration 54; notification writer applied in `aa1c850`. The checkbox needs reconciliation |
| 5.8 | Update `API_CONTRACT.md` endpoint shapes and changelog | 5.x, 6.x | Open |

### Phase 6 - Administration (all done)

| Task | Deliverable | Depends on |
|---|---|---|
| 6.1 | Users: suspend/restore/role with audit | 2.4, 2.6 |
| 6.2 | Company verification review | 2.2, 6.1 |
| 6.3 | Job moderation and report queue | 5.1, 6.1 |
| 6.4 | Industries, categories, skills catalogue management | 2.2, 3.2 |
| 6.5 | Analytics: six months of signups, stages, jobs | 2.1, 5.1 |
| 6.6 | Audit log viewer and system health | 2.1, 4.3 |
| 6.7 | Settings: state enforced rules, no fake switches | 6.1-6.6 |

### Phase 7 - Employer integration

| Task | Deliverable | Depends on | Status |
|---|---|---|---|
| 7.1 | Review `ahmed` against ownership and contract | Phase 5/6 contracts | Done |
| 7.2 | Resolve conflicts without overwriting employer paths | 7.1 | Done |
| 7.3 | Run full E2E employer/candidate workflows | 7.2 | Done |
| 7.4 | Merge the reviewed pull request | 7.3, owner approval | **Done** - PR #1 merged 2026-12-22 at `daf6b89` |
| R-013 | Employer extras: interviews (7.1), dashboard aggregates (7.2), logo upload (2.2) | 7.3 | Interviews and aggregates merged in iteration 87 (`f22535e`); **logo upload remaining (Ahmed)** |

### Phase 8 - Production readiness

| Task | Deliverable | Depends on | Status |
|---|---|---|---|
| 8.1 | Security review, 13 findings dispositioned | 6.x, 7.x | Done |
| 8.2 | Accessibility and responsive gate | 1.4, all UI | Done |
| 8.3 | Performance report and enforced budget | all routes | Done; S-4 pgTAP port blocked on `DATABASE_URL` |
| 8.4 | Deployment, documentation, demo preparation | 8.1-8.3, 0.x docs | **Deployed and verified** at https://talentos-work.vercel.app; owner follow-ups in section 3 |
| 8.5 | Final regression and completion report | 8.1-8.4 | Done (refreshed after the combined-tree merge) |

## 3. Remaining backlog and dependencies

Ordered by what can be done next. Nothing in this table is hidden: owner items are dashboard
actions, and the engineering items are small and listed with their dependency.

| Item | Depends on | Owner | State / next action |
|---|---|---|---|
| 5.8 `API_CONTRACT.md` refresh and changelog | current implemented shapes | Aamir | Open; the file still says "not built yet" |
| State-file reconciliation for 5.1, 5.7, 7.4 | - | Aamir | Mark the stale checkboxes with the evidence above |
| Full Playwright suite on the final tree | fixture accounts | Aamir | Last full run was 81 passed at `6880b33`; combined-tree run was a 24-test subset |
| Production Google login | Vercel `NEXT_PUBLIC_APP_URL` + Supabase redirect URLs | Owner | Login redirects to localhost until the env value is production URL and the callback is allow-listed (`docs/DEPLOYMENT_GUIDE.md` 6.1) |
| `/api/health` returns ok | `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` in Vercel | Owner | Optional for the app; add both and redeploy |
| Company logo upload control (Ahmed 2.2, R-013) | `company_logos` bucket (applied) and `CompanyForm` | Ahmed | Not built |
| R-012 / S-3 rate limits | apply `supabase/proposed-migrations/20261215090000_rate_limits.sql` | Owner applies; then Aamir wires | Call sites: CV upload 5/hour, job report 10/day, application 20/day |
| Preview isolation S-7 | separate staging project or read-only preview policy | Owner | Previews currently share the production Supabase project |
| Email delivery proof S-10 | SMTP configuration in Supabase | Owner | Confirmation/reset delivery unproven |
| Admin MFA S-6 | Supabase dashboard | Owner | No enrolment screen |
| Account deletion/export S-9 | service-role path, absent from disk by design | Owner + future task | Not built |
| pgTAP port S-4 | `DATABASE_URL` / CI secret | Owner | Authorization checks remain documented and previously run by hand |
| Auto-apply consent model | owner product decision | Owner | Not built; explicit per-application consent remains the only flow |
| Facebook login | owner decision | Owner | Deliberately deferred by the owner |

## 4. Working rules and definition of done

Each task is one small iteration in `docs/LOOP_STATE.md`:

1. Read `docs/collaboration/COLLABORATION.md`, `TEAM_OWNERSHIP.md`, open requests and the state file.
2. Work on your own branch (`aamir` or `ahmed`), never on the other branch.
3. Implement the smallest complete change; add colocated tests for logic.
4. Verify with the real commands: `npm run typecheck`, `npm run lint`,
   `npm run format:check`, `npm run test`, `npm run build`; Playwright for affected flows
   (`docs/TESTING_GUIDE.md`).
5. Commit, push, update the task checkbox and iteration row with what was actually run, then stop
   or take the next task.
6. Merging to `main` and dashboard changes are the owner's actions, except where the owner has
   explicitly authorized a specific merge; production is then verified against
   `docs/DEPLOYMENT_GUIDE.md` 5.3.

Cross-boundary requests stay in `docs/collaboration/REQUESTS.md`; no secret, key or token is ever
written into a document or commit.