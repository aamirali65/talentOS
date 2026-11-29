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

## Format

For reference only. This block is not a request.

```text
| R-001 | ahmed | aamir | Employer needs company verification state | companies.verification_status enum('pending','verified','rejected'), default 'pending', not null; index on (verification_status) | open |
```

Number sequentially from `R-001`. Include the commit hash in the description when marking `done`.
