# API contract

**Status:** draft. The application is not built yet. Sections marked **PENDING** describe agreed
behaviour that does not exist in code. Nothing here is implemented until the code exists and is
tested.

This file is the single source of truth for:

- The matching service interface.
- Shared TypeScript types.
- Employer-to-candidate data visibility rules.
- The error envelope and pagination convention.

Ahmed codes against this file. Only Aamir edits it. Every change is logged in
[`docs/collaboration/CHANGELOG.md`](docs/collaboration/CHANGELOG.md).

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Database naming | `snake_case`, plural table names |
| API JSON naming | `camelCase` |
| Mapping | Done in the service layer. The database shape never leaks to the client |
| Dates | ISO 8601 UTC strings, e.g. `2026-11-29T14:30:00Z` |
| IDs | UUID v4 strings |
| Money | Integer minor units plus a `currency` ISO 4217 code. Never floats |
| Auth | Supabase session, httpOnly cookie. Authorization is always enforced server-side |
| Versioning | Path prefix `/api/v1` once the API exists |

### Error envelope

Every non-2xx response returns this shape and nothing else:

```ts
type ApiError = {
  error: {
    code: ApiErrorCode
    message: string          // safe to show a user; never contains internals or secrets
    details?: Record<string, string[]>  // field-level validation messages
    requestId?: string
  }
}
```

```ts
type ApiErrorCode =
  | 'VALIDATION_FAILED'    // 400
  | 'UNAUTHENTICATED'      // 401
  | 'FORBIDDEN'            // 403
  | 'NOT_FOUND'            // 404
  | 'CONFLICT'             // 409
  | 'RATE_LIMITED'         // 429
  | 'PROVIDER_UNAVAILABLE' // 503, AI provider down; caller may retry or use manual flow
  | 'INTERNAL'             // 500
```

`PROVIDER_UNAVAILABLE` is part of the contract, not an edge case: AI features must degrade to
deterministic behaviour rather than fail.

### Pagination

Offset pagination for all list endpoints.

```ts
type Paginated<T> = {
  items: T[]
  page: number       // 1-based
  pageSize: number   // default 20, max 100
  total: number
}
```

---

## 2. Shared types

These live in `src/types/` and are protected. Both developers import them. They must match this
document exactly; if they diverge, this document wins.

```ts
type UserRole = 'candidate' | 'employer' | 'admin'

type WorkArrangement = 'remote' | 'hybrid' | 'onsite'
type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'internship' | 'temporary'

type JobStatus = 'draft' | 'published' | 'closed' | 'archived'
type JobModerationStatus = 'pending' | 'approved' | 'flagged' | 'removed'

type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'offer'
  | 'hired'
  | 'rejected'
  | 'withdrawn'
```

Terminal statuses: `hired`, `rejected`, `withdrawn`. An application in a terminal status cannot
transition again, except `withdrawn` → nothing. Enforced in the database, not only in the UI.

```ts
type Application = {
  id: string
  jobId: string
  candidateId: string
  resumeId: string
  status: ApplicationStatus
  coverLetter: string | null
  submittedAt: string
  updatedAt: string
}
```

**PENDING** — `Application` is defined here but no table or endpoint exists yet. It is fixed now
so Ahmed can build the applicant tracking interface against it.

---

## 3. Matching service interface

The matching service is Aamir-owned. It lives in `src/lib/matching/`. Ahmed's AI talent discovery
screen **consumes** it and never re-implements scoring.

### Output shape

```ts
type MatchProvider = 'deterministic' | 'ai' | 'hybrid'

type MatchCriterion =
  | 'required_skills'
  | 'preferred_skills'
  | 'experience'
  | 'education'
  | 'location'
  | 'work_arrangement'
  | 'preferences'

type MatchBreakdown = {
  criterion: MatchCriterion
  score: number        // 0 to 1, this criterion's own score
  weight: number       // 0 to 1, sum of all weights is 1
  contribution: number // score * weight, 0 to 1
  explanation: string  // one plain sentence a recruiter can read
}

type MatchResult = {
  jobId: string
  candidateId: string
  score: number          // 0 to 100, rounded
  breakdown: MatchBreakdown[]
  provider: MatchProvider
  algorithmVersion: string  // e.g. 'det-v1'
  computedAt: string
}
```

### Weights

Initial values. Changing them is a contract change and is logged in the changelog.

| Criterion | Weight | Notes |
|---|---|---|
| `required_skills` | 0.35 | Coverage of the job's required skills |
| `experience` | 0.25 | Years relative to the job's requirement; over-qualification is not penalised |
| `preferred_skills` | 0.15 | Coverage of preferred skills |
| `work_arrangement` | 0.10 | Match between job arrangement and candidate preference |
| `location` | 0.10 | Only counts when the job is not remote |
| `education` | 0.05 | Only when the job states a requirement |
| `preferences` | — | Reserved. Weight redistributed to the criteria above until implemented |

Weights sum to 1.00. Criteria that do not apply to a job are excluded and the remaining weights
are renormalised, so a score is always comparable within the same job.

### Rules

- The service must return a result **without** an AI provider. Deterministic scoring is the
  baseline and always runs.
- An AI provider may adjust ranking or write explanations. It may not invent criteria, and its
  output is validated before use. If validation fails, the deterministic result is used and
  `provider` is `'deterministic'`.
- Protected attributes — age, gender, ethnicity, religion, disability, marital status, nationality
  — are never inputs. The function signature does not accept them.
- A score is a recommendation, not a judgement of a person. UI copy must say so.
- Never auto-reject on score. A low score changes ordering only.

### Interface

**IMPLEMENTED** — `src/lib/matching/score.ts`, deterministic baseline (`algorithmVersion`
`det-v1`). No AI provider is consulted yet, so `provider` is always `'deterministic'`.

```ts
function scoreMatch(
  candidate: MatchCandidateInput,
  job: MatchJobInput,
  options?: { provider?: MatchProvider }
): Promise<MatchResult>
```

`MatchCandidateInput` and `MatchJobInput` are defined in `src/types/matching.ts`:

```ts
type MatchCandidateInput = {
  id: string
  skills: { id: string; name?: string }[]
  yearsExperience: number | null
  location: string | null
  country: string | null
  preferredWorkArrangement: MatchWorkArrangement | null
  educationLevel?: string | null   // reserved; no job field states a requirement yet
}

type MatchJobInput = {
  id: string
  requiredSkills: { id: string; name?: string }[]
  preferredSkills: { id: string; name?: string }[]
  minExperienceYears: number | null
  location: string | null
  workArrangement: MatchWorkArrangement
  educationRequirement?: string | null   // reserved
}
```

Synchronous use is available as `scoreMatchSync` for server-rendered lists; both functions
produce the same result. `education` applies only when both sides state a value, and `location`
is excluded for remote roles.

---

## 4. Employer to candidate visibility

The most sensitive boundary in the product. These rules are enforced in the database with RLS
**and** re-checked in the service layer. Hiding a button is not authorization.

| Data | Candidate sees | Employer sees |
|---|---|---|
| Own profile | Everything | — |
| Candidate profile, general | — | Only candidates marked discoverable |
| Name, headline, skills, experience, education | — | Yes, for discoverable candidates |
| Email, phone | Own | Only after the candidate applied to that employer's job |
| CV file | Own | Only for applications to that employer's own jobs, via a short-lived signed URL |
| Application status | Own applications | Only applications to own jobs |
| Match score | Own matches against jobs | Only for own jobs |
| Interview details | Own interviews | Only interviews for own jobs |
| Another employer's jobs, applicants, or data | — | Never |

Additional rules:

- A candidate controls discoverability. Turning it off removes them from search and from talent
  discovery immediately.
- An employer can never list, search or infer candidates who are not discoverable and have not
  applied to them.
- CV files are never public. Access is a signed URL with a short expiry, issued after an
  authorization check.
- Admin access is separate and audited. It is not employer access with extra permissions.

---

## 5. Endpoints Ahmed consumes

**PENDING** — reserved paths. They do not exist yet. Listed so Ahmed's routes and fetch calls can
be written against fixed names instead of guesses. Each one is added here with its full request
and response shape before it is implemented.

| Path | Purpose |
|---|---|
| `GET /api/v1/employer/jobs` | List own jobs |
| `POST /api/v1/employer/jobs` | Create a job |
| `PATCH /api/v1/employer/jobs/:id` | Update own job |
| `GET /api/v1/employer/jobs/:id/applications` | Applications for own job |
| `PATCH /api/v1/employer/applications/:id/status` | Transition application status |
| `GET /api/v1/employer/candidates` | Discoverable candidate search |
| `GET /api/v1/employer/matches/:jobId` | Ranked matches for own job |
| `POST /api/v1/employer/interviews` | Schedule an interview |

Endpoints Ahmed creates himself live under `src/app/api/employer/**`. They must use the shared
authorization helpers in `src/lib/auth` and return the error envelope in section 1.

---

## 6. AI provider contract

**PENDING** — Aamir Phase 4.

- The provider is selected by environment configuration, never hardcoded.
- Every AI call returns structured JSON validated against a schema before it is used.
- Any provider failure, timeout or quota exhaustion falls back to deterministic behaviour and
  surfaces `PROVIDER_UNAVAILABLE` or the deterministic result, never a crash and never a fabricated
  answer.
- No paid provider is a hard dependency of the application.
