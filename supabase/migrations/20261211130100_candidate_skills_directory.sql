-- ---------------------------------------------------------------------------
-- Candidate skills for discovery (requests R-010, raised by Ahmed).
--
-- `candidate_skills` is owner-only, and `candidate_directory` has no skills
-- column, so the shared matcher received no skills and every score correctly
-- said so. This view exposes only the skills of discoverable, non-suspended
-- candidates, and only to an employer or an administrator.
--
-- `security_invoker = false` is deliberate and matches the existing
-- `candidate_directory` view: the view must read the base tables as its owner
-- so an employer can see another person's skills, and the WHERE clause is what
-- limits the rows. The Supabase security advisor flags any definer view; that
-- is accepted here for the same reason it is accepted for
-- `candidate_directory`, and the predicate is the control.
--
-- Applied 2026-12-11 against `ejfygjaiubomcqsuatae`. Grants were tightened
-- afterwards: Supabase's default privileges give `authenticated` ALL on a new
-- object, so the view is revoked down to SELECT.
--
-- Verified live in rolled-back transactions: employer 1 row (the discoverable,
-- non-suspended candidate; the suspended one excluded), candidate 0 rows,
-- administrator 1 row, no auth 0 rows.
-- ---------------------------------------------------------------------------

create or replace view public.candidate_skills_directory
with (security_invoker = false) as
select cs.candidate_profile_id, cs.skill_id, s.name
from public.candidate_skills cs
join public.skills s on s.id = cs.skill_id
join public.candidate_profiles cp on cp.id = cs.candidate_profile_id
join public.profiles p on p.id = cp.profile_id
where cp.is_discoverable
  and not p.is_suspended
  and (public.current_user_role() = 'employer' or public.is_admin());

revoke all on public.candidate_skills_directory from public;
revoke all on public.candidate_skills_directory from anon;
revoke all on public.candidate_skills_directory from authenticated;
grant select on public.candidate_skills_directory to authenticated;