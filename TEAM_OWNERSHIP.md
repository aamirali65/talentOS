# Team ownership

Two developers. One repository. Clear boundaries.

This file is **authoritative** for who owns what and which files are protected. The process —
branch flow, sync, migrations, requests, merge approval — is in
[`docs/collaboration/COLLABORATION.md`](docs/collaboration/COLLABORATION.md).

If this file and any other file disagree about ownership, this file wins.

---

## 1. Feature ownership

### Aamir

Technical lead and integration owner.

| Area | Detail |
|---|---|
| Architecture | Repository structure, module boundaries, shared conventions |
| Design system | Tokens, `src/components/ui`, shared layouts, navigation |
| Authentication | Registration, login, logout, verification, reset, sessions, roles |
| Database | Schema, migrations, RLS policies, views, functions, triggers, audit |
| Shared API | Error envelope, pagination, authorization boundary, API contract |
| Candidate platform | All six candidate modules |
| CV intelligence | Upload, parsing, AI extraction, review, versioning |
| Matching service | Deterministic scoring, AI-assisted scoring, explainability |
| Platform administration | All six admin modules |
| Integration | Reviews Ahmed's pull requests, resolves conflicts, approves merges to `main` |

### Ahmed

| Area | Detail |
|---|---|
| Employer dashboard | Employer shell, overview, hiring activity |
| Company management | Company profile, details, logo, verification submission |
| Job management | Create, edit, publish, close, requirements and skills |
| Applicant tracking | Review applications for own jobs, shortlist, status transitions |
| AI talent discovery | Interface over the shared matching service |
| Manual candidate discovery | Search and filter candidates within visibility rules |
| Employer interviews | Scheduling and management for own jobs |

### Not Ahmed's

Ahmed does not implement, and does not modify: authentication, the candidate profile and
application flows, the matching algorithm, admin modules, the database schema, or shared types.
He consumes them through the contracts in [`API_CONTRACT.md`](API_CONTRACT.md).

### Not Aamir's

Aamir does not build employer pages, employer components, or employer API routes. He provides the
contract, the shared components, the authorization helpers and the matching service that Ahmed
uses.

---

## 2. Protected files

Ahmed's agent must not edit these. Reading and importing are expected. Editing requires a request
in [`docs/collaboration/REQUESTS.md`](docs/collaboration/REQUESTS.md).

| Path | Why it is protected |
|---|---|
| `src/lib/**` | Shared logic: Supabase clients, auth, permissions, validation, storage, matching, utilities. One wrong change breaks both sides |
| `src/lib/matching/**` | The scoring algorithm and its explainability. Aamir-owned by spec |
| `src/components/ui/**` | The design system primitives. One definition, both developers use it |
| `src/components/shared/**` | Shared composed components (page header, empty state, data table) |
| `src/types/**` | Shared TypeScript types. Must match `API_CONTRACT.md` exactly |
| `src/features/auth/**` | Authentication feature |
| `src/features/matching/**` | Matching feature wiring |
| `src/app/(auth)/**` | Authentication routes |
| `supabase/migrations/**` | Applied migrations are immutable. Ahmed proposes under `supabase/proposed-migrations/` |
| `AGENTS.md` | Agent instructions for the whole repository |
| `TEAM_OWNERSHIP.md` | This file |
| `API_CONTRACT.md` | The shared contract |
| `tailwind.config.*`, `src/app/globals.css`, `src/styles/**` | Design tokens |
| `package.json`, `tsconfig.json`, `eslint.config.*` | Toolchain. A dependency added by one developer affects both |
| `.github/**` | CI, which gates both branches |

---

## 3. Ahmed's writable paths

Everything here belongs to Ahmed and Aamir will not edit it:

```text
src/app/(employer)/**
src/components/employer/**
src/features/employer/**
src/features/recruitment/**
src/app/api/employer/**
supabase/proposed-migrations/**
tests/unit/employer/**
tests/e2e/employer/**
docs/AHMED_SPEC.md
docs/AHMED_STATE.md
```

New employer code stays inside these paths. If a feature seems to need a file outside them, that
is a request, not an exception.

---

## 4. Shared files, and who writes them

| File | Who writes | Rule |
|---|---|---|
| `docs/collaboration/REQUESTS.md` | Both, append-only | Never delete a row |
| `docs/collaboration/CHANGELOG.md` | Aamir only | Logs every contract change |
| `docs/collaboration/COLLABORATION.md` | Aamir only | Process rules |
| `API_CONTRACT.md` | Aamir only | Every change logged in the changelog |
| `docs/LOOP_STATE.md` | Aamir's agent | Aamir's loop memory |
| `docs/AHMED_STATE.md` | Ahmed's agent | Ahmed's loop memory |
| `docs/AHMED_SPEC.md` | Ahmed | His specification |
| `README.md` | Aamir only | Project entry point |

Each loop writes only its own state file. Neither agent edits the other's state file.

---

## 5. Branches

| Branch | Owner | Merge target |
|---|---|---|
| `main` | Aamir merges | — |
| `aamir` | Aamir | `main`, via pull request, after verification |
| `ahmed` | Ahmed | `main`, via pull request reviewed by Aamir |

Ahmed branches from `main` **after** Aamir's one-time foundation merge. Until then `main` is
empty and Ahmed does not start. Details in
[`docs/collaboration/COLLABORATION.md`](docs/collaboration/COLLABORATION.md) section 1.

---

## 6. Escalation

A boundary question that this file does not answer is raised as a request, not decided
unilaterally. If it is urgent, it goes in the request row with `Status: open` and the phrase
`BLOCKING` at the start of the description.
