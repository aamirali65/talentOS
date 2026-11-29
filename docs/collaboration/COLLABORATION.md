# Collaboration rules

Two developers, two AI agents, one repository, one shared database. This file is the process
contract. Read it at the start of every iteration.

Ownership of files and features is defined once, in [`TEAM_OWNERSHIP.md`](../../TEAM_OWNERSHIP.md).
That file is authoritative. This file describes how we work together.

---

## 1. Branch flow

| Branch | Owner | Purpose |
|---|---|---|
| `main` | Aamir | Stable, integrated, deployable. Only Aamir merges into it. |
| `aamir` | Aamir | Aamir's development branch. |
| `ahmed` | Ahmed | Ahmed's development branch. |

### The one-time foundation merge

Ahmed must **not** branch from a `main` that has no application code. Today the repository holds
documentation only; the foundation has not been built.

The sequence is fixed:

1. Aamir builds the foundation on `aamir`: project setup, authentication, database schema,
   RLS policies, shared TypeScript types, design system, API contract.
2. Aamir runs the Phase 2 gate: lint, types, tests, build, RLS verified against the real database.
3. **Only then** Aamir merges `aamir` into `main` — once.
4. Ahmed creates `ahmed` **from `main`**, not from `aamir`.
5. From that point, both branches sync from `main` regularly.

This merge is the only exception to "never merge unfinished work to `main`". It is a stable
foundation, not a work in progress. It does not happen before the Phase 2 gate passes.

### After the foundation merge

- Only Aamir merges to `main`, and only after verification.
- Aamir merges his own `aamir` branch to `main` directly, after running the phase checklist.
- Ahmed's work reaches `main` only through a pull request from `ahmed` that Aamir reviews and
  merges. Ahmed never merges his own pull request.
- Never force-push. Never rewrite shared history. Never delete another developer's branch.

### Sync rules

- Sync at the start of any iteration that touches a shared contract, and at least once per phase.
- `git fetch origin` first, then merge `origin/main` into your branch. Do not rebase a branch that
  has already been pushed.
- If a merge conflict lands in a protected file, stop and raise a request. Do not resolve it by
  overwriting the other developer's version.
- After any sync, re-run lint, types and tests before continuing.

---

## 2. Database

There is **one** Supabase project. Both developers use it. There is no second database, no local
SQLite substitute, and no mocked database in any deployed environment.

- Aamir owns `supabase/migrations/`. Applied migrations are immutable.
- Ahmed's agent **proposes** migrations; it does not apply them.
- A proposal is two things:
  1. A file at `supabase/proposed-migrations/<timestamp>_<snake_case_name>.sql` on the `ahmed`
     branch.
  2. A row in [`REQUESTS.md`](REQUESTS.md) with `to: aamir`, the reason, and the exact tables or
     columns needed.
- Aamir's agent reviews the proposal, moves it into `supabase/migrations/`, applies it, verifies
  RLS, and marks the request `done` with the commit hash.
- Migration filenames use a timestamp prefix (`20261129143000_add_company_verifications.sql`) so
  two proposals created the same day cannot collide.
- **Never edit or delete an applied migration.** Fix forward with a new migration.
- Every new table gets RLS enabled and policies written in the same migration. A table without
  policies is a failed migration.
- Both developers use the same `.env.local` variable names. Credentials are per developer and are
  never committed. See [`docs/ENVIRONMENT_SETUP.md`](../ENVIRONMENT_SETUP.md).

---

## 3. Protected files

Ahmed's agent must not edit these directly. It writes a request instead. The full list, with
rationale, is in [`TEAM_OWNERSHIP.md`](../../TEAM_OWNERSHIP.md).

Protected: `src/lib/**`, `src/components/ui/**`, `src/components/shared/**`, `src/types/**`,
`src/features/auth/**`, `src/features/matching/**`, `src/lib/matching/**`, `src/app/(auth)/**`,
`supabase/migrations/**`, `AGENTS.md`, `TEAM_OWNERSHIP.md`, `API_CONTRACT.md`, design tokens
(`tailwind.config.*`, `src/app/globals.css`, `src/styles/**`), and root config
(`package.json`, `tsconfig.json`, `eslint.config.*`, `.github/**`).

Reading them is always allowed. Importing from them is expected. Editing them is not.

---

## 4. Requests

[`REQUESTS.md`](REQUESTS.md) is the only channel for cross-boundary work.

- Both agents read it at the **start of every iteration**.
- Aamir's agent handles every `open` request addressed to `aamir` **before** starting new feature
  work. This is not optional and is not deferred to a later phase.
- A request must state the exact interface needed — function signature, type shape, endpoint
  contract, or column definition. "I need matching" is not a request.
- Status moves `open` → `accepted` → `done`, or `open` → `rejected` with a reason.
- Only the addressee moves a request to `accepted` or `rejected`. Only Aamir marks it `done`, and
  only after verifying the work.
- Requests are append-only. Never delete a row; mark it `rejected` or `done`.

---

## 5. Contracts

[`API_CONTRACT.md`](../../API_CONTRACT.md) is the single source of truth for:

- The matching service interface.
- Shared TypeScript types.
- Employer-to-candidate data visibility rules.
- The API error envelope and pagination convention.

Ahmed codes against it. It is not a suggestion and it is not re-derived per feature.

- Only Aamir edits `API_CONTRACT.md`.
- Every change is logged in [`CHANGELOG.md`](CHANGELOG.md) with date, what changed, and whether
  it is breaking.
- A breaking change requires a request from Ahmed first, or an explicit notice from Aamir with a
  migration path.
- If code and contract disagree, the contract wins and the code is fixed.

---

## 6. Merge approval

Aamir reviews every pull request into `main`.

A pull request is mergeable only when:

- It targets `main` from `ahmed` or `aamir`, never from a feature branch.
- CI is green: lint, type check, unit tests, build.
- No protected file was modified without an accepted request.
- New database objects arrived through the migration process, not by direct edit.
- The work is complete. Half-finished features are not merged.

Aamir does not merge a pull request that fails any of these, and does not mark a phase complete
while a check is failing.

---

## 7. Verification and honesty

Both loops record only what they actually ran and saw.

- Never claim a test, build, deploy, migration or invitation succeeded without evidence.
- Never fabricate a commit hash, URL, screenshot or test result.
- If a check cannot run, say why and record it as a blocker. Do not mark the task done.
- If the database or hosting is unavailable, report it. Never substitute a fake database, mock
  API or hardcoded data to make a deployment look successful.

---

## 8. Secrets

- No API keys, database passwords, service-role keys or tokens in Git, in any `.md` file, in
  commit messages, or in chat.
- Each developer keeps their own `.env.local`. It is git-ignored.
- Variable **names** are documented in [`docs/ENVIRONMENT_SETUP.md`](../ENVIRONMENT_SETUP.md).
  Values never are.
- The Supabase service-role key never reaches the browser or a client component.
- If a secret is committed by accident, it is rotated, not just deleted from the file.

---

## 9. Design

Both developers follow the same visual language. The binding rules are condensed in
[`docs/DESIGN_SKILLS.md`](../DESIGN_SKILLS.md); the skills themselves are installed via
`skills-lock.json`.

- Design tokens are Aamir-owned. Ahmed uses them, never redefines them.
- Ahmed's screens must use the shared components in `src/components/ui/` rather than new
  one-off components.
- A UI task is not done until the Unslop audit in `docs/DESIGN_SKILLS.md` section 6 has run and
  its findings are fixed or recorded.

---

## 10. Phase numbering

The two loops number phases independently. This is deliberate, and an agent must not confuse them.

| | Aamir | Ahmed |
|---|---|---|
| Source | `docs/LOOP_STATE.md` | `docs/AHMED_STATE.md` |
| Range | 0 to 8 | 1 to 7 |
| "Phase 3" means | Candidate platform | Job management |

Always say whose phase you mean: "Aamir Phase 3", "Ahmed Phase 3".
