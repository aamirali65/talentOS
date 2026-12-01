-- ---------------------------------------------------------------------------
-- Job moderation is an administrator decision.
--
-- `jobs_update_owner` lets an employer update their own job row with no column
-- guard, so `moderation_status` was one hand-made PATCH away from 'approved':
-- the form never offered the value, but the API did. This closes that hole the
-- same way the company guard does, and records the decision when an
-- administrator makes it. The job's own `status` is left alone - an employer
-- may publish and close their own job, and taking it down for review is a
-- separate axis, which is exactly what `moderation_status` is for.
-- ---------------------------------------------------------------------------

create or replace function public.guard_job_moderation()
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

  if new.moderation_status is distinct from old.moderation_status then
    raise exception 'a job cannot change its own moderation status'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists jobs_guard_moderation on public.jobs;
create trigger jobs_guard_moderation
  before update on public.jobs
  for each row execute function public.guard_job_moderation();

create or replace function public.audit_job_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    return new;
  end if;

  if new.moderation_status is distinct from old.moderation_status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'job.moderation_changed',
      'job',
      new.id,
      jsonb_build_object(
        'from', old.moderation_status,
        'to', new.moderation_status
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists jobs_audit_admin on public.jobs;
create trigger jobs_audit_admin
  after update on public.jobs
  for each row execute function public.audit_job_admin_changes();