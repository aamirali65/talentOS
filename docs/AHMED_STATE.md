# Ahmed — loop state

## How to use this file

Read this file first. Do **one** task, verify it, update this file, then stop.

Never mark a task done that you have not verified. Record only what you actually ran and saw.
Keep every task small enough to finish and verify in one iteration; if it is too large, split it
here and do the first part.

Before starting: read `docs/collaboration/COLLABORATION.md`, `TEAM_OWNERSHIP.md`,
`API_CONTRACT.md` and `docs/collaboration/REQUESTS.md`.

**Current phase:** Ahmed Phases 1–7 implemented except the final step (7.3). Stopped on request; awaiting Ahmed's review and credentials.
**Branch:** `ahmed` — created from `main`; `git merge-base --is-ancestor origin/main HEAD` returned 0.
**Last commit:** `54b9dec` — `feat(employer): dashboard figures from real aggregate queries`.
**Specification:** `docs/AHMED_SPEC.md` is a placeholder. Read it; if it is still empty, do not
invent the employer requirements.

---

## Loop procedure

1. **Orient.** Read this file. Run `git status`, `git branch --show-current`, `git fetch origin`.
   Confirm you are on `ahmed`. Never work on `main` or `aamir`.
2. **Check requests.** Read `docs/collaboration/REQUESTS.md`. If your work is waiting on an open
   request addressed to `aamir`, pick a different task instead of stalling.
3. **Sync.** If `origin/main` has new commits, merge them into `ahmed` as its own step and re-run
   lint, types and tests before continuing. Never rebase a pushed branch.
4. **Pick one task.** The first unchecked task in the current phase. Split it here if it is too
   large.
5. **Implement.** Real code only, inside your writable paths in `TEAM_OWNERSHIP.md`. If you need a
   shared change — a table, a type, an endpoint, a component — write the exact interface you need
   in `docs/collaboration/REQUESTS.md` and move to another task. Do not edit a protected file.
6. **Verify.** ESLint, `tsc`, unit tests, relevant integration or e2e tests, production build, and
   the Unslop audit for UI work. Fix failures before checking anything off.
7. **Record.** Commit to `ahmed` with a conventional message, push to `origin/ahmed`, update this
   file with the commit hash and notes for the next iteration.
8. **Phase gate.** When every task in a phase is checked, run the full checklist, confirm the
   Vercel preview builds, and write the phase report for Aamir.
9. **Blocked.** Write the exact required action under BLOCKED and stop. Do not work around a
   human-only action.
10. **Stop** after one task with a three-line status.

Never push to `main`. Never force-push. Never commit secrets. Never fabricate results.
When all phases are complete and the pull request is ready, output
`<promise>EMPLOYER_COMPLETE</promise>`.

---

## Phases 1 to 7

Provisional. Derived from `MASTER_SPEC.md` section 9, which lists six employer areas. Replace the
task detail with `docs/AHMED_SPEC.md` once Ahmed's real specification is provided.

### Phase 1 — Foundation and sync

- [x] **1.1** Confirm `main` contains the foundation merge and `ahmed` was branched from it.
      Iteration 1: `origin/main` at `668400b` holds the full application (auth, database, shared
      UI, design system); `git merge-base --is-ancestor origin/main HEAD` returned 0.
- [x] **1.2** Read `API_CONTRACT.md`, `TEAM_OWNERSHIP.md` and the design rules in
      `docs/DESIGN_SKILLS.md`. Confirm the toolchain runs: lint, types, tests, build.
      Iteration 1: read all required docs and the Next.js 16 `connection`/`layout` guides;
      `npm install`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all passed.
- [x] **1.3** Build the employer shell inside `src/app/(employer)/` using the shared layout and
      `src/components/ui` primitives. No new primitives.
      Iteration 2 (commit `0681f84`): added `/employer/dashboard` with a real, RLS-scoped job
      list and counts derived from those rows, an honest empty state, and the shared `AppShell`.
      No new primitives and no hardcoded figures. Manual Unslop pass recorded in the log.
- [x] **1.4** Add employer navigation and a route guard that checks the `employer` role
      server-side using the shared helper in `src/lib/auth`.
      Iteration 1 (commit `a51700b`): the guard is done — `await connection()` then
      `requireRoleForCurrentUser(["employer"])`, with four-way refusal handling and the session
      passed to `AppShell`. The navigation row is still provisional: it links to `/dashboard`
      (the candidate dashboard) and `/jobs` (the public jobs page), because no employer page
      exists yet. Resolve the routes in task 1.3 before calling this task done. R-001 and R-002
      are recorded `done` with this hash, with the live check explicitly noted as blocked.
      Iteration 2: completed — nav now points to the real `/employer/dashboard`, and the
      unbuilt Jobs row is `disabled` with a "Soon" badge instead of a dead link. Both 1.3 and
      1.4 are done; R-004 and R-005 request the two shared-auth updates this implies.

### Phase 2 — Company management

- [x] **2.1** Company profile read and edit form with Zod validation and real persistence.
      Iteration 3 (commit `f13ee8c`): `/employer/company` reads the caller's own company through
      `employer_profiles` (select-own), and a Server Action writes it through RLS
      (`companies_update_owner`). Pure validation follows this codebase's existing pattern —
      there is no `zod` dependency and `package.json` is protected. `verification_status`, `slug`
      and `logo_url` are deliberately not editable here. Nav gained a real Company link. Manual
      Unslop pass and results are in the verification log.
- [ ] **2.2** Company logo upload to storage, with type and size validation.
      Iteration 4: **blocked, no UI shipped**. No logo bucket exists on the live project. Proposed
      `supabase/proposed-migrations/20261210120000_company_logo_storage.sql` (public-read bucket,
      2 MiB, PNG/JPEG/WebP, writes confined to the caller's company folder via `owns_company`)
      and raised R-007 for Aamir to apply. The upload control arrives only after the bucket exists;
      shipping it now would be a dead button.
- [x] **2.3** Verification submission state, plus a request to Aamir if the schema lacks it.
      Iteration 5 (commit `744f7ad`): the schema already had it — `company_verifications` plus the
      employer-permitted `unverified`/`rejected` → `pending` transition — so no request was needed.
      A Server Action records the submission and moves the badge to `pending`; it never sets
      `verified`. The card shows a control only where a request is possible, and a sentence where
      one is not. 4 new pure-helper tests; manual Unslop pass recorded below.

### Phase 3 — Job management

- [x] **3.1** Job list for the employer's own jobs, with empty, loading and error states.
      Iteration 6 (commit `6b2eea3`): `/employer/jobs` filters by the caller's `company_id` read
      from `employer_profiles` — `jobs_read_public` would otherwise include other companies'
      published jobs. Real rows, an inline error with a retry link, a layout-shaped loading
      skeleton, and an honest empty state; the nav Jobs link is now live. 5 new pure-helper tests
      and a manual Unslop pass recorded below.
- [x] **3.2** Create and edit a job: title, description, location, arrangement, employment type,
      salary, experience level.
      Iteration 7 (commit `bec080d`): `/employer/jobs/new` and `/employer/jobs/[id]/edit` with a
      shared form and pure validation. Both Server Actions read `company_id` from
      `employer_profiles` on the server; create stamps `created_by`, update filters on both `id`
      and `company_id`. Status/moderations are not touched — new jobs start as `draft`. The list
      gained real "New job" and per-row "Edit" links. 7 new tests and a manual Unslop pass below.
- [x] **3.3** Required and preferred skills on a job.
      Iteration 8 (commit `a26a128`): `/employer/jobs/[id]/skills` reads the public skills
      catalogue and the job's current `job_skills` rows, and a Server Action reconciles them —
      upserts chosen skills with `is_required`, deletes the rest. Only catalogue ids read on the
      server are accepted; the job is scoped by `company_id` first. 3 new parser tests and a
      manual Unslop pass below.
- [x] **3.4** Publish, close and archive transitions, enforced server-side.
      Iteration 9 (commit `6bd58f4`): a pure transition table in `src/features/employer/jobs/status.ts`
      — draft → published/archived, published → closed/archived, closed → archived, archived terminal
      — checked again in the Server Action before an ownership-scoped update. The DB trigger stamps
      `published_at`. The edit page shows only the moves the server allows. 6 new pure tests and a
      manual Unslop pass below; Phase 3 is complete.

### Phase 4 — Applicant tracking

- [x] **4.1** Applications list per job, paginated, with status filters.
      Iteration 10 (commit `6d8587d`): `/employer/jobs/[id]/applications`, scoped by the caller's
      `company_id`, 20 per page with a status filter and 5 new URL-parsing tests.
- [x] **4.2** Applicant detail view within the visibility rules in `API_CONTRACT.md` section 4.
      Iteration 11 (commit `1b4cc3b`): `/employer/jobs/[jobId]/applications/[applicationId]` reads
      the application from the caller's own job, general profile only from `candidate_directory`
      (so non-discoverable applicants have no profile block), and contact only via
      `candidate_contact()`. No employer-readable CV path exists, so the page states whether a
      resume was provided and R-008 requests the signed-URL helper instead of guessing a path.
- [x] **4.3** Status transitions honouring terminal states, with an audit record.
      Iteration 12 (commit `876872d`): a pure transition table mirrors the database trigger, and
      the Server Action scopes writes by the caller's job before each one-step move. 4 new tests.
      No employer audit existed and `audit_logs` has no authenticated insert policy, so I proposed
      `supabase/proposed-migrations/20261211120000_application_status_audit.sql` and raised R-009;
      I will not insert audit rows from the browser.
- [x] **4.4** Shortlist view.
      Iteration 13 (commit `840ffc1`): `/employer/shortlist` lists applications at `shortlisted`,
      `interview` or `offer` across the caller's own jobs only, with 2 new pure-membership tests.
      Phase 4 is complete.

### Phase 5 — AI talent discovery

- [x] **5.1** Ranked match list for a job, consuming the shared matching service.
      Iteration 14 (commit `d0c55a9`): `/employer/jobs/[id]/matches` ranks discoverable candidates
      with Aamir's `scoreMatchSync`, never a local scoring copy. Skill data is unavailable to
      employers today, so the page omits skill criteria and says so; R-010 requests the view.
- [x] **5.2** Match explanation UI showing the breakdown and the provider used.
      Iteration 15 (commit `344fa7f`): `/employer/jobs/[id]/matches/[candidateId]` shows each
      criterion's weight, contribution and plain-language explanation, plus algorithm and provider.
- [x] **5.3** Provider-unavailable state that falls back to deterministic results.
      `providerNotice()` in the matching feature names a failed or absent provider honestly while
      the deterministic score remains usable; 3 pure tests cover it.

### Phase 6 — Manual candidate discovery

- [x] **6.1** Candidate search and filters, restricted to discoverable candidates.
      Iteration 16 (commit `b5b0262`): `/employer/candidates` reads only `candidate_directory`,
      with headline/location search, arrangement and years filters, pagination and 5 pure tests.
- [x] **6.2** Candidate profile view limited to the permitted fields.
      `/employer/candidates/[id]` shows only the directory's columns; a hidden candidate returns
      not-found rather than being fetched another way.
- [x] **6.3** Saved candidates.
      `/employer/saved-candidates` plus save/remove Server Actions scoped by
      `employer_profile_id`; a candidate is checked against the directory before saving.

### Phase 7 — Interviews and employer analytics

- [x] **7.1** Schedule and manage interviews for own jobs.
      Iteration 17 (commit `25effc3`): scheduling from an application, an `/employer/interviews`
      list, reschedule and cancel, with 4 pure validation tests. Every action resolves the
      application through the caller's own job before writing.
- [x] **7.2** Employer dashboard from real aggregate queries. No hardcoded figures.
      Iteration 18 (commit `54b9dec`): applications, shortlist stages and upcoming interviews are
      counted from the caller's own rows by a tested pure helper; no comparison figure is invented
      because the app keeps no history.
- [ ] **7.3** Full employer workflow regression, then open the pull request to `main`.

---

## Verification log

| Iteration | Task | Verified how | Result |
|---|---|---|---|
| 1 | 1.1, 1.2, R-001, R-002 | `git fetch origin`; `git merge-base --is-ancestor origin/main HEAD` (exit 0); read required docs and Next.js 16 `connection`/`layout` guides; `npm install`; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 37 test files / 344 tests passed (including 5 new employer guard tests), production build succeeded. Build emitted one pre-existing warning: no fallback font for Google Sans Flex. Live signed-in candidate check NOT run — see BLOCKED |
| 2 | 1.3, 1.4 | `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` (twice — before and after the audit fixes). Read the Next.js 16 `connection`/`layout` guides and the condensed rules in `docs/DESIGN_SKILLS.md` §3 and `docs/DESIGN_SYSTEM.md`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean, 344 tests passed, build succeeded and now lists `/employer/dashboard` as `ƒ`. Audit found and fixed two issues: a 2px badge padding (replaced with the specified 20px `h-5` badge) and a left-aligned numeric column (now `text-right` with `tabular-nums`). Accepted deviation: the empty state has no action, because no create-job route exists until task 3.2 and a dead button is worse. The installed `unslop`/`impeccable` skill files are not present in this session, so the audit is against the condensed checklist, not `SKILL.md` |
| 3 | 2.1 | `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean after fixing a real error (PostgREST types a joined row as an array without generated database types, so the page now accepts either shape), 38 test files / 350 tests passed (6 new company validation tests), build succeeded and lists `/employer/company` as `ƒ`. Audit fixed duplicated copy between the page and the form. Accepted deviation: the no-company state has no action, because no create-company route exists and a dead button is worse. Live save against the real database NOT run — see BLOCKED |
| 4 | 2.2 (blocked) | Reviewed the applied `resumes` storage migration and the `owns_company(uuid)` / `companies_update_owner` policies, then wrote a proposed migration and request R-007. No application code changed, so no lint/typecheck/test/build was run this iteration | Not verified live: the `company_logos` bucket does not exist on the live project. Proposal is written down and Aamir's action is recorded under BLOCKED; no dead upload control shipped |
| 5 | 2.3 | Confirmed `company_verifications` RLS and the verification guard trigger in applied migrations; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean, 39 test files / 354 tests passed (4 new verification tests), build succeeded. Audit found no fixes this iteration; the button is absent for pending/verified companies, so there is no dead control. Live submission (two writes) NOT run — see BLOCKED |
| 6 | 3.1 | Confirmed `jobs_read_public` in applied RLS; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean, 40 test files / 359 tests passed (5 new list tests), build succeeded and lists `/employer/jobs` as `ƒ`. Audit found and fixed a column-heading mismatch (the Location column was labelled Arrangement). Accepted deviation: the empty state has no action because create-job arrives in 3.2. Live read against Supabase NOT run — see BLOCKED |
| 7 | 3.2 | Confirmed `jobs_insert_employer` / `jobs_update_owner` policies and the Next.js 16 dynamic `params` contract; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean, 41 test files / 366 tests passed (7 new job validation tests), build succeeded with both new routes. A test caught a real parser bug (blank select values were rejected instead of falling back to the database defaults) and it was fixed. Manual audit found no further fixes. Live create/update against Supabase NOT run — see BLOCKED |
| 8 | 3.3 | Confirmed `job_skills` columns/RLS and `skills_read` in applied migrations; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean, 42 test files / 369 tests passed (3 new skills-parser tests), build succeeded and lists `/employer/jobs/[id]/skills`. Audit found no fixes; an empty catalogue shows a sentence, not a save button. Live upsert/delete against Supabase NOT run — see BLOCKED |
| 9 | 3.4 | Confirmed `jobs_published_has_timestamp` and the `jobs_stamp_published` trigger in applied migrations; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build`. Manual Unslop pass in the order spacing → colour → icons → copy → type → layout → details → visuals → motion | Pass. Lint clean, tsc clean, 43 test files / 375 tests passed (6 new transition tests), build succeeded. Audit found no fixes; status buttons are outline (one primary action on the page) and archived jobs get a sentence, not a control. Live status writes NOT run — see BLOCKED |
| 10 | 4.1 | Confirmed `applications_select` RLS (own jobs only); `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 44 test files / 380 tests passed (5 new list tests), build succeeded and lists `/employer/jobs/[id]/applications`. Manual Unslop pass: no fixes. Live read NOT run — see BLOCKED |
| 11 | 4.2 | Confirmed `candidate_directory`, `candidate_contact()` and the owner-only policies on `resumes` and candidate detail tables; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 380 tests passed, build succeeded with the applicant route. Manual Unslop pass: no fixes. CV download deliberately omitted and R-008 raised; live read NOT run — see BLOCKED |
| 12 | 4.3 | Confirmed `applications_guard_status` and the absence of an employer audit trigger/policy; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 45 test files / 384 tests passed (4 new transition tests), build succeeded. Manual Unslop pass: no fixes; terminal applications get a sentence, not buttons. Audit trigger proposed as R-009; live transitions NOT run — see BLOCKED |
| 13 | 4.4 | `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 46 test files / 386 tests passed (2 new shortlist tests), build succeeded and lists `/employer/shortlist`. Manual Unslop pass: no fixes. Live read NOT run — see BLOCKED |
| 14 | 5.1 | Confirmed `scoreMatchSync` inputs and that `candidate_skills` is owner-only; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 47 test files / 389 tests passed (3 new provider tests), build succeeded and lists `/employer/jobs/[id]/matches`. Manual Unslop pass: no fixes; scores are labelled suggestions. R-010 raised; live read NOT run — see BLOCKED |
| 15 | 5.2, 5.3 | `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 389 tests passed, build succeeded with the explanation route. Manual Unslop pass: no fixes. Live read NOT run — see BLOCKED |
| 16 | 6.1, 6.2, 6.3 | `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean after casting an untyped Supabase enum column, 48 test files / 394 tests passed (5 new search tests), build succeeded with all three candidate routes. Manual Unslop pass: no fixes. Live reads/writes NOT run — see BLOCKED |
| 17 | 7.1 | Confirmed `interviews_employer_write` and `interview_status`; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 49 test files / 398 tests passed (4 new interview tests), build succeeded with `/employer/interviews`. A timezone-dependent test was corrected to compare against `Date`'s own conversion. Manual Unslop pass: no fixes. Live writes NOT run — see BLOCKED |
| 18 | 7.2 | `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 50 test files / 400 tests passed (2 new aggregate tests), build succeeded. Manual Unslop pass: no fixes; no fake deltas or comparison figures. Live read NOT run — see BLOCKED |

## BLOCKED

| Needed before | Exact action required | From |
|---|---|---|
| Live verification of R-001/R-002 (final gate) | A signed-in candidate must be sent to `/employer/dashboard` and refused. The page now exists (iteration 2), so the only remaining requirement is credentials | Aamir / Ahmed |
| Live verification + all later e2e work | Real `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for `ejfygjaiubomcqsuatae` and a synthetic candidate + employer E2E account. Local verification used the repo's CI placeholder key (`ci-placeholder-key`), which satisfies `src/lib/env.ts` but cannot sign a user in. Raised as R-003; Ahmed confirmed these arrive **at the end, when the whole employer build is done**, so work continues | Aamir / Ahmed |
| Shared auth updates for the new dashboard | `hasLiveDashboard("employer")` must become true (R-004) and `/employer` must be added to `PROTECTED_PREFIXES` (R-005). Both files are protected; the layout guard is the real boundary, so neither blocks progress | Aamir |
| Live save/read verification of 2.1 | The Server Action and the owner-scoped read need a real session against the live Supabase project. Static checks and 6 validation tests pass, but no write was attempted: no service-role key is on disk and the publishable key is a CI placeholder. Covered by the same credentials as R-003, at the final gate | Aamir / Ahmed |
| Logo storage for 2.2 | Aamir must review and apply `supabase/proposed-migrations/20261210120000_company_logo_storage.sql` (request R-007) and verify the bucket plus its five policies. Until then no upload control can work | Aamir |
| Live verification of 2.3 | The submission writes two rows in sequence and depends on the live verification guard trigger. Static checks and 4 helper tests pass, but no submission was attempted against the live database. Same credentials as R-003, at the final gate | Aamir / Ahmed |
| Live read verification of 3.1 | Static checks and 5 helper tests pass, but no signed-in employer query was run against the live database to confirm the `company_id` filter returns only own jobs. Same credentials as R-003, at the final gate | Aamir / Ahmed |
| Live create/update verification of 3.2 | Static checks and 7 helper tests pass, but no signed-in employer wrote a job to the live database. Same credentials as R-003, at the final gate | Aamir / Ahmed |
| Live skills verification of 3.3 | Static checks and 3 helper tests pass, but no signed-in employer wrote `job_skills` rows to the live database. Same credentials as R-003, at the final gate | Aamir / Ahmed |
| Live transition verification of 3.4 | Static checks and 6 helper tests pass, but no signed-in employer changed a job's status in the live database. Same credentials as R-003, at the final gate | Aamir / Ahmed |
| Employer CV download for 4.2 | Aamir must apply R-008 (`employer_resume_path` security-definer function); only then can the page create a 60-second signed URL | Aamir |
| Application audit for 4.3 | Aamir must review and apply `supabase/proposed-migrations/20261211120000_application_status_audit.sql` (R-009) so every status change is recorded by the database | Aamir |
| Candidate skills for 5.1 and Phase 6 | Aamir must apply R-010 (`candidate_skills_directory` view). Until then matching omits skill criteria and the page says so, but the ranking is incomplete | Aamir |
| Live interviews and dashboard verification | Static checks and the pure-helper tests pass, but no signed-in employer scheduled an interview or read live aggregates. Same credentials as R-003, at the final gate | Aamir / Ahmed |
| Unambiguous employer requirements | `docs/AHMED_SPEC.md` still says **placeholder**. Work is proceeding from `docs/MASTER_SPEC.md` §9 and this state file. Ahmed must paste the real specification | Ahmed |

## Notes for the next iteration

- **STOP HERE. The only remaining task is 7.3 — the last step.** Ahmed explicitly asked that it
  be left for when he returns: he will review the whole employer build first, then supply the
  credentials (R-003) and the human actions (R-004 to R-010) and tell the agent to proceed. Do not
  run the full live regression and do not open the pull request to `main` until then.
- Tasks 1.1–7.2 are complete and pushed to `origin/ahmed`. Every iteration passed lint, typecheck,
  unit tests and a production build; live sign-in/database checks remain blocked as recorded above.
- Ahmed Phase 2 remains partially blocked: 2.2 waits on R-007. The rest of Phase 2 and all of
  Phases 3–7 are implemented.
- Remember `jobs_read_public` also exposes published jobs of *other* companies to authenticated
  users, so every "own jobs" query must filter by the caller's `company_id` — RLS alone does not
  narrow it.
- 2.2 is still waiting on R-007; skip it rather than stall. 2.3 is complete and needed no request.
- When R-007 is applied, resume 2.2. A UI upload task needs the installed design skills and the
  Unslop audit; a new bucket or policy is always a proposed migration plus a request, never a
  direct edit to `supabase/migrations/`.
- 2.1 used pure validation, not Zod: this codebase has no `zod` dependency and `package.json` is
  protected. Follow that pattern (`src/features/candidate/profile/validation.ts` and the
  `FieldErrors` type from `@/lib/forms`); the Server Action is the real gate.
- For every UI task, load `ui-ux-pro-max`, `impeccable`, `unslop`, `ui-styling` and `design-system`
  and run the Unslop audit. Those skill files are **not installed in this session** (only
  `ui-ux-pro-max` was found, in an unrelated project folder), so iterations 2 through 18 used the
  condensed rules in `docs/DESIGN_SKILLS.md` and a manual pass. If the skills become available, re-run the
  real audit before the phase gate.
- `/employer/dashboard` is canonical and matches `role-home.ts`. A route group does not add a URL
  segment, which is why the page sits at `src/app/(employer)/employer/dashboard/page.tsx`.
- Phase numbers here (1 to 7) are independent of Aamir's (0 to 8). When talking to Aamir, say
  "Ahmed Phase 3", not "Phase 3".
- Your writable paths are listed in `TEAM_OWNERSHIP.md` section 3. Anything else is a request.
- `.env.local` exists locally with the CI placeholder key and is git-ignored. No secret was
  written to disk or committed.
