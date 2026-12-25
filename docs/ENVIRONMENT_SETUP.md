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

The committed template is `.env.example`; copy it to `.env.local` and fill in real values so
both developers use identical names.

---

## 2. Variables

### Supabase

| Name | Scope | Required | Where the value comes from | State |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Phase 2 | Supabase project settings, API | Obtained |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser + server | Phase 2 | Supabase project settings, API keys | Obtained |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Phase 2 | Supabase project settings, API keys. Bypasses RLS. Never client-side | Not yet obtained |
| `DATABASE_URL` | server only | Phase 2 | Supabase project settings, database. Used by migrations only | Not yet obtained |

The project is `ejfygjaiubomcqsuatae`. Its URL and publishable key are public by design: the
publishable key is shipped to the browser and is only as powerful as the RLS policies allow. It is
still not committed, because the `.env*` rule is absolute and because a key pasted into a chat or
a document is a key you have to think about rotating. The service-role key and the database URL
are genuine secrets and are not obtained yet; migrations cannot run until `DATABASE_URL` is set.

The publishable key replaces the older `anon` key. Do not add `NEXT_PUBLIC_SUPABASE_ANON_KEY` to
new code; use the name above so both developers match.

### End-to-end auth tests (local only)

| Name | Scope | Required | Where the value comes from |
|---|---|---|---|
| `E2E_USER_EMAIL` | test runner only | Optional | An account that exists in the dev project |
| `E2E_USER_PASSWORD` | test runner only | Optional | That account's password |

`e2e/auth.spec.ts` signs in for real, so it needs an existing account. The values are passed on the
command line for one run and never written to a file, because this repository is public and a
password in a spec or a committed `.env` is a leaked password:

```bash
E2E_USER_EMAIL=... E2E_USER_PASSWORD=... npx playwright test e2e/auth.spec.ts
```

Without them the sign-in cases skip and the anonymous cases still run.

### AI provider

| Name | Scope | Required | Where the value comes from |
|---|---|---|---|
| `AI_PROVIDER` | server only | Phase 4 | `google` or `none` (the default). `none` runs deterministic-only; with `google`, set `AI_API_KEY` |
| `AI_API_KEY` | server only | Phase 4 | The chosen provider's dashboard. A free tier is acceptable |
| `AI_MODEL` | server only | Phase 4 | Model identifier for the chosen provider |

The application must start and function with `AI_PROVIDER=none`. AI is an enhancement, not a
dependency. No paid provider is required to run or demo the project.

### Application

| Name | Scope | Required | Where the value comes from |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | browser + server | Phase 1 | `http://localhost:3000` locally, the deployment URL in Vercel |

The CV size cap is a code constant in `src/features/candidate/cv/limits.ts` (5 MiB), not an
environment variable.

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

Production is deployed at https://talentos-work.vercel.app from `main` through the Vercel
GitHub integration; setup, variables and verification are in
[`docs/DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md). The repository remote is
`github.com/aamirali65/talentOS`.
