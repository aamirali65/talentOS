-- ---------------------------------------------------------------------------
-- Report resolution is an administrator decision.
--
-- The `reports` table was write-once: `reports_insert_authenticated` let a
-- signed-in visitor file a report and `reports_read_admin` let an administrator
-- read it. There was no update policy, so the review queue at `/admin/reports`
-- was read-only and the page said so.
--
-- Applied 2026-12-11 against `ejfygjaiubomcqsuatae`. The shape mirrors the
-- company-verification guard and audit pair:
--   * an administrator may change `status` and nothing else;
--   * `resolved_by` / `resolved_at` are stamped by the database, never supplied
--     by the client, and cleared when a report is reopened;
--   * every status change is written to `audit_logs` by the trigger.
--
-- Verified with live role checks: an admin resolves and both stamps land, an
-- employer's update matches no row (RLS), a candidate cannot read the queue.
-- ---------------------------------------------------------------------------

drop policy if exists reports_update_admin on public.reports;
create policy reports_update_admin on public.reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.guard_report_updates()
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

  if not public.is_admin() then
    raise exception 'only an administrator may change a report'
      using errcode = '42501';
  end if;

  -- The report's content is evidence. Only the review state may move.
  if new.reporter_id   is distinct from old.reporter_id
     or new.entity_type is distinct from old.entity_type
     or new.entity_id  is distinct from old.entity_id
     or new.reason     is distinct from old.reason
     or new.details    is distinct from old.details
     or new.created_at is distinct from old.created_at then
    raise exception 'a report record can only change status'
      using errcode = '42501';
  end if;

  if new.status not in ('open', 'reviewing', 'resolved', 'dismissed') then
    raise exception 'unknown report status %', new.status
      using errcode = '22000';
  end if;

  -- Closing stamps the decision; reopening clears it, so a resolved_at can
  -- never outlive a report that is open again.
  if new.status in ('resolved', 'dismissed') then
    if old.status not in ('resolved', 'dismissed') then
      new.resolved_by := auth.uid();
      new.resolved_at := now();
    else
      new.resolved_by := old.resolved_by;
      new.resolved_at := old.resolved_at;
    end if;
  else
    new.resolved_by := null;
    new.resolved_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists reports_guard_update on public.reports;
create trigger reports_guard_update
  before update on public.reports
  for each row execute function public.guard_report_updates();

create or replace function public.audit_report_status_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'report.status_changed',
      'report',
      new.id,
      jsonb_build_object(
        'from', old.status,
        'to', new.status,
        'report_entity_type', new.entity_type,
        'report_entity_id', new.entity_id
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists reports_audit_admin on public.reports;
create trigger reports_audit_admin
  after update on public.reports
  for each row execute function public.audit_report_status_changes();

revoke all on function public.guard_report_updates() from public;
revoke all on function public.guard_report_updates() from anon;
revoke all on function public.audit_report_status_changes() from public;
revoke all on function public.audit_report_status_changes() from anon;