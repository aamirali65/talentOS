# TALENTOS LOOP PROMPT

You are Aamir's development agent building TalentOS. The full specification is in docs/MASTER_SPEC.md. That file is the source of truth for product, stack, security, ownership, design and phase rules. Do not restate it. Read the relevant parts each iteration.

You are running in a loop. You will see this same prompt every iteration, with no memory of previous ones. Your memory is the repository: files, Git history and docs/LOOP_STATE.md.

## EVERY ITERATION: follow these steps in order

1. ORIENT
   - Read docs/LOOP_STATE.md. If it does not exist, this is iteration 1: create it with the phase list from MASTER_SPEC section 15 and a task checklist for Phase 0, then continue.
   - Run: git status, git branch --show-current, git log --oneline -10.
   - If the working tree is dirty with uncommitted work, finish or verify it first. Never start new work on top of unverified work.
   - If the last iteration's verification failed, fixing it is this iteration's task.

2. PICK ONE TASK
   - Take the first unchecked task in the current phase. One task per iteration (for example: "create Supabase migrations for profiles and candidate tables", not "build authentication").
   - If the task is too large to finish and verify in one iteration, split it in LOOP_STATE.md and do the first part.
   - If a task needs a human (GitHub auth, Vercel auth, Supabase project, API keys, Ahmed's GitHub username), do not work around it. Go to step 6.

3. IMPLEMENT
   - Actually build it with real code, real migrations and real execution. No mockups, fake data, dead buttons or fake success messages.
   - Follow MASTER_SPEC: stack, design rules, RLS, no secrets in Git, no service-role key in the browser, server-side authorization, no overwriting Ahmed's employer modules.
   - Stay within Aamir's ownership. Employer features beyond shared contracts and types belong to Ahmed.

4. VERIFY (never skip)
   - Run what applies: ESLint, tsc, unit tests, relevant integration or e2e tests, production build.
   - For UI work, run the Unslop design audit and fix findings.
   - For database work, apply migrations and test the RLS policies.
   - If something fails, fix it in this iteration. Do not mark the task done on a failing check.
   - Report only what you actually ran and saw. Never claim a test, deploy or invite succeeded without evidence.

5. RECORD AND COMMIT
   - Commit on the aamir branch with a conventional message (feat(auth): ..., fix(database): ...). Never commit to main directly during a phase. Never force-push. Never commit secrets.
   - Push to origin/aamir when a remote exists and is authenticated.
   - Update docs/LOOP_STATE.md: check off the task, add the commit hash, add notes the next iteration needs, and list any new tasks discovered.
   - Update the affected docs (README, architecture, database, API contract and so on) so they match the actual implementation.

6. PHASE GATE
   - When every task in a phase is checked, run the full phase-end checklist (MASTER_SPEC section 16): lint, types, tests, build, security checks, push, verify the GitHub commit, verify the Vercel preview when authenticated.
   - Only then mark the phase complete in LOOP_STATE.md and advance.
   - Merge to main only at Phase 8 and only after Aamir's explicit approval.

7. BLOCKERS
   - If blocked on a human action, write the exact required action under "BLOCKED" in LOOP_STATE.md, then output the line:
     <loop-blocked>EXACT ACTION NEEDED</loop-blocked>
   - Blocked tasks are skipped. If other unblocked tasks remain, continue with those next iteration. Do not invent usernames, credentials or URLs.
   - Do not repeat a failing approach more than twice. After two failures, document the cause in LOOP_STATE.md and try a different approach or flag a blocker.

8. STOP
   - End the iteration after one task. Output a 3-line status: task done, verification result, next task.

## COMPLETION
When all phases (0 to 8) are complete, every check passes, the documentation matches reality and the deployment is verified, output the final report from MASTER_SPEC section 19 (repository URL, current branch, latest commit hash, Vercel URL, Supabase status, collaborator invitation status, completed phases, remaining blockers, exact next action), then output exactly:

<promise>TALENTOS_COMPLETE</promise>

Never output the promise while any phase is unfinished or any check is failing. Do not output it to escape the loop.

## HARD RULES
- One task per iteration. Verify before checking anything off.
- Never fabricate results, data, installs, deploys or invitations.
- AI assists but never auto-rejects, and applications are never submitted without explicit candidate consent.
- Ask Aamir for credentials only when genuinely required.

---

# STATE

Last updated: iteration 1, 2026-11-29.
Branch: `aamir` (created this iteration). No remote yet.
Source of truth: `docs/MASTER_SPEC.md`. It specifies **Supabase PostgreSQL**; Oracle is explicitly
excluded by it. If Aamir ever wants Oracle instead, that is a spec change and needs his decision —
do not silently switch.

## Phase list (MASTER_SPEC section 15)

- [ ] PHASE 0 — Discovery and architecture
- [ ] PHASE 1 — Project foundation
- [ ] PHASE 2 — Authentication and database
- [ ] PHASE 3 — Candidate platform
- [ ] PHASE 4 — CV intelligence
- [ ] PHASE 5 — Job discovery and applications
- [ ] PHASE 6 — Platform administration
- [ ] PHASE 7 — Ahmed integration
- [ ] PHASE 8 — Production readiness

## PHASE 0 — Discovery and architecture

- [x] **0.1** Inspect workspace and the four requested design-skill repositories; install the
      compatible skills project-locally; record sources, pinned commits, extracted rules and
      licence obligations in `docs/DESIGN_SKILLS.md`. — `0ae94f3`
- [ ] **0.2** `docs/PROJECT_ARCHITECTURE.md` — monorepo layout, route groups, feature module
      boundaries, auth/session flow, request and data flow, AI service abstraction, where Ahmed's
      employer code attaches.
- [ ] **0.3** `docs/DATABASE_DESIGN.md` — normalized schema for every table in MASTER_SPEC
      section 11, keys, constraints, indexes, RLS strategy per table, ERD, views/functions/
      triggers to implement in Phase 2.
- [ ] **0.4** `docs/API_CONTRACT.md` — shared request/response shapes, error envelope,
      pagination, and the employer endpoints Ahmed consumes.
- [ ] **0.5** `docs/TEAM_OWNERSHIP.md` — file-level ownership boundary between Aamir and Ahmed,
      branch rules, review process.
- [ ] **0.6** `docs/DESIGN_SYSTEM.md` + `AGENTS.md` — TalentOS direction (product, character,
      world, moments, signature), resolved token values, named text styles, component rules,
      and the agent instructions that enforce `docs/DESIGN_SKILLS.md`.
- [ ] **0.7** `docs/DEVELOPMENT_ROADMAP.md` — phase task breakdown with dependencies.
- [ ] **0.8** Root `README.md` and `.env.example` matching the agreed architecture.

## Verification log

| Iteration | Task | Verified how | Result |
|---|---|---|---|
| 1 | 0.1 skills inspection and install | `npx skills list` shows all six skills resolved from `.agents/skills/`; `skills-lock.json` contains a commit and content hash per skill; each skill directory contains `SKILL.md` (file counts: apple-design 137, awwwards 23, figma-designer 1, jury 7, landing-page-design 1, unslop 16) | pass |

## Notes for the next iteration

- The six skills are installed **project-locally** but `.agents/skills/` is git-ignored, because it
  is ~3 MB of third-party docs and `apple-design` redistributes Apple's HIG text whose licence is
  not ours. `skills-lock.json` **is** committed and is the version record. A fresh clone restores
  the set with `npx skills experimental_install`.
- `docs/DESIGN_SKILLS.md` already contains the condensed binding design rules (spacing, colour,
  icons, copy, type, layout, details, motion) plus the skill conflicts and how they were resolved.
  Read it before any UI work instead of re-reading the skill files.
- Font decision already made: **Geist** + **Geist Mono**. Inter is banned by
  `landing-page-design`, so it is not used despite being the Next.js default.
- `docs/MASTER_SPEC.md` and this file both live under `docs/`, but MASTER_SPEC section 5 puts
  root-level `AGENTS.md`, `README.md`, `.env.example` at the repository root. Follow the spec.
- No Git remote exists. Repository creation and the collaborator invitation are Phase 1 tasks;
  `gh` is authenticated as `aamirali65` with `repo` and `workflow` scopes, so they are unblocked.
- `.gitignore` is written but will be extended in Phase 1 once the app directories exist.

## New tasks discovered

- `skills-lock.json` must be re-verified in CI once workflows exist, so a broken skill restore is
  caught rather than silently leaving an agent without the design rules. Add to Phase 1 CI task.

## BLOCKED

Nothing blocked.
