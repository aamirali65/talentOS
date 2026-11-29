-- TalentOS — fix: profile completion recompute raised on candidate_profiles.
--
-- 20261129000003_triggers.sql attached public.recalculate_profile_completion() to two
-- different shapes of table:
--   * candidate_skills, work_experience, education — each carries candidate_profile_id
--   * candidate_profiles — the candidate itself, whose key is id
-- PL/pgSQL resolves record fields at run time, so the unconditional
--   v_candidate := coalesce(new.candidate_profile_id, old.candidate_profile_id);
-- failed on candidate_profiles with:
--   42703: record "new" has no field "candidate_profile_id"
-- Any update of a candidate's headline or summary took the transaction down with it.
--
-- Fix forward rather than editing the applied migration. The trigger definitions are
-- unchanged — they already point at this function by name — so only the body changes.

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
  if tg_table_name = 'candidate_profiles' then
    v_candidate := coalesce(new.id, old.id);
  else
    v_candidate := coalesce(new.candidate_profile_id, old.candidate_profile_id);
  end if;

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