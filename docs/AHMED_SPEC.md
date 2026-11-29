# Ahmed — employer specification

**Status: placeholder. Ahmed's employer specification has not been provided.**

> Paste Ahmed's prompt here.

---

## What to do with this file

This file is where Ahmed's employer specification lives. It is written by Ahmed. Nobody else
writes it, and no agent may invent its contents.

Until the real specification is pasted above:

- `docs/AHMED_STATE.md` holds Ahmed's loop procedure and provisional phases.
- The only authoritative employer requirements are in `docs/MASTER_SPEC.md` section 9, which lists
  six areas: company management, employer dashboard, job management, AI talent discovery, manual
  candidate discovery, and applicant tracking with interviews.
- Ahmed's agent works from those two files and does not assume anything beyond them.

## What this file must eventually answer

These are the questions a specification has to settle before the work is unambiguous. They are
listed so the gap is visible, not so they can be answered here.

- The exact screens and their states.
- Which fields each employer screen reads and writes.
- The hiring pipeline stages Ahmed's interface exposes.
- Any employer behaviour that is not covered by `API_CONTRACT.md`.
- What Ahmed considers done for each phase.

## Related files

- [`AHMED_STATE.md`](AHMED_STATE.md) — Ahmed's loop state and phases.
- [`MASTER_SPEC.md`](MASTER_SPEC.md) section 9 — the employer module contract.
- [`../API_CONTRACT.md`](../API_CONTRACT.md) — shared types, visibility rules, matching interface.
- [`../TEAM_OWNERSHIP.md`](../TEAM_OWNERSHIP.md) — Ahmed's writable paths and protected files.

## History

This file previously contained a byte-identical copy of Ahmed's loop prompt, which also sat in
`AHMED_STATE.md`. The loop procedure was consolidated into `AHMED_STATE.md`; the specification
content that was meant to be here was never provided.
