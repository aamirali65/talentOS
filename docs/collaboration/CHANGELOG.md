# Contract changelog

Every change to [`API_CONTRACT.md`](../../API_CONTRACT.md), the shared types, the matching
service interface, or the employer-to-candidate visibility rules is logged here.

Newest first. Only Aamir appends.

A change is **breaking** if it renames or removes a field, narrows a type, changes a status
value, or alters what data a role can see. Breaking changes need a request from Ahmed first, or
an explicit notice from Aamir with a migration path.

---

## 2026-12-27 - Contract marked implemented; transports, endpoints and visibility documented as built

- Status changed from draft to implemented and current. The application reads in Server Components
  and writes through Server Actions; the planned `/api/v1/**` REST paths in section 5 were never
  built, are withdrawn from the contract, and are replaced by the actual route handlers
  (`GET /auth/callback`, `GET /api/health`) and the Server Action modules with their shared
  `FormState` result shape.
- Shared types section now lists what `src/types/` actually exports (`USER_ROLES`, `UserRole`,
  `Profile` and the matching types) and documents the implemented `applications` table, its
  consent constraint, unique application rule and terminal statuses.
- Matching section notes both `scoreMatch` and `scoreMatchSync` are implemented and that no AI
  provider is consulted by the matcher today.
- Employer-to-candidate visibility section lists the applied enforcement objects
  (`candidate_directory`, `candidate_skills_directory`, `candidate_contact`,
  `employer_resume_path`, the `resumes` and `company_logos` buckets) and states honestly that
  the employer CV view currently shows Provided/Not provided while the resume-path helper is ready
  for a future signed URL.
- AI provider section records the implemented `generateJson` contract: Google Gemini selected by
  environment, 20 s timeout, no retries, `null` fallback to deterministic code, CV redaction.
- Breaking: no. No code signature, type or visibility rule changed; the withdrawn REST paths never
  existed and consumers already use the documented Server Actions.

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
