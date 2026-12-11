-- ---------------------------------------------------------------------------
-- Application status audit (Ahmed Phase 4, task 4.3). PROPOSED, NOT APPLIED.
--
-- `applications_guard_status` already enforces the pipeline and terminal
-- states, but nothing records who moved an application. `audit_logs` exists and
-- accepts `entity_type = 'application'`; only Aamir applies migrations, so this
-- trigger is proposed here until he reviews it.
--
-- A database trigger is deliberate: a hand-made PATCH must be recorded too,
-- not only a change that came through the employer action. The actor is
-- `auth.uid()`, never a value supplied by the browser.
-- ---------------------------------------------------------------------------

create or replace function public.audit_application_status_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'application.status_changed',
      'application',
      new.id,
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists applications_audit_status on public.applications;
create trigger applications_audit_status
  after update of status on public.applications
  for each row execute function public.audit_application_status_changes();
