# Contract changelog

Every change to [`API_CONTRACT.md`](../../API_CONTRACT.md), the shared types, the matching
service interface, or the employer-to-candidate visibility rules is logged here.

Newest first. Only Aamir appends.

A change is **breaking** if it renames or removes a field, narrows a type, changes a status
value, or alters what data a role can see. Breaking changes need a request from Ahmed first, or
an explicit notice from Aamir with a migration path.

---

## 2026-12-04 — Matching service implemented (deterministic)

- `src/lib/matching/score.ts` implements the section 3 interface with the published weights,
  renormalisation for criteria a job does not state, no penalty for over-qualification, and
  `provider: 'deterministic'`. No AI provider is consulted yet.
- `src/types/matching.ts` now defines `MatchProvider`, `MatchCriterion`, `MatchBreakdown`,
  `MatchResult`, `MatchCandidateInput` and `MatchJobInput`; both inputs are documented in the
  contract so Ahmed can build against them.
- `scoreMatchSync` is the synchronous form used by server-rendered lists; `scoreMatch` keeps the
  fixed async signature. Both return the same result.
- The candidate dashboard's "Recommended jobs" card now renders real ranked roles with the two
  strongest reasons per match; the previous placeholder is gone.
- Breaking: no. The types are new and there is no existing consumer.

---

## 2026-11-29 — Contract created

- Created `API_CONTRACT.md` as the single source for the matching service interface, shared
  TypeScript types, visibility rules, error envelope and pagination convention.
- Nothing is implemented yet. Sections that describe behaviour not yet built are marked
  **PENDING**.
- Breaking: no. There is no existing consumer.

---

## Entry format

```text
## YYYY-MM-DD — short title

- What changed.
- Why.
- Breaking: yes/no. If yes, what the consumer must do.
```
