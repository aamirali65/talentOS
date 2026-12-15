-- ---------------------------------------------------------------------------
-- Application status audit (Ahmed Phase 4, task 4.3), proposed by Ahmed,
-- reviewed and applied by Aamir on 2026-12-11 against `ejfygjaiubomcqsuatae`.
--
-- `applications_guard_status` already enforced the pipeline and terminal
-- states, but nothing recorded who moved an application. `audit_logs` accepts
-- `entity_type = 'application'`.
--
-- A database trigger is deliberate: a hand-made PATCH must be recorded too,
-- not only a change that came through the employer action. The actor is
-- `auth.uid()`, never a value supplied by the browser.
--
-- Verified live as the owning employer: the update wrote one audit row with
-- metadata {"from":"submitted","to":"under_review"}, inside a rolled-back
-- transaction.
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

revoke all on function public.audit_application_status_changes() from public;
revoke all on function public.audit_application_status_changes() from anon;