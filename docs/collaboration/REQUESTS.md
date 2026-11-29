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
| — | — | — | No requests raised yet | — | — |

## Format

For reference only. This block is not a request.

```text
| R-001 | ahmed | aamir | Employer needs company verification state | companies.verification_status enum('pending','verified','rejected'), default 'pending', not null; index on (verification_status) | open |
```

Number sequentially from `R-001`. Include the commit hash in the description when marking `done`.
