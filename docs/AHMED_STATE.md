# Ahmed — loop state

## How to use this file

Read this file first. Do **one** task, verify it, update this file, then stop.

Never mark a task done that you have not verified. Record only what you actually ran and saw.
Keep every task small enough to finish and verify in one iteration; if it is too large, split it
here and do the first part.

Before starting: read `docs/collaboration/COLLABORATION.md`, `TEAM_OWNERSHIP.md`,
`API_CONTRACT.md` and `docs/collaboration/REQUESTS.md`.

**Current phase:** Ahmed Phase 1 — Foundation and sync. Iteration 1 complete.
**Branch:** `ahmed` — created from `main`; `git merge-base --is-ancestor origin/main HEAD` returned 0.
**Last commit:** `a51700b` — `feat(employer): guard the employer route group by role`.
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
- [ ] **1.3** Build the employer shell inside `src/app/(employer)/` using the shared layout and
      `src/components/ui` primitives. No new primitives.
- [ ] **1.4** Add employer navigation and a route guard that checks the `employer` role
      server-side using the shared helper in `src/lib/auth`.
      Iteration 1 (commit `a51700b`): the guard is done — `await connection()` then
      `requireRoleForCurrentUser(["employer"])`, with four-way refusal handling and the session
      passed to `AppShell`. The navigation row is still provisional: it links to `/dashboard`
      (the candidate dashboard) and `/jobs` (the public jobs page), because no employer page
      exists yet. Resolve the routes in task 1.3 before calling this task done. R-001 and R-002
      are recorded `done` with this hash, with the live check explicitly noted as blocked.

### Phase 2 — Company management

- [ ] **2.1** Company profile read and edit form with Zod validation and real persistence.
- [ ] **2.2** Company logo upload to storage, with type and size validation.
- [ ] **2.3** Verification submission state, plus a request to Aamir if the schema lacks it.

### Phase 3 — Job management

- [ ] **3.1** Job list for the employer's own jobs, with empty, loading and error states.
- [ ] **3.2** Create and edit a job: title, description, location, arrangement, employment type,
      salary, experience level.
- [ ] **3.3** Required and preferred skills on a job.
- [ ] **3.4** Publish, close and archive transitions, enforced server-side.

### Phase 4 — Applicant tracking

- [ ] **4.1** Applications list per job, paginated, with status filters.
- [ ] **4.2** Applicant detail view within the visibility rules in `API_CONTRACT.md` section 4.
- [ ] **4.3** Status transitions honouring terminal states, with an audit record.
- [ ] **4.4** Shortlist view.

### Phase 5 — AI talent discovery

- [ ] **5.1** Ranked match list for a job, consuming the shared matching service.
- [ ] **5.2** Match explanation UI showing the breakdown and the provider used.
- [ ] **5.3** Provider-unavailable state that falls back to deterministic results.

### Phase 6 — Manual candidate discovery

- [ ] **6.1** Candidate search and filters, restricted to discoverable candidates.
- [ ] **6.2** Candidate profile view limited to the permitted fields.
- [ ] **6.3** Saved candidates.

### Phase 7 — Interviews and employer analytics

- [ ] **7.1** Schedule and manage interviews for own jobs.
- [ ] **7.2** Employer dashboard from real aggregate queries. No hardcoded figures.
- [ ] **7.3** Full employer workflow regression, then open the pull request to `main`.

---

## Verification log

| Iteration | Task | Verified how | Result |
|---|---|---|---|
| 1 | 1.1, 1.2, R-001, R-002 | `git fetch origin`; `git merge-base --is-ancestor origin/main HEAD` (exit 0); read required docs and Next.js 16 `connection`/`layout` guides; `npm install`; `npm run lint`; `npm run typecheck`; `npm test`; `npm run build` | Pass. Lint clean, tsc clean, 37 test files / 344 tests passed (including 5 new employer guard tests), production build succeeded. Build emitted one pre-existing warning: no fallback font for Google Sans Flex. Live signed-in candidate check NOT run — see BLOCKED |

## BLOCKED

| Needed before | Exact action required | From |
|---|---|---|
| Live verification of R-001/R-002 | A signed-in candidate must be sent to an employer URL and refused. There is currently **no page in the `(employer)` route group**, so no such URL exists. Task 1.3 must add an employer page first | Ahmed (sequencing) |
| Live verification + all later e2e work | Real `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for `ejfygjaiubomcqsuatae` and a synthetic candidate + employer E2E account. Local verification used the repo's CI placeholder key (`ci-placeholder-key`), which satisfies `src/lib/env.ts` but cannot sign a user in. Raised as R-003 | Aamir / Ahmed |
| Unambiguous employer requirements | `docs/AHMED_SPEC.md` still says **placeholder**. Work is proceeding from `docs/MASTER_SPEC.md` §9 and this state file. Ahmed must paste the real specification | Ahmed |

## Notes for the next iteration

- Next task: **1.3** — build the employer shell/pages. Before calling it done, load
  `ui-ux-pro-max`, `impeccable` and `unslop` (plus `ui-styling` and `design-system` while
  implementing) and run the Unslop audit in `docs/DESIGN_SKILLS.md` §6.
- Decide the employer route prefix during 1.3. `src/lib/auth/role-home.ts` says the employer
  dashboard is `/employer/dashboard`, but the current placeholder nav links to `/dashboard`
  (a candidate page). A route group does not add a URL segment, so the page must live at
  `src/app/(employer)/employer/dashboard/page.tsx` if `/employer/dashboard` is canonical.
- Phase numbers here (1 to 7) are independent of Aamir's (0 to 8). When talking to Aamir, say
  "Ahmed Phase 3", not "Phase 3".
- Your writable paths are listed in `TEAM_OWNERSHIP.md` section 3. Anything else is a request.
- `.env.local` exists locally with the CI placeholder key and is git-ignored. No secret was
  written to disk or committed.
