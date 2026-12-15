# Security

How TalentOS protects accounts, candidate data and the platform's own operations, what is actually
enforced today, and what is not.

**Status:** written 2026-12-09 against `aamir@92e03cc` (task 0.7). This is a design review and
threat model read from the code and the applied migrations, not a penetration test. Every claim
below names the file or database object that enforces it. Where something could not be verified, the
document says so instead of assuming it works. Updated 2026-12-14 and 2026-12-15: four findings are fixed
(`S-1`, `S-2`, `S-8` and `S-11`, section 5.1) and the other five are dispositioned
(section 5.2: one proposed migration, one accepted risk, three owner actions).

Related: [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) section 6 (the authorization matrix and why the
gaps are deliberate), [`AUTHORIZATION_TESTS.md`](AUTHORIZATION_TESTS.md) (53 recorded checks),
[`MASTER_SPEC.md`](MASTER_SPEC.md) sections on AI rules and consent, and task 8.1 in
[`LOOP_STATE.md`](LOOP_STATE.md), which turns the findings here into work.

---

## 1. Scope and method

In scope: the Next.js application in `src/`, the Supabase project (PostgreSQL, Auth, Storage) as
described by `supabase/migrations/`, the browser-server and server-database boundaries, and the one
third-party processor the app calls (the AI provider).

Out of scope here: Vercel account security, the owner's GitHub account, the Supabase organisation
and billing, and physical or network security. Dependency advisories were read from
`npm audit --omit=dev` on the review date (1 low, a `minimatch` advisory with a fix available); no
dynamic scanning or fuzzing was run.

The review method was: read `src/lib/env.ts`, the auth and session modules, every `"use server"`
action that writes data, the upload path, the AI provider, the proxy, `next.config.ts`, the CI
workflow, and the RLS policies and guard triggers in `supabase/migrations/`. Claims about the live
database are limited to what those files show plus what earlier iterations recorded; nothing was
changed in the database during this review.

---

## 2. Assets, actors and boundaries

### 2.1 What is worth attacking

| Asset | Where it lives | Why it matters |
|---|---|---|
| Account sessions | Supabase auth cookies, refreshed by `src/proxy.ts` | A stolen session is the account |
| Candidate CVs | private `resumes` bucket plus `resumes`/`resume_analyses` rows | Personal documents, often with contact details |
| Candidate and employer profile data | `candidate_profiles`, `employer_profiles`, `applications`, `interviews` | Personal data and hiring decisions |
| The audit trail | `audit_logs`, written only by triggers | Evidence after an incident |
| Platform integrity | `jobs`, `companies`, `reports`, reference tables | Moderation is the product's promise |
| The AI key and any future service-role key | environment only | Cost and full-database access |

### 2.2 Who acts on the system

| Actor | How they authenticate |
|---|---|
| Anonymous visitor | none; publishable key only, behind RLS |
| Candidate | Supabase session cookie; role `candidate` in `profiles` |
| Employer | same, role `employer` (the employer area is Ahmed's and is not built yet) |
| Administrator | same, role `admin` and `is_suspended = false` |
| Suspended account | a real session whose profile is marked suspended; reads work, writes are refused |
| Service role | no key on disk today; only referenced by `/api/health` and the deployment checklist |
| AI provider | outbound HTTPS from the server, with the owner's Google AI Studio key |
| Owner/operator | Vercel and Supabase dashboards; the only party who may apply migrations |

### 2.3 Trust boundaries

1. **Browser to Next.js server.** The browser is untrusted. Identity is always re-read on the server
   (`getCurrentUser`, `getCandidateSession`, `requireRoleForCurrentUser`); a client-supplied id is
   never trusted.
2. **Next.js server to Supabase.** Most reads and writes go through a cookie-bound client, so
   PostgreSQL RLS applies to the user's own identity (`src/lib/supabase/server.ts`). The publishable
   key is public by design; **RLS is the boundary**, not the key.
3. **Next.js server to the AI provider.** Optional. When configured, CV text leaves the platform
   (`src/features/candidate/cv/ai.ts`); when it is not configured or fails, the deterministic parser
   runs instead, so an outage costs quality, never a feature.
4. **Deployment to database.** Only migrations change schema and policies, and only the owner applies
   them (AGENTS.md, `docs/collaboration/COLLABORATION.md`).

---

## 3. Controls by threat

### 3.1 Identity, sessions and privilege

- **Sign-in and sign-up** are Supabase Auth (`src/features/auth/actions.ts`). Email is normalised and
  capped at 254 characters; passwords must be 8-72 characters (`src/features/auth/validation.ts`).
  Server actions validate the same rules the forms do; the database adds the final constraint.
- **Role is never taken from the browser.** Every guarded route group reads the role from `profiles`
  through `requireRoleForCurrentUser` (`src/lib/auth/roles.ts`), and a failed read is reported as
  `unavailable` and shown as an error rather than treated as a sign-out.
- **Self-promotion is refused in the database.** `profiles_guard_changes` raises `42501` when a
  non-admin changes their own `role` or `is_suspended`
  (`supabase/migrations/20261129000003_triggers.sql`), so a crafted PostgREST call cannot promote an
  account even though `profiles_update_own` permits updating one's own row.
- **Admin changes are recorded.** `profiles_audit_admin` writes `profile.privileged_update` with the
  old and new role and suspension state whenever an administrator changes either.
- **Suspension freezes writes.** `guard_suspended_writes` is attached to 20 write-bearing tables
  (`supabase/migrations/20261129000005_suspension_and_contact_hardening.sql`) and refuses inserts,
  updates and deletes for a suspended account, while reads stay available so the interface can
  explain the state. `is_admin()` also requires `not is_suspended`
  (`supabase/migrations/20261129000002_rls_policies.sql`), so a suspended administrator loses admin
  authority immediately.
- **Sign-out is local.** `signOut({ scope: "local" })` prevents one device from ending every session,
  with a regression test that fails on the previous global scope.

### 3.2 Authorization

Two independent layers:

1. **Server-side route guards.** The candidate group and the admin group call
   `requireRoleForCurrentUser` in their layouts, before any page renders. A refusal is decided by a
   pure function with unit tests: `unauthenticated` goes to `/login`, `suspended` to `/onboarding`,
   `forbidden` to `/`.
2. **PostgreSQL RLS.** All 26 application tables have RLS enabled (recorded from the live project in
   iteration 22: 61 policies, 37 triggers, 18 functions). Policies are written against
   `auth.uid()`, a `security definer` helper with a pinned `search_path`, or a read-only rule for
   public data (published jobs, reference tables).

The **employer group has no server-side guard yet**: `src/app/(employer)/layout.tsx` is the only file
in that path and it does not call the helper. That gap is request R-001 in
`docs/collaboration/REQUESTS.md`; the database still refuses employer actions that RLS does not
allow, but a page added there would be protected only by the database, not by a role check.

The matrix in [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) section 6.1 is the authority on per-table
rights. The rows that matter most, and where they are enforced:

| Resource | Anonymous | Candidate | Employer | Admin | Write enforcement |
|---|---|---|---|---|---|
| `profiles` | none | own read/update | own read/update | all | `profiles_update_own`, `profiles_admin_all`, guard trigger |
| `candidate_profiles` | none | own | none: no policy lets an employer read them | all | own-select/update policies plus admin policy; employer applicant views need a new policy when that area is built |
| `employer_profiles` | none | none | own | all | own-update policy plus admin policy |
| `jobs` | published and approved | same | own company's rows plus the public feed | all | `jobs_read_public`, `owns_company()`, moderation guard |
| `applications` | none | own | own job's applicants | all | insert requires consent; candidate may only withdraw |
| `resumes`, `resume_analyses` | none | own | none | all | owner scoping plus admin policy |
| `storage.objects` (`resumes`) | none | own folder | none | all | `resumes_objects_owner_all`, `resumes_objects_admin_all` |
| `saved_jobs` | none | own | none | all | owner policies; actions scope by session |
| `notifications` | none | own read, own `read_at` | own | own | select and update policies; **no insert policy**, so only the database writes |
| `reports` | none | insert own, read none | same | read | insert policy with `reporter_id = self`; no update policy yet (proposed migration) |
| `audit_logs`, `admin_actions` | none | none | none | read | no client insert/update/delete policies; triggers write |
| Reference tables (industries, categories, skills) | read | read | read | write | read-all, admin-write policies |

Two invariants are worth stating explicitly because everything else depends on them:

- **Consent is a database fact, not a UI state.** `applications` carries `check (consent_given)` and
  the insert policy checks it (`supabase/migrations/20261129000001_initial_schema.sql`,
  `supabase/migrations/20261129000002_rls_policies.sql`). An application cannot be written without
  the candidate's recorded consent, whatever the client sends.
- **Audit rows are written by the database.** Company verification, job moderation, profile privilege
  changes and (proposed) report resolution write their own `audit_logs` rows in `security definer`
  triggers, so an application bug cannot silently skip the trail. Clients have no write policy on
  `audit_logs`.

### 3.3 Input handling and output encoding

- Every user-supplied string is validated server-side in the action that consumes it: auth fields
  (`src/features/auth/validation.ts`), profile sections, applications, reports, admin decisions. The
  database repeats the constraints (lengths, enums, foreign keys, unique pairs, check constraints).
- **No raw HTML is rendered anywhere.** `dangerouslySetInnerHTML` does not appear in `src/` (checked
  at review time); React escapes every title, body and profile field, so a job description or a
  report detail containing `<script>` renders as text.
- **Stored links are treated as data.** The notification inbox accepts a link only if it is a plain
  in-app path (`safeHref` in `src/features/notifications/inbox.ts`); absolute URLs, `//host`,
  backslashes and `javascript:` are refused and rendered as text.

### 3.4 AI and candidate protection

- **AI assists; it never decides.** The CV reader produces a draft that the candidate must review and
  accept before any profile field changes (task 4.5), and matching runs deterministically on skills,
  experience, education, location and work arrangement (`src/lib/matching/score.ts`). No application
  is ever submitted without the stored consent described above.
- **Protected attributes are not used.** `scoreMatchSync` reads none of age, gender, ethnicity,
  religion or disability; those columns do not exist on the matching inputs, and a repository search
  for them in `src/lib/matching/` returns nothing.
- **Prompt injection is bounded.** The CV is wrapped in `<cv>...</cv>` and the prompt tells the model
  that the text between the tags is data, not instructions (`src/features/candidate/cv/ai.ts`). The
  answer must match a JSON schema with required keys (`src/lib/ai/provider.ts`), is capped per section
  when parsed (`src/features/candidate/cv/parse.ts`: 20 roles, 10 education entries, 50 skills,
  60-character skill names), and any malformed, slow or failed answer falls back to the deterministic
  parser.
- **The key never leaves the server.** `src/lib/ai/provider.ts` imports `server-only`, sends the key in
  the `X-goog-api-key` header (not a URL), uses a 20-second timeout with no retries, and never logs
  the prompt or the key.

### 3.5 File handling

| Control | Value | Enforced by |
|---|---|---|
| Bucket | `resumes`, **private** | `supabase/migrations/20261130184832_resume_storage.sql` |
| Maximum size | 5 MiB | bucket `file_size_limit` **and** `MAX_CV_BYTES` before upload |
| Types | `application/pdf`, `.docx` only | bucket `allowed_mime_types` **and** `isCvMimeType` |
| Path | `<auth uid>/<uuid>.<ext>` | upload action; owner-folder storage policies |
| Read access | owner folder, or any administrator | `resumes_objects_owner_all`, `resumes_objects_admin_all` |
| Deletion | on a failed extraction only | `uploadCvAction` removes the object it just wrote |
| Text extraction | server-only, text layer only | `src/features/candidate/cv/extract.ts` (`pdfjs-dist`, `mammoth`) |

What this does **not** do: there is no malware scan, and the declared MIME type is taken from the
browser (`file.type`) before the bucket checks it against the same allowlist. A malicious file that
passes those checks is stored privately and parsed on the server rather than executed, which keeps
the blast radius to the parser libraries; keep `pdfjs-dist` and `mammoth` patched. There is also no
delete or retention path for a CV in the interface yet.

### 3.6 Rate limits and abuse

**There is no application-level rate limiting.** The only related code handles Supabase's own
`over_email_send_rate_limit` response with a readable message (`src/features/auth/actions.ts`).
Supabase Auth applies its own limits to sign-up and email send; those values live in the Supabase
dashboard and were not read in this review.

Possible but not observed: repeated report submissions (one row each), repeated applications (limited
naturally by the unique `(job_id, candidate_profile_id)` pair), repeated CV uploads (5 MiB each, plus a
20-second AI call when configured), and repeated admin reads. Recommendation for task 8.1: add a
per-account quota (count rows in a window) for reports, uploads and AI-backed reads, or put a managed
limiter in front. Until then, the upload size, the unique pair and the auth provider limits are the
only brakes.

### 3.7 Secrets

| Secret | Lives in | Exposed to the browser? | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local`, Vercel | **Yes, by design** | Only useful behind RLS; never a reason to weaken policies |
| `AI_API_KEY` | `.env.local`, Vercel | No | `server-only` module; header auth; never logged |
| `SUPABASE_SERVICE_ROLE_KEY` | nowhere today | No | Optional in `src/lib/env.ts`; used only by the `/api/health` probe; bypasses RLS, so it must never reach a client or a commit |
| `DATABASE_URL` | nowhere today | No | Optional; no application code reads it |
| Session cookies | browser | Yes (they are the session) | Issued by `@supabase/ssr`; see finding S-2 |

Repository hygiene: `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `*.pem`, `*.key`,
`*.p12` and `secrets/`; `git ls-files` shows no tracked environment file; CI passes placeholder values
for the build and no real key. `src/lib/env.ts` fails fast and names a missing required variable
instead of running with `undefined`.

---

## 4. What was not verified

Stated so that nobody reads this document as more than it is:

- The **live auth settings** (email confirmation required or not, JWT expiry, provider list, MFA
  state) were not read; the Supabase MCP token is expired and no service-role key or database URL
  exists on disk. The app does not itself gate features on `email_confirmed_at`; whether Supabase
  refuses unconfirmed sign-ins is a project setting.
- The **full RLS policy set** was not re-run. `AUTHORIZATION_TESTS.md` records 53 checks and their
  output from iterations 20-22; a policy change since then would not be caught by CI.
- The **employer-side policies** are untested because no employer page exists.
- No **load, penetration or dependency-CVE** assessment beyond `npm audit` was performed.

---

## 5. Findings

Severity is about impact x exposure for a shared deployment, not a formal CVSS score.

| ID | Finding | Impact | Severity | Recommendation | Phase |
|---|---|---|---|---|---|
| S-1 | No security headers: `next.config.ts` sets none (no CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`) | Any future XSS runs with full privilege; clickjacking possible | Medium | Add headers in `next.config.ts`; add a nonce-based CSP once inline scripts are audited | **fixed in 8.1**, see 5.1 |
| S-2 | Auth cookies are not `httpOnly`: `@supabase/ssr`'s default (`httpOnly: false`) is used unchanged in `src/lib/supabase/server.ts` | An XSS can read the session token | Medium | Evaluate a cookie strategy that keeps the token out of `document.cookie`, or ship S-1 first and record the residual risk | **fixed in 8.1**, see 5.1 |
| S-3 | No application-level rate limits (section 3.6) | Report spam, upload bandwidth, AI cost | Medium | Per-account quotas for reports, uploads and AI-backed reads | **dispositioned in 8.1**, see 5.2 |
| S-4 | RLS/authorization checks are manual | A policy edit can silently open a table | Medium | Port the 53 checks to pgTAP in a new `supabase/tests/` directory and run them in CI | 8.3 |
| S-5 | No malware scanning for uploads | A stored private file can still be opened by an admin | Low | Add a scanner or accept explicitly; keep parsers patched | **accepted in 8.1**, see 5.2 |
| S-6 | No MFA for administrators | Password compromise on an admin is full control | Medium | Enable Supabase MFA and an enrolment screen before the demo is public | **owner action in 8.1**, see 5.2 |
| S-7 | Preview deployments share the production Supabase project | An unreviewed branch writes to real data | Medium | Create a staging project, or restrict previews to read-only flows | 8.4 |
| S-8 | CV text (which may contain name, email, phone) is sent to Gemini without redaction or a processing record | Third-party processing of personal data | Medium | Document the processor, redact contact fields before sending if the feature needs it, and record consent in the privacy copy | **fixed in 8.1**, see 5.1 |
| S-9 | No account deletion or data export | Personal data cannot be removed on request | Low for the demo, Medium long term | Service-role deletion path that also removes storage objects | **owner action in 8.1**, see 5.2 |
| S-10 | Email verification and reset delivery are unproven, and the app does not gate on a confirmed address | Spam accounts if confirmation is off | Low | Confirm the Supabase setting; gate onboarding if confirmation is required | **app verified, delivery owner action in 8.1**, see 5.2 |
| S-11 | `/api/health` is public and names missing configuration variables | Minor configuration disclosure | Low | Keep the shape but return `degraded` without variable names, or protect the detail behind admin auth | **fixed in 8.1**, see 5.1 |
| S-12 | Reports cannot be resolved: `reports` has no update policy | Functional, not a data leak; admins are blocked by 42501 | Low | Apply the proposed report-resolution migration (`20261204120000`) | owner |
| S-13 | The public repository's orphaned commit `0ae94f3` still serves an email address | Personal data exposure | Accepted | Recorded decision; revisit only if it matters | owner |

Dependency note: `npm audit --omit=dev` reports **1 low** advisory (`minimatch` cache-key bypass,
transitive) with a fix available. No high or critical advisories on the review date. Re-read on
2026-12-14: the same single advisory, still low.

### 5.1 Fixed in 8.1 (iteration 77)

**S-1 — security headers.** `next.config.ts` now sends, for every path: `Content-Security-Policy`,
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
strict-origin-when-cross-origin`, a `Permissions-Policy` that switches camera, microphone,
geolocation and payment off, and HSTS (`max-age=63072000; includeSubDomains; preload`).

The CSP is deliberately **partial** and is not yet an XSS control: Next's bootstrap script is inline
and a nonce needs the proxy to mint one per response, so `script-src` still allows `'unsafe-inline'`.
What the policy does enforce today is the nonce-free half — `frame-ancestors 'none'` and
`X-Frame-Options` (clickjacking), `object-src 'none'` (plugin and object embedding), `base-uri
'self'` (base-tag hijacking), `form-action 'self'` (form posts to another origin), and a
`connect-src` limited to the app's own origin plus the configured Supabase origin. `'unsafe-eval'`
is added only outside production, for Turbopack's dev runtime. Verified by building and starting the
production server and reading the real response headers on `/login`: all six present, no
`unsafe-eval`, `connect-src 'self' https://ejfygjaiubomcqsuatae.supabase.co`. The dev server was
then loaded in a browser with the CSP active — four public pages rendered with no CSP console
errors, so HMR and hydration survive it.

**S-2 — the session cookie is httpOnly.** `@supabase/ssr` writes session cookies with
`httpOnly: false` unless told otherwise, so an injected script could read the access and refresh
tokens out of `document.cookie`. Both writers now pass `cookieOptions` from a single module,
`src/lib/supabase/cookie-options.ts` (`httpOnly: true`, `sameSite: "lax"`, `path: "/"`, and
`secure` only in production, where the app is served over HTTPS): `src/lib/supabase/server.ts`,
which covers every server action, and `src/proxy.ts`, which refreshes the token. Two copies would
have been a silent downgrade the day one of them changed.

Nothing in the application reads the session in the browser — every read is server-side — so nothing
lost a capability. The one file that would have, the unused browser client
`src/lib/supabase/client.ts` (no importers anywhere in `src/`, `e2e/` or `docs/`), was deleted
rather than left as a client that would silently have no session.

Verified against the browser, not the source: `e2e/session-cookie.spec.ts` signs in and asserts on
the cookies the browser actually stored — every `sb-` cookie has `httpOnly: true`, `SameSite=Lax`
and `path=/` — that `document.cookie` contains no `sb-` value or `auth-token` substring, that a
fresh request to `/dashboard` still renders the signed-in page, and that signing out leaves no
non-empty `sb-` cookie behind (the chunked parts and the PKCE verifier included). Two unit tests pin
the options and their environment behaviour. Residual risk, stated rather than implied: httpOnly
removes the `document.cookie` path to the token, not the ability to make authenticated requests from
an injected script, and the CSP added for S-1 is not yet a mitigation for that.

**S-8 — CV text reaching the AI provider.** The upload sends the extracted CV text to Google's
Gemini API to produce a draft, and that text usually carries the candidate's email address, phone
number and profile links. `src/features/candidate/cv/redact.ts` replaces emails, phone numbers and
links with `[email]`, `[phone]` and `[link]` before the prompt is built; `readCvWithAi` calls it and
the instructions tell the model not to reconstruct what is missing.

Nothing is lost, because the deterministic parser on the server reads those same contact fields
locally and `mergeCvDrafts` already takes them from that parse when the model returns nothing. The
model's job — experience, education, skills — does not need the contact line.

The phone heuristic is documented where it lives and errs towards redacting: 9 to 15 digits are
treated as a number unless every group is two or four digits, which is what a date range looks like
(`2019 - 2021`, `01.2019 - 12.2021`), so experience dates survive. Stated plainly, this is
**redaction, not anonymisation**: the candidate's name, employers, institutions and dates still go to
the provider, and a postal address is not detected.

Verified at the wire, not at the helper: `src/features/candidate/cv/ai.test.ts` stubs the provider
and asserts on the request body that would have been sent — it contains the three placeholders, the
experience section, and none of the email, phone digits or link — and that a too-short text makes no
request at all. Six unit tests cover the redaction itself, including the date cases. The CV page now
says the contact details are removed before sending. The processor itself was already disclosed on
that page ("sent to Google's Gemini API… nothing is added to your profile until you accept it"), so
consent and the processing record remain as they were.

**S-11 — the public health probe.** `/api/health` still answers `status`, `checks.app` and
`checks.database` so a monitor keeps working, but it no longer carries `detail`, variable names or
upstream error text. The named cause goes to the server log (`[health] database check is not
configured: missing SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL`) and to `/admin/health`, which is
behind the admin role and now also shows whether `DATABASE_URL` is set. Verified against the
production server: `curl` returned `503` with
`{"status":"degraded","checks":{"app":{"status":"ok"},"database":{"status":"degraded"}}}` and no
variable name in the body, while the server log and the admin page both named them. Three unit tests
in `src/app/api/health/route.test.ts` pin the wire format so a later edit cannot put the names
back.

---

### 5.2 Disposition of the remaining findings (iteration 80)

Every finding in section 5 either has a code fix (S-1, S-2, S-8, S-11 — section 5.1) or a decision
recorded here. A decision is not a fix, and this table says which is which.

| Finding | Decision | Detail |
|---|---|---|
| **S-3** rate limits | **Proposed, not applied** | `supabase/proposed-migrations/20261215090000_rate_limits.sql` adds a fixed-window counter table and `consume_rate_limit(action, limit, window)`, with RLS on and no policy so only the security-definer function can touch it. Request **R-012** asks the owner to apply it, or to re-enable the Supabase MCP server so this agent can apply and verify it. No application code calls it yet, deliberately: a call to an unapplied function fails at runtime, and a client-side or in-process counter is not a limit on Vercel's serverless instances. |
| **S-5** malware scanning | **Accepted risk** | Uploads are capped at 5 MB, restricted to the PDF and Word MIME types, stored in private buckets, and reachable only by their owner and an administrator. There is no scanner in this deployment. The parsers (`pdfjs-dist`, `mammoth`) are pinned, and the mitigation is to keep them patched; a scanner belongs with a paid file-scanning service, which is an owner purchase, not a code change. Revisit before a public launch. |
| **S-6** admin MFA | **Owner action** | Supabase's MFA needs the project's factor settings changed in the dashboard, and the app has no enrolment screen. Since `supabase` MCP is disabled and no service-role key is on disk, this agent cannot change the setting or verify it. Recorded under BLOCKED. The compensating control today is that admin accounts are few and synthetic, and every privileged write is refused server-side unless the profile's role is `admin` and not suspended. |
| **S-9** account deletion and export | **Owner action** | A real deletion path needs the service-role key (to remove the auth user and the storage objects behind RLS), and that key must not be committed or left on disk. Recorded under BLOCKED. Until then, data can be removed with the admin tools already present (suspend the account) plus a manual storage deletion. |
| **S-10** email verification | **App side verified, delivery is an owner action** | The application behaves correctly whatever the project setting is: signup with confirmation on redirects to `/verify-email?email=…`, and a sign-in refused with `email_not_confirmed` is answered with "Confirm your email address first. Check your inbox for the link." rather than a generic error (`src/features/auth/actions.ts`). Whether the mail is actually delivered depends on the project's SMTP configuration, which this agent cannot read while the MCP server is disabled; recorded under BLOCKED. |

---

## 6. Re-verifying this document

```bash
# the gates every change runs
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build

# dependency advisories
npm audit --omit=dev

# no raw HTML sinks
rg -n "dangerouslySetInnerHTML" src

# no environment files in the repository
git ls-files | rg "\.env"
```

Database checks (dashboard SQL editor, since no service-role key is on disk): list policies per table,
confirm `relrowsecurity` is true for all 26 tables, confirm `storage.buckets.file_size_limit = 5242880`
for `resumes`, and confirm the guard triggers (`profiles_guard_changes`, `guard_suspended_writes`,
`notify_application_event` once applied) exist. The case list and expected output are in
`docs/AUTHORIZATION_TESTS.md`.

---

## 7. Change log

| Date | Change |
|---|---|
| 2026-12-09 | Created by iteration 70 (task 0.7) against `aamir@92e03cc`. |
| 2026-12-14 | Iteration 77 (task 8.1, first slice): S-1 and S-11 fixed and verified against a production build; section 5.1 records what each one now enforces and what it does not. |
| 2026-12-15 | Iteration 78 (task 8.1, second slice): S-2 fixed — session cookies are httpOnly via one shared options module, and the unused browser client was deleted. |
| 2026-12-15 | Iteration 79 (task 8.1, third slice): S-8 fixed — contact details are redacted from CV text before it reaches the AI provider, verified on the request body; the page copy says so. |
| 2026-12-15 | Iteration 80 (task 8.1, closing): every remaining finding dispositioned in section 5.2 — S-3 proposed as a migration with request R-012, S-5 accepted, S-6/S-9/S-10 recorded as owner actions. |