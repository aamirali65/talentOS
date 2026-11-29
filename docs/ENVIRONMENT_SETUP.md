# Environment setup

This file documents the **names** of environment variables and where each value comes from.
It never contains a value, a key, a password or a token. Neither does any other file in this
repository.

---

## 1. Local environment files

Each developer keeps their own `.env.local` in the repository root. It is git-ignored and is never
committed, shared, pasted into chat, or copied between machines.

```bash
# create your own, from scratch, on your own machine
# the file is already excluded by .gitignore
```

`NEXT_PUBLIC_*` variables are readable in the browser. Everything else is server-only. A
server-only variable must never be imported into a client component, and the service-role key must
never appear in any code that reaches the browser.

A committed template containing the variable names with empty values will be added during Phase 1
so both developers use identical names.

---

## 2. Variables

### Supabase

| Name | Scope | Required | Where the value comes from |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Phase 2 | Supabase project settings, API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Phase 2 | Supabase project settings, API |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Phase 2 | Supabase project settings, API. Bypasses RLS. Never client-side |
| `DATABASE_URL` | server only | Phase 2 | Supabase project settings, database. Used by migrations only |

### AI provider

| Name | Scope | Required | Where the value comes from |
|---|---|---|---|
| `AI_PROVIDER` | server only | Phase 4 | One of `openai`, `gemini`, `groq`, `none`. `none` runs deterministic-only |
| `AI_API_KEY` | server only | Phase 4 | The chosen provider's dashboard. A free tier is acceptable |
| `AI_MODEL` | server only | Phase 4 | Model identifier for the chosen provider |

The application must start and function with `AI_PROVIDER=none`. AI is an enhancement, not a
dependency. No paid provider is required to run or demo the project.

### Application

| Name | Scope | Required | Where the value comes from |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | browser + server | Phase 1 | `http://localhost:3000` locally, the deployment URL in Vercel |
| `MAX_CV_FILE_SIZE_MB` | server only | Phase 4 | A number you choose, e.g. `5`. Enforced server-side, not only in the UI |

### Database migrations

Migrations run with `DATABASE_URL`. If it is not set, migrations cannot run — the correct response
is to report the problem, not to switch to another database. There is one Supabase project and no
local substitute.

---

## 3. Adding a variable

1. Add the name and scope to the table above.
2. Add it to the Phase 1 template with an empty value.
3. Tell the other developer through a request in
   [`docs/collaboration/REQUESTS.md`](collaboration/REQUESTS.md) if their work needs it.
4. Add it to the deployment environment before the feature is deployed.

A variable added to code without being documented here is a bug.

---

## 4. If a secret is committed

1. Rotate the secret at the provider immediately. Deleting the commit is not enough — Git history
   keeps it, and the value has been exposed.
2. Remove it from the working tree and from any template.
3. Note the rotation in the commit message. Do not paste the old value anywhere.

---

## 5. Deployment environments

| Environment | Source branch | Purpose |
|---|---|---|
| Production | `main` | Stable, integrated |
| Preview | `aamir`, `ahmed` | Per-branch preview builds |

Both environments need the same variable names. Preview values point at the same Supabase project
until a separate staging project exists; that limitation is recorded in
[`docs/LOOP_STATE.md`](LOOP_STATE.md) rather than hidden.

Deployment is not configured yet. No Vercel project exists. The repository remote is
`github.com/aamirali65/talentOS`. Deployment is a Phase 1 task.
