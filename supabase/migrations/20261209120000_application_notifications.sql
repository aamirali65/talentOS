-- ---------------------------------------------------------------------------
-- Application notifications: the producer behind the inbox at /notifications.
--
-- `notifications` is readable by its recipient and writable by the service role
-- only (docs/DATABASE_DESIGN.md section 6.1). Nothing wrote to it, so the inbox
-- could only ever be empty. This adds the two moments the product promises: a
-- receipt when an application is sent, and an update when its status moves.
--
-- Applied 2026-12-11 against `ejfygjaiubomcqsuatae`. The function runs with the
-- table owner's rights, the same shape as the audit triggers, so no service-role
-- key is needed at runtime and no insert policy is exposed to the browser.
--
-- Employer-side notifications (a new applicant) are deliberately not here: the
-- employer area has no inbox yet, so a row nobody can read would be noise.
--
-- Verified live: an employer moving an application to `under_review` wrote one
-- row for that application's candidate profile with the job title in the body,
-- inside a transaction that was rolled back.
-- ---------------------------------------------------------------------------

create or replace function public.notify_application_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient uuid;
  job_title text;
begin
  select cp.profile_id, j.title
    into recipient, job_title
    from public.applications a
    join public.jobs j on j.id = a.job_id
    join public.candidate_profiles cp on cp.id = a.candidate_profile_id
   where a.id = new.id;

  -- A deleted account has nothing to notify; its rows cascade away anyway.
  if recipient is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    insert into public.notifications (profile_id, type, title, body, link)
    values (
      recipient,
      'application.received',
      'Application sent',
      format('We sent your application for %s.', coalesce(job_title, 'a job')),
      '/applications'
    );
  elsif new.status is distinct from old.status then
    insert into public.notifications (profile_id, type, title, body, link)
    values (
      recipient,
      'application.status',
      'Application update',
      format(
        'Your application for %s is now %s.',
        coalesce(job_title, 'a job'),
        replace(new.status::text, '_', ' ')
      ),
      '/applications'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists applications_notify_candidate on public.applications;
create trigger applications_notify_candidate
  after insert or update of status on public.applications
  for each row execute function public.notify_application_event();

revoke all on function public.notify_application_event() from public;
revoke all on function public.notify_application_event() from anon;