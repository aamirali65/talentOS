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
| R-001 | aamir | ahmed | The employer route group has no server-side role guard. `src/app/(candidate)/layout.tsx` and `src/app/(admin)/layout.tsx` now call `requireRoleForCurrentUser` (task 2.4, commit `pending`); yours is the only group left open, and `src/app/(employer)/**` is your path so Aamir will not edit it. Hiding a link is not authorization | In `src/app/(employer)/layout.tsx`, make the component `async` and add, before rendering: `const result = await requireRoleForCurrentUser(["employer"]);` then `if (!result.allowed) redirect(result.reason === "unauthenticated" ? "/login" : "/");`. Import from `@/lib/auth/roles` and `next/navigation`. Signature: `requireRoleForCurrentUser(allowedRoles: readonly UserRole[]) => Promise<{ allowed: true; userId: string; role: UserRole } | { allowed: false; reason: "unauthenticated" | "forbidden" }>`; `UserRole = "candidate" | "employer" | "admin"` from `@/types` | done — commit `a51700b`. Guard added to `src/app/(employer)/layout.tsx` and covered by 5 unit tests. Verified: `npm run lint`, `npm run typecheck`, `npm test` (344 passed, including the 5 new guard tests), `npm run build`. Live signed-in candidate check is blocked and recorded in `docs/AHMED_STATE.md` (no page exists in the `(employer)` group yet, and real credentials are needed) |
| R-002 | aamir | ahmed | Interface change to the helper you call in R-001, from commit `pending` on `main`. `requireRoleForCurrentUser` now returns **four** reasons instead of two, so a failed profile read is no longer reported as a sign-out (that was logging signed-in users out). Your R-001 snippet still compiles and still behaves safely, because anything other than `unauthenticated` falls through to `/`. Recommended handling, copied from `src/app/(candidate)/layout.tsx`: `if (result.reason === "unauthenticated") redirect("/login"); if (result.reason === "suspended") redirect("/onboarding"); if (result.reason === "forbidden") redirect("/"); throw new Error("Could not load your account.");` Also add `await connection();` (from `next/server`) before the guard so the group is request-time and stops tripping Next's prerender validation | `export type AuthorizationReason = "unauthenticated" \| "forbidden" \| "suspended" \| "unavailable"`; `AuthorizationResult = { allowed: true; userId: string; role: UserRole } \| { allowed: false; reason: AuthorizationReason }`. `unavailable` means the check could not run; it is not a logout. A shared `<ErrorBoundary>` exists at `src/app/error.tsx` with a retry control | done — commit `a51700b`. Implemented the four-way refusal handling and `await connection()` in `src/app/(employer)/layout.tsx`; all four reasons and the request-time marker are covered by the 5 unit tests in `src/app/(employer)/layout.test.ts` |
| R-003 | ahmed | aamir | Need real values to run signed-in verification of the employer guard and later employer screens. No secret is requested: the Supabase publishable key is browser-public | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for project `ejfygjaiubomcqsuatae` (`.env.example` has the URL and a placeholder), plus an E2E candidate account and an E2E employer account (email + password) passed out of band. The candidate must be a synthetic `@example.test` fixture, never a real candidate. Do not paste values into this file or any commit | open — Ahmed confirmed these will be supplied at the end, when the whole employer build is done. Not blocking Phase 1–6 work; it is required for the final live regression and the pull request |
| R-004 | ahmed | aamir | `hasLiveDashboard("employer")` still returns false, so the employer header hides its Dashboard button and sign-in treats the workspace as unbuilt. The dashboard now exists at `/employer/dashboard` (Ahmed Phase 1, task 1.3, commit `0681f84`) | In protected `src/lib/auth/role-home.ts`: `export function hasLiveDashboard(role: UserRole): boolean` must return `true` for `"candidate"`, `"employer"` and `"admin"`. In protected `src/lib/auth/role-home.test.ts`: change `expect(hasLiveDashboard("employer")).toBe(false)` to `true` and update its comment. Signature and `dashboardPathFor` stay unchanged | open |
| R-005 | ahmed | aamir | `src/proxy.ts` omits `/employer` from its optimistic signed-out redirect, so a guest visits an employer URL before the layout guard sends them to `/login`. Not a security hole — the layout guard is the real boundary — but inconsistent with the other app groups | In protected `src/proxy.ts`, add `"/employer"` to the `PROTECTED_PREFIXES` array (`const PROTECTED_PREFIXES: string[]`). No change to the matcher, the session-cookie check or the redirect logic | open |
| R-007 | ahmed | aamir | Task 2.2 (company logo upload) is blocked: there is no storage bucket for logos. I propose `supabase/proposed-migrations/20261210120000_company_logo_storage.sql`; please review and apply it to the live project, then mark this request done. I will not ship the upload control until the bucket exists | Apply the proposed SQL unchanged: bucket `company_logos` (`public = true`, `file_size_limit = 2097152`, `allowed_mime_types = image/png, image/jpeg, image/webp`) and the five `company_logos_*` policies on `storage.objects`. Path convention is `{company_id}/{uuid}.{ext}`; employer write policies use the existing `public.owns_company(uuid)` on the first folder, with an `is_admin()` all-access policy. No new table or column: `companies.logo_url` already exists. Verify the bucket, the five policies and RLS after applying, as done for `resumes` | open |
| R-008 | ahmed | aamir | Task 4.2 (applicant detail) needs the CV signed URL promised by `API_CONTRACT.md` §4. `resumes` has an owner-only select policy, so an employer cannot read `file_path` to create a signed URL. I will not guess a storage path or bypass RLS. Please add, in a migration you own: `create or replace function public.employer_resume_path(p_application_id uuid) returns text language sql stable security definer set search_path = public as $$ select r.file_path from public.resumes r join public.applications a on a.resume_id = r.id where a.id = p_application_id and public.owns_job(a.job_id) $$;` with `revoke all on function public.employer_resume_path(uuid) from anon; grant execute on function public.employer_resume_path(uuid) to authenticated;` | Exact SQL above. It must return null, not raise, when the application is not the caller's job, so the page can omit the link. I then call `supabase.storage.from("resumes").createSignedUrl(path, 60)` from the page. No table or column changes | open |
| R-009 | ahmed | aamir | Task 4.3 requires an audit record for application status changes. `applications_guard_status` enforces transitions but nothing writes to `audit_logs`, and authenticated users have no insert policy there. I propose `supabase/proposed-migrations/20261211120000_application_status_audit.sql`; please review and apply it, then mark this request done | Apply the proposed SQL unchanged: security-definer function `audit_application_status_changes()` inserting `actor_id = auth.uid()`, `action = 'application.status_changed'`, `entity_type = 'application'`, `entity_id = new.id`, and `metadata = jsonb_build_object('from', old.status, 'to', new.status)`, plus an AFTER UPDATE OF status trigger `applications_audit_status`. No new table or column. Verify a real status change writes exactly one audit row | open |

## Format

For reference only. This block is not a request.

```text
| R-001 | ahmed | aamir | Employer needs company verification state | companies.verification_status enum('pending','verified','rejected'), default 'pending', not null; index on (verification_status) | open |
```

Number sequentially from `R-001`. Include the commit hash in the description when marking `done`.
