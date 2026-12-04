import { createServerSupabase } from "@/lib/supabase/server";
import type {
  MatchCandidateInput,
  MatchSkill,
  MatchWorkArrangement,
} from "@/types/matching";
import { rankJobs, type RankableJob, type RankedJob } from "./ranking";

/**
 * The candidate's recommendations: open jobs ranked by the deterministic
 * matcher. Read-only and request-scoped; the caller has already been resolved
 * to this candidate's profile id.
 */

const RECOMMENDATION_POOL = 60;

type SkillCarrier = { name: string | null } | { name: string | null }[] | null;

type CompanyCarrier = SkillCarrier;

type JobSkillRow = {
  skill_id: string;
  is_required: boolean;
  skills: SkillCarrier;
};

type JobRow = {
  id: string;
  title: string;
  location: string | null;
  work_arrangement: MatchWorkArrangement;
  employment_type: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  min_experience_years: number | string | null;
  job_skills: JobSkillRow[] | null;
  companies: CompanyCarrier;
};

function skillName(carrier: SkillCarrier): string | undefined {
  const row = Array.isArray(carrier) ? (carrier[0] ?? null) : carrier;
  const name = row?.name?.trim();
  return name ? name : undefined;
}

function companyName(carrier: JobRow["companies"]): string | null {
  const row = Array.isArray(carrier) ? (carrier[0] ?? null) : carrier;
  return row?.name?.trim() ? row.name : null;
}

function toSkills(rows: JobSkillRow[], required: boolean): MatchSkill[] {
  return rows
    .filter((row) => row.is_required === required)
    .map((row) => {
      const name = skillName(row.skills);
      return name ? { id: row.skill_id, name } : { id: row.skill_id };
    });
}

function toRankable(row: JobRow): RankableJob {
  const jobSkills = row.job_skills ?? [];
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    workArrangement: row.work_arrangement,
    employmentType: row.employment_type,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    companyName: companyName(row.companies),
    requiredSkills: toSkills(jobSkills, true),
    preferredSkills: toSkills(jobSkills, false),
    minExperienceYears:
      row.min_experience_years === null ? null : Number(row.min_experience_years),
  };
}

export type Recommendations = {
  matches: RankedJob[];
  /** False when the candidate has not listed any skills yet. */
  hasSkills: boolean;
};

export async function getCandidateRecommendations(
  candidateId: string,
  limit = 3,
): Promise<Recommendations> {
  const supabase = await createServerSupabase();

  const [{ data: profile }, { data: skillRows }, { data: jobRows }] = await Promise.all([
    supabase
      .from("candidate_profiles")
      .select("id, location, country, years_experience, preferred_work_arrangement")
      .eq("id", candidateId)
      .maybeSingle(),
    supabase
      .from("candidate_skills")
      .select("skill_id")
      .eq("candidate_profile_id", candidateId),
    supabase
      .from("jobs")
      .select(
        "id, title, location, work_arrangement, employment_type, salary_min, salary_max, salary_currency, min_experience_years, job_skills(skill_id, is_required, skills(name)), companies(name)",
      )
      // The public board's rule, repeated here rather than trusted blindly.
      .eq("status", "published")
      .in("moderation_status", ["approved", "pending"])
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(RECOMMENDATION_POOL),
  ]);

  if (!profile) return { matches: [], hasSkills: false };

  const skills = (skillRows ?? []) as Array<{ skill_id: string }>;
  const candidate: MatchCandidateInput = {
    id: profile.id,
    skills: skills.map((row) => ({ id: row.skill_id })),
    yearsExperience:
      profile.years_experience === null ? null : Number(profile.years_experience),
    location: profile.location,
    country: profile.country,
    preferredWorkArrangement: profile.preferred_work_arrangement,
  };

  const jobs = ((jobRows ?? []) as unknown as JobRow[]).map(toRankable);

  return {
    matches: rankJobs(candidate, jobs, limit),
    hasSkills: candidate.skills.length > 0,
  };
}
