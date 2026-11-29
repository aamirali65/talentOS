-- TalentOS — triggers that enforce product rules the UI must not be trusted with.
--
-- Three rules live here rather than in application code, because a compromised or
-- buggy client must not be able to break them:
--   1. A user cannot promote themselves to admin or lift their own suspension.
--   2. An application in a terminal status can never transition again.
--   3. Publishing a job always stamps published_at.

-- ---------------------------------------------------------------------------
-- Provision a profile when an auth user is created
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_text text;
  v_role      public.user_role;
  v_profile   uuid;
begin
  v_role_text := coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'candidate');

  -- A signup may only ever create a candidate or an employer. Never an admin.
  if v_role_text not in ('candidate', 'employer') then
    v_role_text := 'candidate';
  end if;

  v_role := v_role_text::public.user_role;

  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    v_role,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do nothing;

  select id into v_profile from public.profiles where id = new.id;

  if v_role = 'candidate' then
    insert into public.candidate_profiles (profile_id)
    values (v_profile)
    on conflict (profile_id) do nothing;
  else
    insert into public.employer_profiles (profile_id)
    values (v_profile)
    on conflict (profile_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Block privilege escalation
-- ---------------------------------------------------------------------------

create or replace function public.guard_profile_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service role and migrations have no auth.uid(); they are trusted.
  if auth.uid() is null then
    return new;
  end if;

  if public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'a user cannot change their own role'
      using errcode = '42501';
  end if;

  if new.is_suspended is distinct from old.is_suspended then
    raise exception 'a user cannot change their own suspension state'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_changes on public.profiles;
create trigger profiles_guard_changes
  before update on public.profiles
  for each row execute function public.guard_profile_changes();

-- ---------------------------------------------------------------------------
-- Application status machine
-- ---------------------------------------------------------------------------

create or replace function public.guard_application_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  terminal constant public.application_status[] := array['hired', 'rejected', 'withdrawn'];
begin
  if new.status = old.status then
    return new;
  end if;

  if auth.uid() is null then
    return new;
  end if;

  if old.status = any (terminal) then
    raise exception 'application % is in terminal status % and cannot transition',
      old.id, old.status
      using errcode = '23514';
  end if;

  -- A candidate may only withdraw, and only their own application.
  if not public.is_admin()
     and public.current_candidate_profile_id() = old.candidate_profile_id then
    if new.status <> 'withdrawn' then
      raise exception 'a candidate may only withdraw an application'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- Employer transitions, one step at a time.
  if not (
       (old.status = 'submitted'    and new.status in ('under_review', 'rejected'))
    or (old.status = 'under_review' and new.status in ('shortlisted', 'rejected'))
    or (old.status = 'shortlisted'  and new.status in ('interview', 'rejected'))
    or (old.status = 'interview'    and new.status in ('offer', 'rejected'))
    or (old.status = 'offer'        and new.status in ('hired', 'rejected'))
  ) then
    raise exception 'illegal application transition % -> %', old.status, new.status
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists applications_guard_status on public.applications;
create trigger applications_guard_status
  before update of status on public.applications
  for each row execute function public.guard_application_status();

-- ---------------------------------------------------------------------------
-- Job publishing
-- ---------------------------------------------------------------------------

create or replace function public.stamp_job_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists jobs_stamp_published on public.jobs;
create trigger jobs_stamp_published
  before insert or update of status on public.jobs
  for each row execute function public.stamp_job_published_at();

-- ---------------------------------------------------------------------------
-- Audit trail for privileged actions
-- ---------------------------------------------------------------------------

create or replace function public.audit_profile_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    return new;
  end if;

  if new.is_suspended is distinct from old.is_suspended
     or new.role is distinct from old.role then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'profile.privileged_update',
      'profile',
      new.id,
      jsonb_build_object(
        'role_from', old.role, 'role_to', new.role,
        'suspended_from', old.is_suspended, 'suspended_to', new.is_suspended
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_audit_admin on public.profiles;
create trigger profiles_audit_admin
  after update on public.profiles
  for each row execute function public.audit_profile_admin_changes();

-- ---------------------------------------------------------------------------
-- Keep profile_completion honest rather than hand-maintained
-- ---------------------------------------------------------------------------

create or replace function public.recalculate_profile_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_candidate uuid;
  v_score     integer := 0;
begin
  v_candidate := coalesce(new.candidate_profile_id, old.candidate_profile_id);
  if v_candidate is null then
    return null;
  end if;

  if exists (select 1 from public.candidate_profiles
             where id = v_candidate and headline is not null) then
    v_score := v_score + 20;
  end if;
  if exists (select 1 from public.candidate_profiles
             where id = v_candidate and summary is not null) then
    v_score := v_score + 20;
  end if;
  if exists (select 1 from public.candidate_skills
             where candidate_profile_id = v_candidate) then
    v_score := v_score + 20;
  end if;
  if exists (select 1 from public.work_experience
             where candidate_profile_id = v_candidate) then
    v_score := v_score + 20;
  end if;
  if exists (select 1 from public.education
             where candidate_profile_id = v_candidate) then
    v_score := v_score + 20;
  end if;

  update public.candidate_profiles
     set profile_completion = v_score
   where id = v_candidate;

  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['candidate_skills', 'work_experience', 'education']
  loop
    execute format(
      'drop trigger if exists %1$s_recalc_completion on public.%1$s', t);
    execute format(
      'create trigger %1$s_recalc_completion after insert or delete on public.%1$s
         for each row execute function public.recalculate_profile_completion()', t);
  end loop;
end;
$$;

drop trigger if exists candidate_profiles_recalc_completion on public.candidate_profiles;
create trigger candidate_profiles_recalc_completion
  after update of headline, summary on public.candidate_profiles
  for each row execute function public.recalculate_profile_completion();
