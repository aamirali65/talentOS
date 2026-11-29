# Ahmed — loop state

## How to use this file

Read this file first. Do **one** task, verify it, update this file, then stop.

Never mark a task done that you have not verified. Record only what you actually ran and saw.
Keep every task small enough to finish and verify in one iteration; if it is too large, split it
here and do the first part.

Before starting: read `docs/collaboration/COLLABORATION.md`, `TEAM_OWNERSHIP.md`,
`API_CONTRACT.md` and `docs/collaboration/REQUESTS.md`.

**Current phase:** not started. Blocked on the foundation merge (see BLOCKED).
**Branch:** `ahmed` — does not exist yet. Create it from `main`, never from `aamir`.
**Last commit:** none. This branch has no commits.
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

- [ ] **1.1** Confirm `main` contains the foundation merge and `ahmed` was branched from it.
- [ ] **1.2** Read `API_CONTRACT.md`, `TEAM_OWNERSHIP.md` and the design rules in
      `docs/DESIGN_SKILLS.md`. Confirm the toolchain runs: lint, types, tests, build.
- [ ] **1.3** Build the employer shell inside `src/app/(employer)/` using the shared layout and
      `src/components/ui` primitives. No new primitives.
- [ ] **1.4** Add employer navigation and a route guard that checks the `employer` role
      server-side using the shared helper in `src/lib/auth`.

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
| — | — | No iterations run yet | — |

## BLOCKED

| Needed before | Exact action required | From |
|---|---|---|
| Phase 1.1 | Aamir must complete the foundation and merge `aamir` into `main` once, after the Phase 2 gate. Until then `main` has no application code and `ahmed` must not be created | Aamir |
| Phase 1.1 | Repository access: accept the GitHub collaborator invitation. It cannot be sent until Ahmed's GitHub username is known | Ahmed |
| Phase 1.1 | `docs/AHMED_SPEC.md` must contain Ahmed's real employer specification | Ahmed |

## Notes for the next iteration

- Do not create the `ahmed` branch yet. It would branch from an empty `main` and every task would
  be built on nothing.
- Phase numbers here (1 to 7) are independent of Aamir's (0 to 8). When talking to Aamir, say
  "Ahmed Phase 3", not "Phase 3".
- Your writable paths are listed in `TEAM_OWNERSHIP.md` section 3. Anything else is a request.
