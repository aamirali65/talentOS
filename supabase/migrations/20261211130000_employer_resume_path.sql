-- ---------------------------------------------------------------------------
-- Employer CV link (requests R-008, raised by Ahmed).
--
-- `resumes` is owner-only by policy, so an employer opening an applicant
-- cannot read `file_path` to create a signed URL for that applicant's CV. This
-- function returns the path only when the caller owns the job the application
-- belongs to, and null otherwise, so the page can omit the link rather than
-- show a control that fails.
--
-- Applied 2026-12-11 against `ejfygjaiubomcqsuatae` with the grant named in the
-- request plus the `public` revoke the request missed (Postgres grants EXECUTE
-- to PUBLIC by default).
--
-- Verified live: the owning employer got the path for their own company's
-- application, null for the other company's application, null for a candidate,
-- and null with no auth.
-- ---------------------------------------------------------------------------

create or replace function public.employer_resume_path(p_application_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.file_path
  from public.resumes r
  join public.applications a on a.resume_id = r.id
  where a.id = p_application_id
    and public.owns_job(a.job_id)
$$;

revoke all on function public.employer_resume_path(uuid) from public;
revoke all on function public.employer_resume_path(uuid) from anon;
grant execute on function public.employer_resume_path(uuid) to authenticated;