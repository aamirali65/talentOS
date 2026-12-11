import { scoreMatchSync } from "@/lib/matching/score";
import type {
  MatchCandidateInput,
  MatchJobInput,
  MatchResult,
  MatchSkill,
  MatchWorkArrangement,
} from "@/types/matching";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Ranked talent discovery for one of the caller's jobs (task 5.1).
 *
 * Scoring is Aamir's `scoreMatchSync`; this module only assembles its inputs
 * from views an employer is allowed to read. `candidate_directory` contains
 * discoverable candidates only. Candidate skills need an employer-facing view
 * that does not exist yet: until it is applied the page scores with the fields
 * it can read and says so, rather than inventing skill data.
 */
const POOL_LIMIT = 50;

type Carrier<T> = T | T[] | null;

function first<T>(value: Carrier<T>): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

type DirectoryRow = {
  candidate_profile_id: string;
  headline: string | null;
  location: string | null;
  country: string | null;
  years_experience: number | string | null;
  preferred_work_arrangement: MatchWorkArrangement | null;
};

type SkillRow = { skill_id: string; name: string | null; is_required: boolean };

type CandidateSkillRow = {
  candidate_profile_id: string;
  skill_id: string;
  name: string | null;
};

export type RankedMatch = {
  result: MatchResult;
  headline: string | null;
  location: string | null;
  yearsExperience: number | null;
};

export type TalentMatches = {
  matches: RankedMatch[];
  jobTitle: string;
  skillsAvailable: boolean;
};

export async function getTalentMatches(
  jobId: string,
  companyId: string,
): Promise<TalentMatches> {
  const supabase = await createServerSupabase();
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, title, location, work_arrangement, min_experience_years")
    .eq("id", jobId)
    .eq("company_id", companyId)
    .maybeSingle();
  if (jobError) throw new Error("Could not load the job.");
  if (!job) throw new Error("We could not find that job.");

  const [jobSkillsResult, poolResult] = await Promise.all([
    supabase
      .from("job_skills")
      .select("skill_id, is_required, skills(name)")
      .eq("job_id", jobId),
    supabase
      .from("candidate_directory")
      .select(
        "candidate_profile_id, headline, location, country, years_experience, preferred_work_arrangement",
      )
      .order("candidate_profile_id", { ascending: true })
      .limit(POOL_LIMIT),
  ]);
  if (jobSkillsResult.error) throw new Error("Could not load the job's skills.");
  if (poolResult.error) throw new Error("Could not load discoverable candidates.");

  const toMatchSkill = (row: SkillRow): MatchSkill => {
    const name = row.name?.trim();
    return name ? { id: row.skill_id, name } : { id: row.skill_id };
  };
  const jobInput: MatchJobInput = {
    id: job.id,
    requiredSkills: (jobSkillsResult.data ?? [])
      .filter((row) => row.is_required)
      .map((row) =>
        toMatchSkill({
          ...row,
          name: first(row.skills as Carrier<{ name: string | null }>)?.name ?? null,
        }),
      ),
    preferredSkills: (jobSkillsResult.data ?? [])
      .filter((row) => !row.is_required)
      .map((row) =>
        toMatchSkill({
          ...row,
          name: first(row.skills as Carrier<{ name: string | null }>)?.name ?? null,
        }),
      ),
    minExperienceYears:
      job.min_experience_years === null ? null : Number(job.min_experience_years),
    location: job.location,
    workArrangement: job.work_arrangement as MatchWorkArrangement,
  };

  // The employer-facing skills view is requested in R-010. A missing view or a
  // refused read is not an error page: scores simply omit the skill criteria.
  const { data: candidateSkills, error: skillsError } = await supabase
    .from("candidate_skills_directory")
    .select("candidate_profile_id, skill_id, name");
  const skillsAvailable = !skillsError;
  const skillsByCandidate = new Map<string, MatchSkill[]>();
  if (!skillsError) {
    for (const row of (candidateSkills ?? []) as CandidateSkillRow[]) {
      const skills = skillsByCandidate.get(row.candidate_profile_id) ?? [];
      const name = row.name?.trim();
      skills.push(name ? { id: row.skill_id, name } : { id: row.skill_id });
      skillsByCandidate.set(row.candidate_profile_id, skills);
    }
  }

  const matches: RankedMatch[] = (poolResult.data ?? []).map((row: DirectoryRow) => {
    const candidate: MatchCandidateInput = {
      id: row.candidate_profile_id,
      skills: skillsAvailable
        ? (skillsByCandidate.get(row.candidate_profile_id) ?? [])
        : [],
      yearsExperience:
        row.years_experience === null ? null : Number(row.years_experience),
      location: row.location,
      country: row.country,
      preferredWorkArrangement: row.preferred_work_arrangement,
    };
    return {
      result: scoreMatchSync(candidate, jobInput),
      headline: row.headline,
      location: row.location,
      yearsExperience: candidate.yearsExperience,
    };
  });

  matches.sort(
    (a, b) =>
      b.result.score - a.result.score ||
      a.result.candidateId.localeCompare(b.result.candidateId),
  );
  return { matches, jobTitle: job.title, skillsAvailable };
}

/** One candidate's explanation, recomputed from the same inputs as the list. */
export async function getMatchForCandidate(
  jobId: string,
  companyId: string,
  candidateId: string,
): Promise<{ match: RankedMatch; skillsAvailable: boolean } | null> {
  const talent = await getTalentMatches(jobId, companyId);
  const match = talent.matches.find((entry) => entry.result.candidateId === candidateId);
  return match ? { match, skillsAvailable: talent.skillsAvailable } : null;
}
