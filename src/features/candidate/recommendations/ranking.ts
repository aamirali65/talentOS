import { scoreMatchSync } from "@/lib/matching/score";
import type {
  MatchBreakdown,
  MatchCandidateInput,
  MatchJobInput,
  MatchResult,
  MatchSkill,
  MatchWorkArrangement,
} from "@/types/matching";

/**
 * Ranking open jobs for one candidate, on top of the deterministic matcher.
 *
 * Ordering only: a low score never removes a job from the board. The list is
 * sorted by score, then by title so two equal scores stay stable.
 */

export type RankableJob = {
  id: string;
  title: string;
  location: string | null;
  workArrangement: MatchWorkArrangement;
  employmentType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  companyName: string | null;
  requiredSkills: MatchSkill[];
  preferredSkills: MatchSkill[];
  minExperienceYears: number | null;
};

export type RankedJob = {
  job: RankableJob;
  result: MatchResult;
};

export function matchInputForJob(job: RankableJob): MatchJobInput {
  return {
    id: job.id,
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    minExperienceYears: job.minExperienceYears,
    location: job.location,
    workArrangement: job.workArrangement,
  };
}

export function rankJobs(
  candidate: MatchCandidateInput,
  jobs: RankableJob[],
  limit = 3,
): RankedJob[] {
  return jobs
    .map((job) => ({ job, result: scoreMatchSync(candidate, matchInputForJob(job)) }))
    .sort(
      (a, b) =>
        b.result.score - a.result.score ||
        a.job.title.localeCompare(b.job.title) ||
        a.job.id.localeCompare(b.job.id),
    )
    .slice(0, Math.max(0, limit));
}

/**
 * The two breakdown lines that did most to produce a score, strongest first.
 * A zero-score job still gets honest reasons rather than an empty card.
 */
export function topReasons(result: MatchResult, count = 2): MatchBreakdown[] {
  return [...result.breakdown]
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, Math.max(0, count));
}
