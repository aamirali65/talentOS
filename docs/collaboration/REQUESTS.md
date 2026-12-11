# Requests

Cross-boundary work goes here. This is the only channel.

**Both agents read this file at the start of every iteration.**
Aamir's agent handles every `open` request addressed to `aamir` **before** starting new feature
work.

## Rules

- Append new rows at the bottom. Never delete a row.
- A request must state the **exact interface needed**: function signature, type shape, endpoint
  contract, column definition, or file path. "I need matching" is not a request.
- Only the addressee moves a request to `accepted` or `rejected`. Only Aamir marks it `done`,
  and only after verifying it.
- `rejected` requires a reason in the interface column.
- One row per request. If scope grows, open a new row.

## Status values

| Status | Meaning |
|---|---|
| `open` | Raised, not yet actioned |
| `accepted` | Addressee has taken it into their current or next phase |
| `done` | Implemented, verified, and the commit is referenced in the description |
| `rejected` | Not being done, with the reason recorded |

## Open and closed requests

| ID | From | To | Description | Exact interface needed | Status |
|---|---|---|---|---|---|
| R-001 | aamir | ahmed | The employer route group has no server-side role guard. `src/app/(candidate)/layout.tsx` and `src/app/(admin)/layout.tsx` now call `requireRoleForCurrentUser` (task 2.4, commit `pending`); yours is the only group left open, and `src/app/(employer)/**` is your path so Aamir will not edit it. Hiding a link is not authorization | In `src/app/(employer)/layout.tsx`, make the component `async` and add, before rendering: `const result = await requireRoleForCurrentUser(["employer"]);` then `if (!result.allowed) redirect(result.reason === "unauthenticated" ? "/login" : "/");`. Import from `@/lib/auth/roles` and `next/navigation`. Signature: `requireRoleForCurrentUser(allowedRoles: readonly UserRole[]) => Promise<{ allowed: true; userId: string; role: UserRole } | { allowed: false; reason: "unauthenticated" | "forbidden" }>`; `UserRole = "candidate" | "employer" | "admin"` from `@/types` | open |
| R-002 | aamir | ahmed | Interface change to the helper you call in R-001, from commit `pending` on `main`. `requireRoleForCurrentUser` now returns **four** reasons instead of two, so a failed profile read is no longer reported as a sign-out (that was logging signed-in users out). Your R-001 snippet still compiles and still behaves safely, because anything other than `unauthenticated` falls through to `/`. Recommended handling, copied from `src/app/(candidate)/layout.tsx`: `if (result.reason === "unauthenticated") redirect("/login"); if (result.reason === "suspended") redirect("/onboarding"); if (result.reason === "forbidden") redirect("/"); throw new Error("Could not load your account.");` Also add `await connection();` (from `next/server`) before the guard so the group is request-time and stops tripping Next's prerender validation | `export type AuthorizationReason = "unauthenticated" \| "forbidden" \| "suspended" \| "unavailable"`; `AuthorizationResult = { allowed: true; userId: string; role: UserRole } \| { allowed: false; reason: AuthorizationReason }`. `unavailable` means the check could not run; it is not a logout. A shared `<ErrorBoundary>` exists at `src/app/error.tsx` with a retry control | open |

| R-003 | aamir | owner | The candidate inbox at `/notifications` is read-only by design: `notifications` has select and update policies for its recipient and **no insert policy**, so only the service role can write. The producer was proposed but not applied, and nothing in `src/` can create a row without a service-role key, which is deliberately absent from disk. | Apply `supabase/migrations/20261209120000_application_notifications.sql` to `ejfygjaiubomcqsuatae`: one `security definer` trigger function and one `applications` trigger that writes a `notifications` row on insert (the application receipt) and on status change (the update), both linking to `/applications`. Apply through the Supabase MCP `apply_migration` tool or the dashboard SQL editor; no application change is needed afterwards | done in `aa1c850` (2026-12-11): applied through MCP `apply_migration` as ledger name `application_notifications` and verified live - an employer moving an application to `under_review` wrote one row to that application's candidate profile with the job title in the body, inside a rolled-back transaction. Report resolution, the logo bucket, the application status audit and R-008/R-010 were applied in the same batch |

## Format

For reference only. This block is not a request.

```text
| R-001 | ahmed | aamir | Employer needs company verification state | companies.verification_status enum('pending','verified','rejected'), default 'pending', not null; index on (verification_status) | open |
```

Number sequentially from `R-001`. Include the commit hash in the description when marking `done`.
