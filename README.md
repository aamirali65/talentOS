# TalentOS

**Find the right opportunity. Discover the right talent.**

A two-sided AI recruitment platform connecting job seekers with employers. Candidates build a
professional profile, get their CV analysed, discover matched roles and track applications.
Employers publish jobs, review matched talent and manage a hiring pipeline.

---

## Status

**Documentation only.** There is no application code yet: no Next.js app, no database, no
deployment. This README describes what exists and what is planned, and does not claim otherwise.

| Item | State |
|---|---|
| Repository | `github.com/aamirali65/talentOS` (public) |
| `main` | Documentation baseline. No application code |
| `aamir` | Documentation and setup commits |
| Application code | Not started |
| Supabase project | Created (`ejfygjaiubomcqsuatae`). Auth live, no tables yet |
| Deployment | Not configured |

Work is tracked in [`docs/LOOP_STATE.md`](docs/LOOP_STATE.md). Nothing is marked complete there
that has not been verified.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js App Router, React, TypeScript strict |
| Styling | Tailwind CSS, shadcn/ui, Lucide icons |
| Forms and data | React Hook Form, Zod, TanStack Query |
| Backend | Next.js route handlers and server components |
| Database | Supabase PostgreSQL with Row Level Security |
| Auth | Supabase Auth |
| Storage | Supabase Storage, private bucket for CVs |
| AI | Provider-independent, structured JSON, deterministic fallback |
| Testing | Vitest, React Testing Library, Playwright |

The authoritative product specification is [`docs/MASTER_SPEC.md`](docs/MASTER_SPEC.md).

---

## Documentation

| File | Purpose |
|---|---|
| [`docs/MASTER_SPEC.md`](docs/MASTER_SPEC.md) | Product source of truth |
| [`AGENTS.md`](AGENTS.md) | Instructions for any AI agent working here |
| [`TEAM_OWNERSHIP.md`](TEAM_OWNERSHIP.md) | Who owns what, and protected files |
| [`API_CONTRACT.md`](API_CONTRACT.md) | Shared types, matching interface, visibility rules |
| [`docs/collaboration/COLLABORATION.md`](docs/collaboration/COLLABORATION.md) | Branch flow, sync, migrations, requests |
| [`docs/collaboration/REQUESTS.md`](docs/collaboration/REQUESTS.md) | Cross-boundary requests |
| [`docs/collaboration/CHANGELOG.md`](docs/collaboration/CHANGELOG.md) | Contract changes |
| [`docs/DESIGN_SKILLS.md`](docs/DESIGN_SKILLS.md) | Installed design skills and binding design rules |
| [`docs/ENVIRONMENT_SETUP.md`](docs/ENVIRONMENT_SETUP.md) | Environment variable names and sources |
| [`docs/LOOP_STATE.md`](docs/LOOP_STATE.md) | Aamir's loop state |
| [`docs/AHMED_STATE.md`](docs/AHMED_STATE.md) | Ahmed's loop state |

### Planned documents, not yet written

`PROJECT_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `DEVELOPMENT_ROADMAP.md`, `DEPLOYMENT_GUIDE.md`,
`TESTING_GUIDE.md`, `SECURITY.md`. Each is scheduled in [`docs/LOOP_STATE.md`](docs/LOOP_STATE.md).

---

## Working on this repository

Read [`AGENTS.md`](AGENTS.md) first. In short:

- Aamir works on `aamir`, Ahmed on `ahmed`. Nobody commits to `main`.
- Ahmed branches from `main` only after Aamir's one-time foundation merge.
- One task per iteration, verified before it is marked done.
- Protected files are edited only by their owner; otherwise raise a request.

---

## Design

The interface must read as an established product, not a generated dashboard. The binding visual
rules are condensed in [`docs/DESIGN_SKILLS.md`](docs/DESIGN_SKILLS.md), with an Unslop audit
required before any UI task is considered done.

Design rules are adapted from the `unslop` skill by Damir Sokolovsky
([heydamir/unslop](https://github.com/heydamir/unslop)), licensed CC BY 4.0.

---

## Licence

Not yet chosen.
