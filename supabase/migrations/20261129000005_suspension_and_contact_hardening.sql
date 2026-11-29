-- TalentOS — fix: suspension did not block writes, and PUBLIC kept EXECUTE on candidate_contact.
--
-- Both defects were found by task 2.6 with real queries against the live database:
--   * a suspended candidate could update candidate_profiles and insert an application
--     (the rows were created; they are removed again as part of the same task);
--   * public.candidate_contact(uuid) still carried the default EXECUTE grant to PUBLIC because
--     20261129000002 revoked it from anon only, so anon reached a security-definer function and
--     was refused by its body rather than at the grant.
--
-- Suspension freezes writes, not reads: a suspended user keeps SELECT on their own profile so the
-- app can explain the state, and published jobs stay readable because that is public data anon
-- already sees. Enforced in one trigger rather than by rewriting 24 policies, so a table added
-- later is guarded by adding one name to the list instead of a policy edit per operation.

create or replace function public.guard_suspended_writes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The service role, migrations and the signup trigger have no auth.uid(); they are trusted.
  if auth.uid() is null then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if not public.is_active_user() then
    raise exception 'account suspended: writes are not permitted'
      using errcode = '42501';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'companies', 'company_verifications', 'candidate_profiles', 'employer_profiles',
    'candidate_skills', 'work_experience', 'education', 'projects', 'certifications',
    'resumes', 'resume_analyses', 'jobs', 'job_skills', 'applications', 'saved_jobs',
    'saved_candidates', 'interviews', 'notifications', 'reports'
  ]
  loop
    execute format('drop trigger if exists %1$s_guard_suspended on public.%1$s', t);
    execute format(
      'create trigger %1$s_guard_suspended before insert or update or delete on public.%1$s
         for each row execute function public.guard_suspended_writes()', t);
  end loop;
end;
$$;

-- Default privileges grant EXECUTE on a new function to PUBLIC. Revoke that, keep authenticated.
revoke execute on function public.candidate_contact(uuid) from public;
grant execute on function public.candidate_contact(uuid) to authenticated;