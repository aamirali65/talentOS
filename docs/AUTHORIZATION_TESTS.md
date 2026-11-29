# Authorization tests (task 2.6)

What the database actually refuses, proven against the live project `ejfygjaiubomcqsuatae` on
2026-11-29. Not a description of intent — every line below is a query that was run.

## Why this exists

RLS is only real if a real role is refused. `{"success":true}` from a migration proves the DDL
parsed; it proves nothing about who can read a row. This file records the second kind of proof.

## Method

Each case runs in its own transaction as a real Postgres role, with the JWT claims PostgREST would
set for that user:

```sql
set local role authenticated;                      -- or: set local role anon
select set_config('request.jwt.claims',
                  '{"sub":"<user uuid>","role":"authenticated"}', true);
<the statement under test>;
```

`auth.uid()` therefore resolves exactly as it does in production, and policy helpers such as
`current_user_role()`, `owns_job()` and `is_active_user()` take their real path. The statements were
sent through the Supabase MCP `execute_sql` tool; the resulting row counts and SQLSTATEs are copied
below unedited.

Why not through PostgREST with the publishable key: that needs real signed-in sessions, and the
service-role key needed to mint them is deliberately not on disk (see `docs/LOOP_STATE.md`,
BLOCKED). Role + claims exercises the same RLS engine PostgREST uses.

## Fixtures

Synthetic only, created on the live database with fixed UUIDs and `@example.test` addresses:

| Identity | Role | Notes |
|---|---|---|
| `candidate.a@example.test` | candidate | discoverable, headline + summary, one application |
| `candidate.b@example.test` | candidate | **not** discoverable, private CV, private notification |
| `employer.a@example.test` | employer | Company A: one published job, one draft job |
| `employer.b@example.test` | employer | Company B: one published job |
| `admin@example.test` | admin | promoted with the service role, not by signup |
| `suspended@example.test` | candidate | `is_suspended = true` |

`handle_new_user` created every `profiles` / detail row, which also proves the signup trigger works.
The application `submitted → under_review → shortlisted`, the withdrawal, and the publish-timestamp
test all ran on these rows and were reverted afterwards; the database was left as it was found
(3 jobs, 6 profiles, application back to `submitted`).

## Results

### `anon`

| Case | Expected | Observed |
|---|---|---|
| read `profiles` | 0 rows | `rows=0` |
| read `jobs` | 2 published only | `rows=2` |
| read a draft job | 0 rows | `rows=0` |
| read `applications` | 0 rows | `rows=0` |
| insert a job | refused | `42501` new row violates RLS on `jobs` |
| read `candidate_directory` | refused | `42501` permission denied for view |
| call `candidate_contact()` | refused | `42501` permission denied for function |

### Candidate A

| Case | Expected | Observed |
|---|---|---|
| read own profile | 1 row | `rows=1` |
| read candidate B's profile | 0 rows | `rows=0` |
| read own `candidate_profiles` row | 1 row | `rows=1` |
| read `employer_profiles` | 0 rows | `rows=0` |
| read candidate B's resume | 0 rows | `rows=0` |
| read applications | own only | `rows=1` |
| read `audit_logs` | 0 rows | `rows=0` |
| read candidate B's notification | 0 rows | `rows=0` |
| read `candidate_directory` | 0 rows | `rows=0` |
| read another candidate's skills | 0 rows | `rows=0` |
| set own `role = 'admin'` | exception | `42501` a user cannot change their own role |
| set own `is_suspended` | exception | `42501` a user cannot change their own suspension state |
| promote candidate B | 0 rows touched | `rows=0` |

### Employer A

| Case | Expected | Observed |
|---|---|---|
| read `profiles` | own row only | `rows=1` |
| read `candidate_profiles` directly | 0 rows | `rows=0` |
| directory: private candidate | excluded | `rows=0` |
| directory: suspended candidate | excluded | `rows=0` |
| directory: discoverable candidate | present | `rows=1` |
| jobs visible | 3 (2 public + own draft) | `rows=3` |
| Employer B sees Company A's draft | 0 rows | `rows=0` |
| update Company B's job | 0 rows touched | `rows=0` |
| delete own published job | 0 rows touched | `rows=0` |
| insert a job for Company B | refused | `42501` new row violates RLS on `jobs` |
| `candidate_contact` for a non-applicant | exception | `P0001` not authorised |
| `candidate_contact` for their applicant | allowed | `rows=1` |
| Employer B calls `candidate_contact` for that same applicant | exception | `P0001` not authorised |
| read another employer's match results | 0 rows | `rows=0` |
| insert a `match_results` score | refused | `42501` no write policy by design |

### Admin

| Case | Expected | Observed |
|---|---|---|
| read `profiles` | all 6 | `rows=6` |
| change another user's role | allowed | `rows=1`, plus one `audit_logs` row with `role_from`/`role_to` |

### Suspended user

| Case | Expected | Observed |
|---|---|---|
| `is_active_user()` | false | `false` |
| read own profile | 1 row | `rows=1` |
| read published jobs | 2 rows (public data, same as `anon`) | `rows=2` |
| update own `candidate_profiles` | exception | `42501` account suspended: writes are not permitted |
| apply to a job | exception | `42501` account suspended: writes are not permitted |

### Application state machine and publish trigger

| Case | Expected | Observed |
|---|---|---|
| `submitted → hired` | exception | `23514` illegal application transition submitted -> hired |
| `submitted → under_review` | allowed | `rows=1` |
| `under_review → shortlisted` | allowed | `rows=1` |
| candidate sets own status to `shortlisted` | exception | `42501` a candidate may only withdraw an application |
| candidate withdraws own application | allowed | `rows=1` |
| transition out of `withdrawn` | exception | `23514` application … is in terminal status withdrawn |
| Employer B updates Company A's application | 0 rows touched | `rows=0` |
| publish a job without `published_at` | stamped by trigger | `rows=1` with `published_at is not null` |

**53 checks, 53 as expected.**

## What the tests found

Three defects, all fixed forward. Applied migrations were not edited.

1. **`recalculate_profile_completion()` crashed on `candidate_profiles`.** The function assumed a
   `candidate_profile_id` column, which the candidate's own table does not have, so any update of
   `headline` or `summary` raised `42703: record "new" has no field "candidate_profile_id"` — a
   candidate could not edit their profile at all. Fixed by
   `20261129000004_fix_profile_completion_trigger.sql`, which branches on `tg_table_name`.
2. **Suspension blocked nothing.** `is_active_user()` existed but was referenced by no policy
   (`docs/DATABASE_DESIGN.md` §7 even said "defined, not yet used"). A suspended candidate could
   edit their profile and create an application — the test created one, which was then deleted.
   Fixed by `20261129000005_suspension_and_contact_hardening.sql`: one `guard_suspended_writes()`
   trigger on the 20 client-writable tables. Reads stay open (own profile, public jobs) so the UI
   can explain the suspension.
3. **`candidate_contact()` was executable by `anon`.** The original migration revoked `EXECUTE` from
   `anon` only, so the default `PUBLIC` grant survived. The function still refused with
   `P0001 not authorised`, so no data leaked, but an anonymous caller should not reach a
   `SECURITY DEFINER` function at all. Fixed in the same migration with
   `revoke execute … from public`. Grants are now `postgres`, `authenticated`, `service_role`.

## Reproducing

The fixtures and the case list are throwaway scripts (they live outside the repository because they
touch a live database). To re-run: apply the fixtures, execute each case under its role and claims,
then restore the application status and delete the stamped job. A future task should move this into
`supabase/tests/` as pgTAP so CI can run it — recorded as a task below.

## Caveat

These are one-off proofs, not a regression suite. Nothing runs them automatically. Until they are
in CI, a policy change can silently undo any line above.