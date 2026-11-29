# TalentOS — Database design

**Status: drafted, not applied.** The schema exists as SQL under `supabase/migrations/`. None of it
has been executed against PostgreSQL, so nothing here has been proven by a running database. Task
2.6 must confirm every claim below with real queries before any of it is called working.

Sources, in priority order:

1. `docs/MASTER_SPEC.md` §11 — the 26 suggested tables and the security rules.
2. `API_CONTRACT.md` §4 — the employer-to-candidate visibility rules that RLS must enforce.
3. `AGENTS.md` — AI never auto-rejects, never applies without consent, never uses protected
   attributes.

This document describes the SQL as written. Where the SQL and this document disagree, the SQL is
the bug and should be fixed forward with a new migration.

---

## 1. Conventions

| Rule | Why |
|---|---|
| `snake_case`, plural table names | Matches PostgREST and Supabase conventions; no quoting needed. |
| `uuid` primary keys, `gen_random_uuid()` | Non-guessable IDs in URLs; no sequence leakage. |
| `timestamptz` for every timestamp | Stored in UTC; rendered in the viewer's zone. |
| `created_at` / `updated_at` on mutable tables | `updated_at` is maintained by trigger, never by the client. |
| Enumerated types for closed sets | A typo becomes a database error, not a silent string. |
| `on delete cascade` down the ownership tree | Deleting a profile removes its candidate record; deleting a job removes its applications. |
| `on delete set null` for attribution | Deleting an admin must not delete the audit trail they created. |
| Applied migrations are immutable | Fix forward. Never edit a migration that has run. |

Every table has Row Level Security enabled. There is no exception and no "temporary" table.

---

## 2. Entity relationship diagram

Core ownership chain: `auth.users → profiles → {candidate_profiles | employer_profiles} → …`

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "one row per user"
    PROFILES ||--o| CANDIDATE_PROFILES : "if candidate"
    PROFILES ||--o| EMPLOYER_PROFILES : "if employer"

    INDUSTRIES ||--o{ COMPANIES : "classifies"
    PROFILES ||--o{ COMPANIES : "created_by"
    COMPANIES ||--o{ COMPANY_VERIFICATIONS : "verified by"
    COMPANIES ||--o{ EMPLOYER_PROFILES : "employs"
    COMPANIES ||--o{ JOBS : "posts"

    CANDIDATE_PROFILES ||--o{ CANDIDATE_SKILLS : "has"
    SKILLS ||--o{ CANDIDATE_SKILLS : "referenced by"
    CANDIDATE_PROFILES ||--o{ WORK_EXPERIENCE : "has"
    CANDIDATE_PROFILES ||--o{ EDUCATION : "has"
    CANDIDATE_PROFILES ||--o{ PROJECTS : "has"
    CANDIDATE_PROFILES ||--o{ CERTIFICATIONS : "has"
    CANDIDATE_PROFILES ||--o{ RESUMES : "uploads"

    RESUMES ||--o{ RESUME_ANALYSES : "analysed by"

    JOB_CATEGORIES ||--o{ JOBS : "classifies"
    JOBS ||--o{ JOB_SKILLS : "requires"
    SKILLS ||--o{ JOB_SKILLS : "referenced by"

    CANDIDATE_PROFILES ||--o{ APPLICATIONS : "submits"
    JOBS ||--o{ APPLICATIONS : "receives"
    RESUMES ||--o{ APPLICATIONS : "attached to"

    APPLICATIONS ||--o{ INTERVIEWS : "schedules"

    CANDIDATE_PROFILES ||--o{ SAVED_JOBS : "saves"
    JOBS ||--o{ SAVED_JOBS : "saved as"
    EMPLOYER_PROFILES ||--o{ SAVED_CANDIDATES : "saves"
    CANDIDATE_PROFILES ||--o{ SAVED_CANDIDATES : "saved as"

    PROFILES ||--o{ NOTIFICATIONS : "receives"

    JOBS ||--o{ MATCH_RESULTS : "scored against"
    CANDIDATE_PROFILES ||--o{ MATCH_RESULTS : "scored for"

    PROFILES ||--o{ REPORTS : "files"
    PROFILES ||--o{ AUDIT_LOGS : "acted"
    PROFILES ||--o{ ADMIN_ACTIONS : "performed"
```

Three references are **polymorphic and deliberately not foreign keys**, because the target table
varies per row: `reports.entity_type/entity_id`, `audit_logs.entity_type/entity_id`,
`admin_actions.target_type/target_id`. Integrity for these is enforced in application code, and the
trade-off is recorded in §9.

---

## 3. Enumerated types

| Type | Values |
|---|---|
| `user_role` | `candidate`, `employer`, `admin` |
| `work_arrangement` | `remote`, `hybrid`, `onsite` |
| `employment_type` | `full_time`, `part_time`, `contract`, `internship`, `temporary` |
| `job_status` | `draft`, `published`, `closed`, `archived` |
| `job_moderation_status` | `pending`, `approved`, `flagged`, `removed` |
| `application_status` | `submitted`, `under_review`, `shortlisted`, `interview`, `offer`, `hired`, `rejected`, `withdrawn` |
| `verification_status` | `unverified`, `pending`, `verified`, `rejected` |
| `interview_status` | `scheduled`, `completed`, `cancelled`, `no_show` |
| `match_provider` | `deterministic`, `ai`, `hybrid` |
| `analysis_status` | `pending`, `reviewed`, `applied`, `failed` |

Enums are additive-only in practice: adding a value is safe, removing one is a migration that
rewrites every dependent row. Treat the value lists as public API once Phase 5 ships.

---

## 4. Tables

### 4.1 Identity

**`profiles`** — one row per `auth.users` row, created by trigger, never by the client.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | `references auth.users(id) on delete cascade` |
| `role` | `user_role` | `not null default 'candidate'` — the only authoritative role record |
| `full_name`, `email`, `phone`, `avatar_url` | text | `email`/`phone` are private; see §6 |
| `is_suspended` | boolean | `not null default false` |
| `created_at`, `updated_at` | timestamptz | `updated_at` by trigger |

Index: `profiles_role_idx (role)`.

The role lives here and nowhere else. It is never read from a cookie, a JWT claim or the client.
`guard_profile_changes` (§7) rejects any attempt to change `role` or `is_suspended` unless the
caller is an admin.

**`candidate_profiles`** — 1:1 with a candidate's `profiles` row.

Keys: `id` PK, `profile_id` unique FK → `profiles`.
Constraints: `years_experience >= 0`; `expected_salary_min/max >= 0`; `candidate_salary_range`
(max is null or min is null or max >= min); `profile_completion between 0 and 100`.
Index: partial `candidate_profiles_discoverable_idx (is_discoverable) where is_discoverable` — the
employer search path only ever asks for discoverable rows.

`is_discoverable` is the candidate's opt-in to employer search. It defaults to `true`; a candidate
can turn it off and immediately disappears from `candidate_directory`.

**`employer_profiles`** — 1:1 with an employer's `profiles` row.
Keys: `id` PK, `profile_id` unique FK, `company_id` FK → `companies` (`set null`).
Index: `employer_profiles_company_idx (company_id)`.

`company_id` is nullable so an employer can exist before creating a company. Every ownership check
(`owns_company`, `owns_job`) therefore returns false until they are attached to one.

### 4.2 Companies

**`companies`** — keys: `id` PK, `slug` unique. `industry_id` FK (`set null`), `created_by` FK
(`set null`). `verification_status` defaults `unverified`.
Index: `companies_industry_idx (industry_id)`.

**`company_verifications`** — an audit of each verification attempt rather than a mutable flag, so
the history survives a reversal. Keys: `id` PK; `company_id`, `submitted_by` FKs (`cascade`);
`reviewed_by` FK (`set null`).
Index: `company_verifications_company_idx (company_id)`.

### 4.3 Candidate detail

Five tables share the same shape: `id` PK, `candidate_profile_id` FK (`cascade`), an index on that
column, and the same RLS pair (§6).

| Table | Notable constraints |
|---|---|
| `candidate_skills` | `unique (candidate_profile_id, skill_id)`; `proficiency between 1 and 5`; `years_experience >= 0` |
| `work_experience` | `work_experience_dates` (end >= start); `work_experience_current` (`not is_current or end_date is null`) |
| `education` | `education_dates` (end >= start when both present) |
| `projects` | none beyond FKs |
| `certifications` | none beyond FKs |

`candidate_skills` also has `candidate_skills_skill_idx (skill_id)` for the reverse lookup
"who has skill X", which is the employer search direction.

### 4.4 Resumes

**`resumes`** — metadata only; the file itself lives in Supabase Storage.

Keys: `id` PK; `candidate_profile_id` FK (`cascade`); `unique (candidate_profile_id, version)`.
Constraints: `mime_type` restricted to `application/pdf` or the DOCX type; `file_size_bytes > 0`;
`version > 0`.
Indexes: `resumes_candidate_idx (candidate_profile_id)`; partial unique
`resumes_one_primary_idx (candidate_profile_id) where is_primary` — at most one primary CV.

The MIME allow-list is a database constraint, not only an upload-form check, because a client can
call PostgREST directly.

**`resume_analyses`** — one row per extraction attempt, keeping `raw_extraction` (what the model
returned) separate from `reviewed_data` (what the candidate approved).

Keys: `id` PK, `resume_id` FK (`cascade`). `provider` defaults `deterministic`; `status` defaults
`pending`. Index: `resume_analyses_resume_idx (resume_id)`.

Separating raw from reviewed is what makes task 4.5 possible: applying reviewed data never has to
re-run the model, and the original extraction stays auditable.

### 4.5 Jobs

**`jobs`** — keys: `id` PK; `company_id` FK (`cascade`); `created_by` FK (`cascade`);
`category_id` FK (`set null`).
Constraints: `jobs_salary_range`; `jobs_published_has_timestamp` (a published job must have
`published_at`).
Indexes: `jobs_company_idx`, `jobs_status_idx`, `jobs_arrangement_idx`, and partial
`jobs_published_idx (published_at desc) where status = 'published'` for the public listing.

`jobs_published_has_timestamp` works together with `stamp_job_published_at` (§7): the trigger sets
`published_at` before the constraint is evaluated, so a client cannot publish without a timestamp
and cannot forge one either.

**`job_skills`** — composite PK `(job_id, skill_id)`, both FKs (`cascade`).
`is_required` defaults true; `weight numeric(3,2)` defaults `1.00` with `weight > 0 and weight <= 1`.
Index: `job_skills_skill_idx (skill_id)`.

`weight` is what the matching service reads for deterministic scoring; it is constrained to the
range the scorer expects so an out-of-range weight cannot silently distort a score.

### 4.6 Applications

**`applications`** — keys: `id` PK; `job_id` FK (`cascade`); `candidate_profile_id` FK (`cascade`);
`resume_id` FK (`set null`).
Constraints: `unique (job_id, candidate_profile_id)` — one application per job per candidate;
`applications_consent_required check (consent_given)`.
Indexes: `applications_job_idx`, `applications_candidate_idx`, `applications_status_idx`.

The consent check is a database constraint on purpose. AI never applies on a candidate's behalf,
so "the candidate consented" is a stored fact, not a checkbox the server trusts.

`resume_id` is `set null` rather than `cascade`: deleting a CV must not delete the application
record that proves the candidate applied.

**`saved_jobs`** — composite PK `(candidate_profile_id, job_id)`, both `cascade`.
**`saved_candidates`** — composite PK `(employer_profile_id, candidate_profile_id)`, both
`cascade`.

Join tables use composite primary keys instead of surrogate ids; there is no meaningful identity
for "this candidate saved this job" beyond the pair.

### 4.7 Interviews

**`interviews`** — key: `id` PK; `application_id` FK (`cascade`); `created_by` FK (`set null`).
Constraints: `duration_minutes between 15 and 480`; `mode in ('video','phone','onsite')`.
Indexes: `interviews_application_idx`, `interviews_scheduled_idx (scheduled_at)`.

### 4.8 Notifications

**`notifications`** — `profile_id` FK (`cascade`), `type`, `title`, `body`, `link`, `read_at`.
Indexes: `notifications_profile_idx (profile_id, created_at desc)` for the inbox;
partial `notifications_unread_idx (profile_id) where read_at is null` for the badge count.

### 4.9 Matching

**`match_results`** — one cached row per `(job_id, candidate_profile_id)`, enforced by a unique
constraint.
Keys: `id` PK; both FKs `cascade`. `score numeric(5,2)` with `0 <= score <= 100`;
`breakdown jsonb` default `[]`; `provider` default `deterministic`; `algorithm_version` **not
null**; `computed_at`.
Indexes: `match_results_job_score_idx (job_id, score desc)` for "best candidates for this job";
`match_results_candidate_idx` for "best jobs for this candidate".

`algorithm_version` is required so a score can always be traced to the code that produced it. A
score with no version is not a result, it is a rumour.

There is **no insert, update or delete policy** on this table. Only the service role writes match
results. A client must never be able to invent a score, and the absence of a write policy is the
enforcement.

### 4.10 Administration

**`reports`** — `reporter_id` FK (`set null`); `entity_type` restricted to `job`, `profile`,
`company`, `application`; `status` restricted to `open`, `reviewing`, `resolved`, `dismissed`;
`resolved_by` FK (`set null`). Index: `reports_status_idx`.

**`audit_logs`** — `actor_id` FK (`set null`), `action`, `entity_type`, `entity_id`, `metadata
jsonb`. Indexes: `(entity_type, entity_id)`, `(actor_id)`, `(created_at desc)`.

**`admin_actions`** — `admin_id` FK (`cascade`), `action`, `target_type`, `target_id`, `reason`.
Index: `admin_actions_admin_idx`.

`audit_logs.actor_id` is `set null` so that deleting a staff account anonymises their actions
without erasing them. `admin_actions.admin_id` is `cascade` because an admin action record is
meaningless without its actor — but that means admin accounts should be suspended, not deleted.

---

## 5. Lookup tables

`industries`, `job_categories` and `skills` are reference data: `id` PK, `name` unique, `slug`
unique (`skills` has `category` instead of `slug`). Readable by everyone including `anon`;
writable by admins only.

---

## 6. Row Level Security

RLS is enabled on all 26 tables. Policy count: **61** — 51 explicit, plus 10 generated by a `do $$`
loop that gives the five candidate-detail tables an identical owner/admin pair.

Permission checks live in `SECURITY DEFINER` functions (§7) so a policy on `profiles` can read
`profiles` without recursing into its own policy.

### 6.1 Matrix

Legend: ✅ allowed · ❌ no policy (denied) · ⚠️ conditional

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | own row, or admin | ❌ trigger only | own row | ❌ |
| `candidate_profiles` | own, or admin | own | own | ❌ |
| `employer_profiles` | own, or admin | own | own | ❌ |
| `companies` | public if it has a published job; owner; admin | employer, `created_by = self` | owner | ❌ |
| `company_verifications` | owner of company, admin | owner, forced `status = 'pending'` | ❌ | ❌ |
| `candidate_skills`, `work_experience`, `education`, `projects`, `certifications` | owner, admin | owner | owner | owner |
| `resumes` | owner, admin | owner | owner | owner |
| `resume_analyses` | owner of the resume, admin | owner of the resume | owner of the resume | owner of the resume |
| `jobs` | published + (approved or pending); owner; admin | employer who owns the company | owner | owner, **draft only** |
| `job_skills` | same visibility as the parent job | owner of the job | owner of the job | owner of the job |
| `applications` | candidate (own), employer (own job), admin | candidate, consent given, job published+approved | candidate → `withdrawn` only; employer → own job | ❌ |
| `saved_jobs` | owner | owner | owner | owner |
| `saved_candidates` | owner | owner | owner | owner |
| `interviews` | candidate on the application, employer on the job, admin | employer on the job | employer on the job | employer on the job |
| `notifications` | recipient | ❌ service role only | recipient (mark read) | ❌ |
| `match_results` | candidate, employer on the job, admin | ❌ | ❌ | ❌ |
| `reports` | admin | any authenticated, `reporter_id = self` | ❌ | ❌ |
| `audit_logs` | admin | ❌ trigger/service only | ❌ | ❌ |
| `admin_actions` | admin | ❌ | ❌ | ❌ |
| `industries`, `job_categories`, `skills` | everyone | admin | admin | admin |

### 6.2 Why the gaps are deliberate

- **No DELETE on `profiles`.** Account deletion is a service-role operation that must also remove
  storage objects. A client-side delete would orphan files.
- **No DELETE on `applications`.** Withdrawal is a status (`withdrawn`), not a deletion. An employer
  must not be able to make an application disappear.
- **No write policy on `match_results`.** Scores come from the matching service only.
- **`jobs` DELETE restricted to drafts.** A published job that received applications must be
  `closed`/`archived`, never deleted, or its applications cascade away with it.
- **`company_verifications` insert forces `status = 'pending'`.** An employer cannot submit a
  verification that is already `verified`.

### 6.3 Column secrecy

RLS is row-level only, so two things need more than a policy:

1. **`candidate_directory`** (a view, §6.4) exposes a safe column set for discoverable candidates.
2. **`candidate_contact(candidate_profile_id)`** returns `email` and `phone` and raises an
   exception unless the caller is an admin, or an employer who has received an application from
   that candidate. Contact details are not reachable any other way.

Employers never select from `profiles` or `candidate_profiles` directly. That is the whole point of
the view and the function.

### 6.4 The `candidate_directory` view

```sql
create view public.candidate_directory
with (security_invoker = false) as
select cp.id as candidate_profile_id, cp.headline, cp.summary, cp.location, cp.country,
       cp.years_experience, cp.preferred_work_arrangement, cp.profile_completion, cp.updated_at
from public.candidate_profiles cp
join public.profiles p on p.id = cp.profile_id
where cp.is_discoverable
  and not p.is_suspended
  and (public.current_user_role() = 'employer' or public.is_admin());
```

`security_invoker = false` is required: the view must read past RLS on two tables whose rows a
non-owner cannot see. Because the view bypasses RLS, the `WHERE` clause carries the **entire**
access rule — discoverable, not suspended, and the caller is an employer or admin. Candidates and
`anon` get nothing. `anon` is also revoked at the grant level.

This is the one place in the schema where a `security definer`-style bypass is intentional, and it
is the first thing to re-test in task 2.6.

---

## 7. Functions

| Function | Kind | Purpose |
|---|---|---|
| `current_user_role()` | stable, definer | The caller's role, read without recursing into `profiles` RLS. |
| `is_admin()` | stable, definer | True for a non-suspended admin. |
| `is_active_user()` | stable, definer | True for any non-suspended user. Used by `guard_suspended_writes()` since 20261129000005. |
| `current_candidate_profile_id()` | stable, definer | The caller's `candidate_profiles.id`, or null. |
| `current_employer_profile_id()` | stable, definer | The caller's `employer_profiles.id`, or null. |
| `owns_company(uuid)` | stable, definer | The caller is attached to that company. |
| `owns_job(uuid)` | stable, definer | The caller's company owns that job. |
| `applied_to_company(uuid, uuid)` | stable, definer | A candidate has applied to one of a company's jobs. Defined, not yet used. |
| `candidate_contact(uuid)` | stable, definer | `email`/`phone`, gated by admin-or-applicant-employer. |
| `touch_updated_at()` | trigger | Sets `updated_at := now()`. |
| `handle_new_user()` | trigger, definer | Creates `profiles` + the matching detail row on signup. |
| `guard_profile_changes()` | trigger, definer | Blocks self-promotion and self-unsuspension. |
| `guard_suspended_writes()` | trigger, definer | Rejects insert/update/delete from a suspended account. |
| `guard_application_status()` | trigger, definer | Enforces the application state machine. |
| `stamp_job_published_at()` | trigger | Stamps `published_at` on publish. |
| `audit_profile_admin_changes()` | trigger, definer | Writes an `audit_logs` row on role/suspension change. |
| `recalculate_profile_completion()` | trigger, definer | Recomputes `profile_completion` from real data. |

All `SECURITY DEFINER` functions pin `search_path = public`. Without that, a caller could shadow a
function name and hijack the definer's privileges.

---

## 8. Triggers

**37 triggers in total:** 17 from the first three migrations (14 written explicitly, plus 3
`_recalc_completion` triggers generated by a `do $$` loop over `candidate_skills`,
`work_experience` and `education`), plus the 20 `{table}_guard_suspended` triggers added by
`20261129000005` for the suspension guard.

| Trigger | Table | Timing | Effect |
|---|---|---|---|
| `on_auth_user_created` | `auth.users` | after insert | Provisions `profiles` + `candidate_profiles`/`employer_profiles` |
| `profiles_guard_changes` | `profiles` | before update | Rejects role/suspension self-change |
| `profiles_audit_admin` | `profiles` | after update | Audit row on privileged change |
| `applications_guard_status` | `applications` | before update of status | Legal transitions only |
| `jobs_stamp_published` | `jobs` | before insert/update of status | Sets `published_at` |
| `candidate_profiles_recalc_completion` | `candidate_profiles` | after update of headline, summary | Recompute completion |
| `{candidate_skills,work_experience,education}_recalc_completion` | those tables | after insert/delete | Recompute completion |
| `{20 tables}_guard_suspended` | every client-writable table | before insert/update/delete | Rejects writes from a suspended account |
| `{profiles,companies,candidate_profiles,employer_profiles,resume_analyses,jobs,applications,interviews}_touch` | those tables | before update | Maintain `updated_at` |

### 8.1 Signup provisioning

`handle_new_user` reads `raw_user_meta_data->>'role'`, coerces anything other than `candidate` or
`employer` to `candidate`, inserts the profile and the matching detail row. **An admin can never be
created by signing up.** Admin promotion is a service-role or admin action.

### 8.2 Application state machine

Legal employer transitions, one step at a time:

```
submitted → under_review | rejected
under_review → shortlisted | rejected
shortlisted → interview | rejected
interview → offer | rejected
offer → hired | rejected
```

Candidates may only move their own application to `withdrawn`. Terminal states (`hired`,
`rejected`, `withdrawn`) accept no further transition. Service-role writes (`auth.uid() is null`)
bypass the check so data repair remains possible.

### 8.3 Profile completion

Completion is derived, never hand-maintained: 20 points each for headline, summary, at least one
skill, at least one work-experience row, at least one education row. A candidate cannot set their
own percentage to 100.

---

## 9. Known gaps and trade-offs

Recorded here rather than discovered later:

1. **Applied, and proven.** All 26 tables exist in `ejfygjaiubomcqsuatae`, RLS is on for every one,
   and 53 authorization checks passed (`docs/AUTHORIZATION_TESTS.md`). Five migrations are applied:
   three original plus two fix-forwards.
2. **Polymorphic references are unenforced.** `reports.entity_id`, `audit_logs.entity_id` and
   `admin_actions.target_id` can point at rows that do not exist. Postgres cannot express this
   without three nullable FK columns per table. Accepted for now.
3. **No full-text search.** Job search (task 5.2) will need a `tsvector` column plus a GIN index on
   `jobs`; `ilike` will not scale. Not added yet because the query shape is not fixed.
4. **No storage buckets.** `resumes.file_path` and `company_verifications.document_path` are
   pointers only. Buckets, size limits and per-object policies belong to task 4.1.
5. **`applied_to_company` is still unused.** `is_active_user` is now wired (suspension guard);
   `applied_to_company` remains uncalled — wire it up or delete it before the gate.
6. **`candidate_directory` is the one RLS bypass.** It is deliberate and constrained, but it is
   also the highest-risk object in the schema. Test it first in task 2.6.
7. **No rate limiting or abuse controls at the database layer.** Those belong to `docs/SECURITY.md`
   (task 0.7) and the API layer.
8. **`admin_actions.admin_id` cascades.** Deleting an admin erases their action history. Prefer
   suspension. Revisit if an admin-deletion flow is ever built.
9. **Enum values are effectively API.** Changing them after Phase 5 requires a data migration.

---

## 10. What Phase 2 must prove

Task 2.6 is not "run the migration". It is "prove the schema refuses the wrong caller":

- A candidate reading another candidate's `candidate_profiles` row gets zero rows.
- A candidate updating `profiles.role` to `admin` gets an exception.
- An employer reading `resumes` directly gets zero rows.
- An employer calling `candidate_contact` for a candidate who never applied gets an exception.
- An employer reading an application for another company's job gets zero rows.
- `anon` reading `jobs` sees only published, approved jobs.
- `anon` reading `candidate_directory` gets zero rows.
- Publishing a job without `published_at` succeeds and the trigger stamps it.
- `submitted → hired` is rejected; `submitted → under_review → shortlisted` succeeds.
- A terminal application cannot transition again.

Each of these is a query with an expected result, run against the real database, recorded in the
verification log. Until that exists, this document describes an intention, not a working system.
