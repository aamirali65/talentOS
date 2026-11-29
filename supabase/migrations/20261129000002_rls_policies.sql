-- TalentOS — Row Level Security
-- Implements the visibility rules in API_CONTRACT.md section 4.
--
-- Principles:
--   * RLS is enabled on every table that holds user data. No exceptions.
--   * Permission checks live in SECURITY DEFINER functions so policies do not recurse.
--   * Hiding a button is not authorization. Every rule here is enforced by the database.
--   * Column-level secrecy (email, phone) is handled by views, not by RLS, because RLS
--     is row-level only. See candidate_directory and candidate_contact() below.

-- ---------------------------------------------------------------------------
-- Permission helpers
-- ---------------------------------------------------------------------------

-- Reads profiles without triggering profiles' own RLS (that would recurse).
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and not p.is_suspended
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and not p.is_suspended
  );
$$;

create or replace function public.current_candidate_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select cp.id from public.candidate_profiles cp where cp.profile_id = auth.uid();
$$;

create or replace function public.current_employer_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select ep.id from public.employer_profiles ep where ep.profile_id = auth.uid();
$$;

create or replace function public.owns_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.employer_profiles ep
    where ep.profile_id = auth.uid() and ep.company_id = p_company_id
  );
$$;

create or replace function public.owns_job(p_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.employer_profiles ep on ep.company_id = j.company_id
    where j.id = p_job_id and ep.profile_id = auth.uid()
  );
$$;

create or replace function public.applied_to_company(p_candidate_profile_id uuid, p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.candidate_profile_id = p_candidate_profile_id
      and j.company_id = p_company_id
  );
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------

alter table public.profiles               enable row level security;
alter table public.industries             enable row level security;
alter table public.job_categories         enable row level security;
alter table public.skills                 enable row level security;
alter table public.companies              enable row level security;
alter table public.company_verifications  enable row level security;
alter table public.candidate_profiles     enable row level security;
alter table public.employer_profiles      enable row level security;
alter table public.candidate_skills       enable row level security;
alter table public.work_experience        enable row level security;
alter table public.education              enable row level security;
alter table public.projects               enable row level security;
alter table public.certifications         enable row level security;
alter table public.resumes                enable row level security;
alter table public.resume_analyses        enable row level security;
alter table public.jobs                   enable row level security;
alter table public.job_skills             enable row level security;
alter table public.applications           enable row level security;
alter table public.saved_jobs             enable row level security;
alter table public.saved_candidates       enable row level security;
alter table public.interviews             enable row level security;
alter table public.notifications          enable row level security;
alter table public.match_results          enable row level security;
alter table public.reports                enable row level security;
alter table public.audit_logs             enable row level security;
alter table public.admin_actions          enable row level security;

-- ---------------------------------------------------------------------------
-- Reference data: readable by everyone, writable by admins only
-- ---------------------------------------------------------------------------

create policy industries_read on public.industries
  for select to anon, authenticated using (true);
create policy industries_admin_write on public.industries
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy job_categories_read on public.job_categories
  for select to anon, authenticated using (true);
create policy job_categories_admin_write on public.job_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy skills_read on public.skills
  for select to anon, authenticated using (true);
create policy skills_admin_write on public.skills
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- profiles: own row only. Employers do NOT read this table directly.
-- ---------------------------------------------------------------------------

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- companies
-- ---------------------------------------------------------------------------

-- Anyone may read a company that has at least one published job; members read their own.
create policy companies_read_public on public.companies
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.jobs j
      where j.company_id = companies.id and j.status = 'published'
    )
    or public.owns_company(companies.id)
    or public.is_admin()
  );

create policy companies_insert_employer on public.companies
  for insert to authenticated
  with check (
    public.current_user_role() = 'employer'
    and created_by = auth.uid()
  );

create policy companies_update_owner on public.companies
  for update to authenticated
  using (public.owns_company(id))
  with check (public.owns_company(id));

create policy companies_admin_all on public.companies
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- company_verifications
-- ---------------------------------------------------------------------------

create policy verifications_read_owner on public.company_verifications
  for select to authenticated
  using (public.owns_company(company_id) or public.is_admin());

create policy verifications_insert_owner on public.company_verifications
  for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and public.owns_company(company_id)
    and status = 'pending'
  );

create policy verifications_admin_all on public.company_verifications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- candidate_profiles
-- ---------------------------------------------------------------------------

create policy candidate_profiles_select_own on public.candidate_profiles
  for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());

create policy candidate_profiles_insert_own on public.candidate_profiles
  for insert to authenticated
  with check (profile_id = auth.uid());

create policy candidate_profiles_update_own on public.candidate_profiles
  for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy candidate_profiles_admin_all on public.candidate_profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- employer_profiles
-- ---------------------------------------------------------------------------

create policy employer_profiles_select_own on public.employer_profiles
  for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());

create policy employer_profiles_insert_own on public.employer_profiles
  for insert to authenticated
  with check (profile_id = auth.uid());

create policy employer_profiles_update_own on public.employer_profiles
  for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy employer_profiles_admin_all on public.employer_profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Candidate detail tables: owner writes, owner and admin read.
-- Employers read these through candidate_directory, not directly.
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'candidate_skills', 'work_experience', 'education', 'projects', 'certifications'
  ]
  loop
    execute format($f$
      create policy %1$s_owner_all on public.%1$s
        for all to authenticated
        using (candidate_profile_id = public.current_candidate_profile_id())
        with check (candidate_profile_id = public.current_candidate_profile_id());
    $f$, t);

    execute format($f$
      create policy %1$s_admin_all on public.%1$s
        for all to authenticated
        using (public.is_admin())
        with check (public.is_admin());
    $f$, t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- resumes: private. Owner and admin only. Employers reach a CV only through an
-- application to their own job, via a signed URL issued after this check.
-- ---------------------------------------------------------------------------

create policy resumes_owner_all on public.resumes
  for all to authenticated
  using (candidate_profile_id = public.current_candidate_profile_id())
  with check (candidate_profile_id = public.current_candidate_profile_id());

create policy resumes_admin_all on public.resumes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy resume_analyses_owner_all on public.resume_analyses
  for all to authenticated
  using (
    exists (
      select 1 from public.resumes r
      where r.id = resume_analyses.resume_id
        and r.candidate_profile_id = public.current_candidate_profile_id()
    )
  )
  with check (
    exists (
      select 1 from public.resumes r
      where r.id = resume_analyses.resume_id
        and r.candidate_profile_id = public.current_candidate_profile_id()
    )
  );

create policy resume_analyses_admin_all on public.resume_analyses
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- jobs
-- ---------------------------------------------------------------------------

-- Published, approved jobs are public. Owners see their own in any state.
create policy jobs_read_public on public.jobs
  for select to anon, authenticated
  using (
    (status = 'published' and moderation_status in ('approved', 'pending'))
    or public.owns_company(company_id)
    or public.is_admin()
  );

create policy jobs_insert_employer on public.jobs
  for insert to authenticated
  with check (
    public.current_user_role() = 'employer'
    and created_by = auth.uid()
    and public.owns_company(company_id)
  );

create policy jobs_update_owner on public.jobs
  for update to authenticated
  using (public.owns_company(company_id))
  with check (public.owns_company(company_id));

create policy jobs_delete_owner on public.jobs
  for delete to authenticated
  using (public.owns_company(company_id) and status = 'draft');

create policy jobs_admin_all on public.jobs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- job_skills
-- ---------------------------------------------------------------------------

create policy job_skills_read on public.job_skills
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.jobs j
      where j.id = job_skills.job_id
        and (
          (j.status = 'published' and j.moderation_status in ('approved', 'pending'))
          or public.owns_company(j.company_id)
          or public.is_admin()
        )
    )
  );

create policy job_skills_write_owner on public.job_skills
  for all to authenticated
  using (
    exists (
      select 1 from public.jobs j
      where j.id = job_skills.job_id and public.owns_company(j.company_id)
    )
  )
  with check (
    exists (
      select 1 from public.jobs j
      where j.id = job_skills.job_id and public.owns_company(j.company_id)
    )
  );

-- ---------------------------------------------------------------------------
-- applications
-- ---------------------------------------------------------------------------

create policy applications_select on public.applications
  for select to authenticated
  using (
    candidate_profile_id = public.current_candidate_profile_id()
    or public.owns_job(job_id)
    or public.is_admin()
  );

create policy applications_insert_candidate on public.applications
  for insert to authenticated
  with check (
    candidate_profile_id = public.current_candidate_profile_id()
    and consent_given
    and exists (
      select 1 from public.jobs j
      where j.id = applications.job_id
        and j.status = 'published'
        and j.moderation_status = 'approved'
    )
  );

-- A candidate may only withdraw. Any other transition is an employer action,
-- further constrained by the status trigger in the next migration.
create policy applications_update_candidate on public.applications
  for update to authenticated
  using (candidate_profile_id = public.current_candidate_profile_id())
  with check (
    candidate_profile_id = public.current_candidate_profile_id()
    and status = 'withdrawn'
  );

create policy applications_update_employer on public.applications
  for update to authenticated
  using (public.owns_job(job_id))
  with check (public.owns_job(job_id));

create policy applications_admin_all on public.applications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- saved_jobs / saved_candidates
-- ---------------------------------------------------------------------------

create policy saved_jobs_owner_all on public.saved_jobs
  for all to authenticated
  using (candidate_profile_id = public.current_candidate_profile_id())
  with check (candidate_profile_id = public.current_candidate_profile_id());

create policy saved_candidates_owner_all on public.saved_candidates
  for all to authenticated
  using (employer_profile_id = public.current_employer_profile_id())
  with check (employer_profile_id = public.current_employer_profile_id());

-- ---------------------------------------------------------------------------
-- interviews
-- ---------------------------------------------------------------------------

create policy interviews_select on public.interviews
  for select to authenticated
  using (
    exists (
      select 1 from public.applications a
      where a.id = interviews.application_id
        and (
          a.candidate_profile_id = public.current_candidate_profile_id()
          or public.owns_job(a.job_id)
          or public.is_admin()
        )
    )
  );

create policy interviews_employer_write on public.interviews
  for all to authenticated
  using (
    exists (
      select 1 from public.applications a
      where a.id = interviews.application_id and public.owns_job(a.job_id)
    )
  )
  with check (
    exists (
      select 1 from public.applications a
      where a.id = interviews.application_id and public.owns_job(a.job_id)
    )
  );

-- ---------------------------------------------------------------------------
-- notifications: recipient only
-- ---------------------------------------------------------------------------

create policy notifications_owner_select on public.notifications
  for select to authenticated
  using (profile_id = auth.uid());

create policy notifications_owner_update on public.notifications
  for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- match_results: readable, never client-writable
-- ---------------------------------------------------------------------------

create policy match_results_select on public.match_results
  for select to authenticated
  using (
    candidate_profile_id = public.current_candidate_profile_id()
    or public.owns_job(job_id)
    or public.is_admin()
  );

-- No insert/update/delete policy: only the service role writes match results.
-- That is deliberate. A client must never be able to invent a score.

-- ---------------------------------------------------------------------------
-- reports / audit / admin actions
-- ---------------------------------------------------------------------------

create policy reports_insert_authenticated on public.reports
  for insert to authenticated
  with check (reporter_id = auth.uid());

create policy reports_read_admin on public.reports
  for select to authenticated
  using (public.is_admin());

create policy audit_logs_read_admin on public.audit_logs
  for select to authenticated
  using (public.is_admin());

create policy admin_actions_read_admin on public.admin_actions
  for select to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Employer-facing directory: safe columns only, discoverable candidates only.
-- This is the ONLY way an employer reads candidate data.
-- ---------------------------------------------------------------------------

-- security_invoker = false is deliberate: the view must read past RLS on
-- candidate_profiles and profiles, which only the owner row can see. The WHERE
-- clause therefore carries the full access rule, including who may look at all:
-- employers and admins only, never candidates and never anonymous users.
create view public.candidate_directory
with (security_invoker = false)
as
select
  cp.id                     as candidate_profile_id,
  cp.headline,
  cp.summary,
  cp.location,
  cp.country,
  cp.years_experience,
  cp.preferred_work_arrangement,
  cp.profile_completion,
  cp.updated_at
from public.candidate_profiles cp
join public.profiles p on p.id = cp.profile_id
where cp.is_discoverable
  and not p.is_suspended
  and (public.current_user_role() = 'employer' or public.is_admin());

revoke all on public.candidate_directory from anon;
grant select on public.candidate_directory to authenticated;

-- ---------------------------------------------------------------------------
-- Contact details: only after the candidate applied to that employer's job.
-- ---------------------------------------------------------------------------

create or replace function public.candidate_contact(p_candidate_profile_id uuid)
returns table (email text, phone text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if public.current_user_role() <> 'employer' then
      raise exception 'not authorised';
    end if;

    if not exists (
      select 1
      from public.applications a
      join public.jobs j on j.id = a.job_id
      join public.employer_profiles ep on ep.company_id = j.company_id
      where a.candidate_profile_id = p_candidate_profile_id
        and ep.profile_id = auth.uid()
    ) then
      raise exception 'not authorised';
    end if;
  end if;

  return query
    select p.email, p.phone
    from public.profiles p
    join public.candidate_profiles cp on cp.profile_id = p.id
    where cp.id = p_candidate_profile_id;
end;
$$;

revoke all on function public.candidate_contact(uuid) from anon;
grant execute on function public.candidate_contact(uuid) to authenticated;
