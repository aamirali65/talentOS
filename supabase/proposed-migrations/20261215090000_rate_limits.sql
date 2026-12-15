-- ---------------------------------------------------------------------------
-- Per-account rate limits for the actions that cost money or invite abuse.
--
-- PROPOSED, NOT APPLIED (2026-12-15). Task 8.1, finding S-3 in
-- docs/SECURITY.md: there is no application-level limit on the CV upload and
-- its AI read, on job reports, or on applications, so one account can spend the
-- owner's Gemini quota or fill the moderation queue. Request R-012 in
-- docs/collaboration/REQUESTS.md asks the owner to apply this, or to re-enable
-- the Supabase MCP server so the agent can apply and verify it itself.
--
-- Nothing in `src/` calls `consume_rate_limit` yet, deliberately: a call to an
-- unapplied function would fail in production, and a client-side counter is not
-- a limit.
--
-- Intended call sites once applied (each a server action that already has the
-- caller's session, so `auth.uid()` is the account being limited):
--   cv.upload        5 per hour   src/features/candidate/cv/actions.ts
--   job.report      10 per day    src/features/reports/actions.ts
--   application     20 per day    src/features/jobs/* application action
--
-- The window is fixed, not sliding: simpler to reason about, and a caller that
-- is refused is told how many seconds remain in the current window.
--
-- Verified after applying (the agent does this, in a rolled-back transaction):
--   1. `consume_rate_limit('probe', 2, 60)` returns allowed=true twice.
--   2. The third call returns allowed=false with remaining=0 and a positive
--      retry_after_seconds.
--   3. `select * from public.rate_limit_counters` as `authenticated` fails with
--      42501, proving no direct access.
--   4. `consume_rate_limit` as `anon` fails, proving execute is not granted.
-- ---------------------------------------------------------------------------

create table if not exists public.rate_limit_counters (
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  bucket timestamptz not null,
  count integer not null default 0,
  primary key (user_id, action, bucket)
);

comment on table public.rate_limit_counters is
  'Fixed-window counters behind consume_rate_limit(). No RLS policy: the function is the only writer and reader.';

-- RLS on with no policy denies every direct read and write, including to
-- `authenticated`; only the security-definer function below may touch it.
alter table public.rate_limit_counters enable row level security;
revoke all on table public.rate_limit_counters from anon, authenticated;

create or replace function public.consume_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_window integer := greatest(coalesce(p_window_seconds, 1), 1);
  v_bucket timestamptz;
  v_count integer;
begin
  -- No session, no allowance. The caller is a server action, so this only
  -- happens if the action is reached without a user, which must not spend a
  -- quota row on an anonymous request.
  if v_user is null then
    return query select false, 0, v_window;
    return;
  end if;

  -- A limit of zero or less means "off for this action"; allow it rather than
  -- silently blocking a feature the caller believes is enabled.
  if coalesce(p_limit, 0) < 1 then
    return query select true, 0, 0;
    return;
  end if;

  v_bucket := to_timestamp(floor(extract(epoch from now()) / v_window) * v_window);

  -- Opportunistic cleanup, bounded to this user and action: a bucket older than
  -- a day can never be read again, and no cron job is needed for a demo-sized
  -- deployment.
  delete from public.rate_limit_counters
   where user_id = v_user
     and action = p_action
     and bucket < now() - interval '1 day';

  insert into public.rate_limit_counters (user_id, action, bucket, count)
  values (v_user, p_action, v_bucket, 1)
  on conflict (user_id, action, bucket)
  do update set count = public.rate_limit_counters.count + 1
  returning public.rate_limit_counters.count into v_count;

  return query
    select
      v_count <= p_limit,
      greatest(p_limit - v_count, 0),
      greatest(
        ceil(
          extract(epoch from (v_bucket + make_interval(secs => v_window))) -
          extract(epoch from now())
        )::integer,
        0
      );
end;
$$;

comment on function public.consume_rate_limit(text, integer, integer) is
  'Counts one use of an action for auth.uid() in a fixed window and reports whether it is allowed.';

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;