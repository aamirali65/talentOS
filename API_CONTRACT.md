# API contract

**Status: implemented and current.** Last reviewed 2026-12-27 against `main@ffd3a47` (task 5.8).
The application is built and live. This file is the single source of truth for:

- The interaction transport (Server Actions and the two route handlers) and their shapes.
- Shared TypeScript types.
- The matching service interface.
- Employer-to-candidate data visibility rules.
- The error envelope and pagination convention for any future JSON API.
- The AI provider contract.

The planned `/api/v1/**` REST endpoints were never built and are not used; the product reads with
Server Components and writes with Server Actions on the server, with Supabase RLS as the database
boundary. Every change to this file is logged in
[`docs/collaboration/CHANGELOG.md`](docs/collaboration/CHANGELOG.md).

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Database naming | `snake_case`, plural table names |
| Application JSON naming | `camelCase` in TypeScript; DB rows are mapped in the feature module that reads them |
| Transport | Server Components for reads; Server Actions (`"use server"`) for writes; two route handlers in section 5.2/5.3 |
| Dates | ISO 8601 UTC strings from the database, e.g. `2026-11-29T14:30:00Z`; formatted for display in `en-GB` UTC |
| IDs | UUID strings validated against a UUID pattern before querying |
| Money | Integer minor units plus a currency code; never floats |
| Auth | Supabase session in an httpOnly cookie; authorization is always enforced server-side |
| Versioning | No public REST API exists. If one is added, it uses the `/api/v1` prefix and this file is updated first |

### Server Action result shape

Every form action that returns a value uses the shared `FormState` from `src/lib/forms.ts`. Actions
that redirect (for example creating a job) never return a value; they call `redirect()` on success.

```ts
type FieldErrors = Record<string, string>

type FormState = {
  status: 'idle' | 'error' | 'notice'
  message?: string          // safe to show a user; never contains internals or secrets
  fieldErrors?: FieldErrors // field-level validation messages, keyed by form field
}
```

This is the action-level equivalent of the error envelope below. A failed authorization,
validation or database write returns `{ status: 'error', message, fieldErrors? }`; it does not
throw and does not leak the database error.

### JSON error envelope (future REST endpoints only)

If a JSON API is added, every non-2xx response returns this shape and nothing else:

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
  | 'PROVIDER_UNAVAILABLE' // 503, AI provider down; caller may retry or use the deterministic/manual flow
  | 'INTERNAL'             // 500
```

The two existing route handlers have their own documented shapes in section 5 and do not use this
envelope. `PROVIDER_UNAVAILABLE` remains the rule for AI: AI features degrade to deterministic
behaviour rather than fail.

### Pagination (future REST endpoints only)

Offset pagination is the agreed convention for list endpoints when a JSON API exists; list pages
today use URL query parameters and server-rendered rows.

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

`src/types/` is protected and Aamir-owned. It currently exports:

```ts
// src/types/index.ts
export const USER_ROLES = ['candidate', 'employer', 'admin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export type Profile = {
  id: string
  role: UserRole
  full_name: string | null
  email: string | null
  phone: string | null
  avatar_url: string | null
  is_suspended: boolean
  created_at: string
  updated_at: string
}
```

Matching types live in `src/types/matching.ts` and are listed in section 3.

### Domain values

These values are the database enums and the TypeScript unions used by the feature modules; the
database migration is the source of truth and the featured modules hold the typed constants:

```ts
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

Terminal application statuses: `hired`, `rejected`, `withdrawn`. A terminal application cannot
transition again. Enforced by the `applications_guard_status` database trigger and mirrored in
`src/features/employer/applications/status.ts`; the employer status action checks the same rule
before writing.

### Applications table (implemented)

The `applications` table exists in `supabase/migrations/20261129000001_initial_schema.sql`:

| Column | Type / rule |
|---|---|
| `id` | uuid primary key |
| `job_id` | uuid not null, references `jobs` |
| `candidate_profile_id` | uuid not null, references `candidate_profiles` |
| `resume_id` | uuid, references `resumes` (the selected CV version) |
| `status` | `application_status`, default `submitted` |
| `cover_letter` | text, nullable |
| `consent_given` | boolean not null default false; CHECK requires true |
| `submitted_at`, `updated_at` | timestamptz |

Unique `(job_id, candidate_profile_id)`: one application per candidate per job. Status changes
write an audit row through the applied `applications_audit_status` trigger.

---

## 3. Matching service interface

The matching service is Aamir-owned and lives in `src/lib/matching/score.ts`. Ahmed's talent
discovery screen consumes it and never re-implements scoring.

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
  weight: number       // 0 to 1, sum of applied weights is 1
  contribution: number // score * weight, 0 to 1
  explanation: string  // one plain sentence a recruiter can read
}

type MatchResult = {
  jobId: string
  candidateId: string
  score: number          // 0 to 100, rounded
  breakdown: MatchBreakdown[]
  provider: MatchProvider
  algorithmVersion: string  // 'det-v1'
  computedAt: string
}
```

### Weights

Changing them is a contract change and is logged in the changelog.

| Criterion | Weight | Notes |
|---|---|---|
| `required_skills` | 0.35 | Coverage of the job's required skills |
| `experience` | 0.25 | Years relative to the job's requirement; over-qualification is not penalised |
| `preferred_skills` | 0.15 | Coverage of preferred skills |
| `work_arrangement` | 0.10 | Match between job arrangement and candidate preference |
| `location` | 0.10 | Only counts when the job is not remote |
| `education` | 0.05 | Only when the job states a requirement |
| `preferences` | 0 | Reserved. Weight redistributed to the criteria above until implemented |

Weights sum to 1.00. Criteria that do not apply to a job are excluded and the remaining weights
are renormalised, so a score is always comparable within the same job.

### Rules

- The service returns a result **without** an AI provider. Deterministic scoring is the baseline
  and always runs.
- An AI provider may adjust ranking or write explanations. It may not invent criteria, and its
  output must be validated before use. If validation fails, the deterministic result is used and
  `provider` is `'deterministic'`. No AI provider is consulted by the matcher today, so `provider`
  is always `'deterministic'`.
- Protected attributes - age, gender, ethnicity, religion, disability, marital status, nationality
  - are never inputs. The function signature does not accept them.
- A score is a recommendation, not a judgement of a person. UI copy must say so.
- Never auto-reject on score. A low score changes ordering only.

### Interface (implemented)

`scoreMatch` (async) and `scoreMatchSync` (server-rendered lists) both return the same
`MatchResult`. `ALGORITHM_VERSION = 'det-v1'`, `CRITERION_WEIGHTS` is exported for tests.

```ts
function scoreMatch(
  candidate: MatchCandidateInput,
  job: MatchJobInput,
  options?: { provider?: MatchProvider }
): Promise<MatchResult>

function scoreMatchSync(
  candidate: MatchCandidateInput,
  job: MatchJobInput
): MatchResult
```

`MatchCandidateInput` and `MatchJobInput` are defined in `src/types/matching.ts`:

```ts
type MatchWorkArrangement = 'remote' | 'hybrid' | 'onsite'
type MatchSkill = { id: string; name?: string }

type MatchCandidateInput = {
  id: string
  skills: MatchSkill[]
  yearsExperience: number | null
  location: string | null
  country: string | null
  preferredWorkArrangement: MatchWorkArrangement | null
  educationLevel?: string | null   // reserved; no job field states a requirement yet
}

type MatchJobInput = {
  id: string
  requiredSkills: MatchSkill[]
  preferredSkills: MatchSkill[]
  minExperienceYears: number | null
  location: string | null
  workArrangement: MatchWorkArrangement
  educationRequirement?: string | null   // reserved
}
```

`education` applies only when both sides state a value, and `location` is excluded for remote
roles. Candidate recommendations (`src/features/candidate/recommendations/ranking.ts`) and
employer talent matches (`src/features/employer/matching/queries.ts`) both call this service.

---

## 4. Employer to candidate visibility

The most sensitive boundary in the product. These rules are enforced in the database with RLS
(and definer views/functions with explicit grants) and re-checked where a page or action scopes a
query. Hiding a button is not authorization.

| Data | Candidate sees | Employer sees |
|---|---|---|
| Own profile | Everything | - |
| Candidate profile, general | - | Only candidates marked discoverable, through `candidate_directory` |
| Name, headline, skills, experience, education | - | Discoverable candidates; skills through `candidate_skills_directory` |
| Email, phone | Own | Only after the candidate applied to that employer's job, through `candidate_contact(uuid)` |
| CV file | Own upload in the private `resumes` bucket | Never directly today: the applicant page shows "Provided" / "Not provided". The database helper `employer_resume_path(uuid)` exists for a future short-lived signed URL and returns null for any other company's application |
| Application status | Own applications | Only applications to own jobs |
| Match score | Own matches against jobs | Only for own jobs |
| Interview details | Own interviews | Only interviews for own jobs |
| Another employer's jobs, applicants, or data | - | Never |

Implementation objects (all applied in `supabase/migrations/`):

- `candidate_directory` view - discoverable, non-suspended candidates only.
- `candidate_skills_directory` view - skill rows for discoverable candidates, granted to
  `authenticated` for employers/admins only (`20261211130100_candidate_skills_directory.sql`).
- `candidate_contact(uuid)` security-definer function - returns `email`, `phone` only when the
  caller is an admin or an employer with an application from that candidate
  (`20261129000002_rls_policies.sql`).
- `employer_resume_path(uuid)` security-definer function - returns the candidate's CV path only
  for an application to the caller's own job, otherwise null
  (`20261211130000_employer_resume_path.sql`).
- Storage buckets: `resumes` private with storage RLS; `company_logos` public with size/MIME
  limits and company-scoped write policies (`20261210120000_company_logo_storage.sql`).

Additional rules:

- A candidate controls discoverability. Turning it off removes them from search and talent
  discovery immediately.
- An employer can never list, search or infer candidates who are not discoverable and have not
  applied to them.
- CV files are never public. The storage bucket is private; any future employer download must go
  through an authorization check and short-lived signed URL, not a public URL.
- Admin access is separate and audited. It is not employer access with extra permissions.

---

## 5. Endpoints and Server Actions

### 5.1 Transport

There are no `/api/v1/**` routes. Feature reads happen in Server Components with the signed-in
user's Supabase session (RLS applies). Writes happen through Server Actions. The only HTTP route
handlers are `/auth/callback` and `/api/health`.

### 5.2 `GET /auth/callback`

OAuth and email-link callback (`src/app/auth/callback/route.ts`). Not a JSON API.

| Query parameter | Purpose |
|---|---|
| `code` | PKCE authorization code, exchanged with `exchangeCodeForSession` |
| `token_hash` + `type` | Email OTP link; `type` is one of `signup`, `invite`, `magiclink`, `recovery`, `email_change`, `email`; verified with `verifyOtp` |
| `next` | Optional safe internal path to land on after the session exists |
| `role` | Optional `candidate` or `employer`, applied only to a Google signup profile created in the last two minutes |

Response: `307` redirect to the safe `next`, or to `landingPathFor` (role home / onboarding), on
success; `307` to `/login?error=link` when the code or token is missing, expired or invalid.

### 5.3 `GET /api/health`

Public liveness/readiness probe (`src/app/api/health/route.ts`). No secrets or variable names are
returned.

```json
// 200 when SUPABASE_SERVICE_ROLE_KEY and DATABASE_URL are set and the Supabase REST probe succeeds
{
  "status": "ok",
  "checks": { "app": { "status": "ok" }, "database": { "status": "ok" } }
}
```

```json
// 503 otherwise (missing optional keys, or the provider refused/unreachable)
{
  "status": "degraded",
  "checks": { "app": { "status": "ok" }, "database": { "status": "degraded" } }
}
```

### 5.4 Auth Server Actions (`src/features/auth/actions.ts`)

| Action | Form input | Result |
|---|---|---|
| `signUpAction` | email, password, full name, role (`candidate`/`employer`) | `FormState` or redirect to `/verify-email` / `/onboarding` |
| `signInAction` | email, password, optional `next` | redirects to safe `next` or role landing; errors return `FormState` |
| `signInWithGoogleAction` | `intent` (`login`/`signup`), optional `next` (login), `role` (signup) | redirects to Google via Supabase, or back to `/login` / `/signup` with `notice=google` |
| `signOutAction` | none | ends this browser's session locally (not other devices) and redirects to `/` |
| `requestPasswordResetAction` | email | `FormState` |
| `resendVerificationAction` | email | `FormState` |
| `updatePasswordAction` | new password fields | `FormState` / redirect |
| `onboarding-actions.ts` | role-specific onboarding fields | guarded by session, saves onboarding rows and redirects |

### 5.5 Employer Server Actions (Ahmed's modules)

All actions are `(previous: FormState, formData: FormData) => Promise<FormState>` unless noted;
they read the role/company from the session on the server, never from a hidden form field.

| Module | Actions |
|---|---|
| `src/features/employer/jobs/actions.ts` | `createJobAction` (redirects to `/employer/jobs` on success), `updateJobAction`, `saveJobSkillsAction`, `transitionJobStatusAction` |
| `src/features/employer/company/actions.ts` | `saveCompanyAction`, `submitVerificationAction` |
| `src/features/employer/applications/actions.ts` | `transitionApplicationAction` (`application_id`, `job_id`, `status`) |
| `src/features/employer/interviews/actions.ts` | `scheduleInterviewAction`, `cancelInterviewAction`, `rescheduleInterviewAction` |
| `src/features/employer/discovery/saved-actions.ts` | `saveCandidateAction`, `removeSavedCandidateAction` (`candidate_id`) |

Form field names and validation live in each feature's `validation.ts`; job status transitions
are enforced by both `status.ts` and the database trigger. A failed guard returns a `FormState`
error and never writes.

### 5.6 Candidate, notification and report Server Actions

| Module | Actions |
|---|---|
| `src/features/candidate/applications/actions.ts` | `applyToJobAction`, `withdrawApplicationAction` |
| `src/features/notifications/actions.ts` | `markNotificationReadAction`, `markAllNotificationsReadAction` |
| `src/features/reports/actions.ts` | `reportJobAction` |
| Profile/section modules | `actions.ts` per section (profile, cv, experience, education, skills, projects, certifications, saved-jobs, settings) |

`notifications` rows are written by the applied database trigger, not by client actions; the
candidate actions only mark them read.

---

## 6. AI provider contract

**Implemented** in `src/lib/ai/provider.ts` (Aamir Phase 4).

- The provider is selected by environment configuration, never hardcoded: `AI_PROVIDER=google` and
  `AI_API_KEY`; `AI_MODEL` defaults to `gemini-flash-lite-latest`. With no provider or key,
  `isAiConfigured()` is false and every caller uses the deterministic path.
- The single surface is `generateJson(prompt, schema): Promise<unknown | null>`: one Gemini
  `generateContent` request with a JSON response schema, a 20-second timeout and no retries. A
  failure, timeout, non-2xx response or malformed JSON returns `null`.
- The caller validates the returned JSON against its schema before use and falls back to the
  deterministic result; the UI never sees a crash or a fabricated answer.
- Contact fields are redacted from CV text before it is sent (`src/features/candidate/cv/redact.ts`,
  S-8). The key and CV text are never logged.
- CV parsing (`parse.ts`) is deterministic; `ai.ts`/`ai-draft.ts` enhance that draft and fall back
  to it. The matcher in section 3 does not call the AI provider.