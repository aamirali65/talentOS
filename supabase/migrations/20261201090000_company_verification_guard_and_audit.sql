-- ---------------------------------------------------------------------------
-- Company verification is an administrator decision.
--
-- `companies_update_owner` lets an employer update their own company row, and
-- nothing stopped that update from setting `verification_status` to 'verified':
-- the form never offered the value, but PostgREST does not care about forms, so
-- the column was one hand-made PATCH away. This migration closes the hole and
-- records the decision when an administrator does make it, mirroring the guard
-- and audit pair that already protects `profiles`.
--
-- An employer may still move an unverified or rejected company to 'pending':
-- that is what asking for review means, and the submission itself lives in
-- `company_verifications`. What no employer may do is grant themselves the
-- badge, or take a verified company back down on their own.
-- ---------------------------------------------------------------------------

create or replace function public.guard_company_changes()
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

  if new.verification_status is distinct from old.verification_status
     and not (
       old.verification_status in ('unverified', 'rejected')
       and new.verification_status = 'pending'
     ) then
    raise exception 'a company cannot change its own verification status'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists companies_guard_verification on public.companies;
create trigger companies_guard_verification
  before update on public.companies
  for each row execute function public.guard_company_changes();

-- The audit row is written by the database, not by the action, so a hand-made
-- request that reaches the table by any other route is recorded too.
create or replace function public.audit_company_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    return new;
  end if;

  if new.verification_status is distinct from old.verification_status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'company.verification_changed',
      'company',
      new.id,
      jsonb_build_object(
        'from', old.verification_status,
        'to', new.verification_status
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists companies_audit_admin on public.companies;
create trigger companies_audit_admin
  after update on public.companies
  for each row execute function public.audit_company_admin_changes();
