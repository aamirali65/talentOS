import type {
  MatchBreakdown,
  MatchCandidateInput,
  MatchCriterion,
  MatchJobInput,
  MatchResult,
} from "@/types/matching";

/**
 * Deterministic matching (API_CONTRACT.md section 3).
 *
 * The baseline always runs without an AI provider. Criteria that do not apply
 * to a job are excluded and the remaining weights are renormalised, so a score
 * is comparable within the same job. Over-qualification is never penalised.
 *
 * This function sees only the facts a job and a profile actually state. It is
 * given no protected attribute, so it cannot rank on one.
 */

export const ALGORITHM_VERSION = "det-v1";

/** Initial weights from the contract. They sum to 1 before renormalisation. */
export const CRITERION_WEIGHTS: Record<MatchCriterion, number> = {
  required_skills: 0.35,
  preferred_skills: 0.15,
  experience: 0.25,
  education: 0.05,
  location: 0.1,
  work_arrangement: 0.1,
  // Reserved: the weight is redistributed until preferences are implemented.
  preferences: 0,
};

/** The order criteria are reported in, so the UI is stable across jobs. */
const CRITERION_ORDER: MatchCriterion[] = [
  "required_skills",
  "preferred_skills",
  "experience",
  "education",
  "location",
  "work_arrangement",
];

type ScoredCriterion = {
  criterion: MatchCriterion;
  score: number;
  explanation: string;
};

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function normaliseText(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count === 1 ? singular : pluralForm;
}

/** Coverage of a job's skill list by the candidate's skill ids. */
function coverage(
  jobSkills: MatchJobInput["requiredSkills"],
  candidateSkillIds: Set<string>,
): { matched: number; total: number; score: number } {
  const total = jobSkills.length;
  if (total === 0) return { matched: 0, total: 0, score: 0 };
  const matched = jobSkills.filter((skill) => candidateSkillIds.has(skill.id)).length;
  return { matched, total, score: matched / total };
}

function skillCriterion(
  criterion: "required_skills" | "preferred_skills",
  jobSkills: MatchJobInput["requiredSkills"],
  candidateSkillIds: Set<string>,
): ScoredCriterion | null {
  if (jobSkills.length === 0) return null;

  const { matched, total, score } = coverage(jobSkills, candidateSkillIds);
  const kind = criterion === "required_skills" ? "required" : "preferred";

  let explanation: string;
  if (matched === 0) {
    explanation = `None of the ${total} ${kind} ${plural(total, "skill")} on this role are on your profile yet.`;
  } else if (matched === total) {
    explanation = `You have all ${total} ${kind} ${plural(total, "skill")} this role lists.`;
  } else {
    explanation = `You have ${matched} of the ${total} ${kind} ${plural(total, "skill")} this role lists.`;
  }

  return { criterion, score, explanation };
}

function experienceCriterion(
  required: number | null,
  candidateYears: number | null,
): ScoredCriterion | null {
  if (required === null) return null;
  if (required <= 0) {
    return {
      criterion: "experience",
      score: 1,
      explanation: "This role sets no minimum years of experience.",
    };
  }
  if (candidateYears === null) {
    return {
      criterion: "experience",
      score: 0,
      explanation: `This role asks for ${required} ${plural(required, "year")} of experience; your profile does not state yours yet.`,
    };
  }
  if (candidateYears >= required) {
    return {
      criterion: "experience",
      score: 1,
      explanation: `You have ${candidateYears} ${plural(candidateYears, "year")} of experience; the role asks for ${required}.`,
    };
  }
  return {
    criterion: "experience",
    score: candidateYears / required,
    explanation: `The role asks for ${required} ${plural(required, "year")} of experience; your profile shows ${candidateYears}.`,
  };
}

function educationCriterion(
  requirement: string | null | undefined,
  candidateLevel: string | null | undefined,
): ScoredCriterion | null {
  const required = normaliseText(requirement);
  if (!required) return null;

  const have = normaliseText(candidateLevel);
  if (!have) {
    return {
      criterion: "education",
      score: 0,
      explanation: `This role asks for ${requirement}; your profile does not state your education yet.`,
    };
  }

  const satisfied =
    have === required || have.includes(required) || required.includes(have);
  return {
    criterion: "education",
    score: satisfied ? 1 : 0,
    explanation: satisfied
      ? `Your education (${candidateLevel}) meets the role's requirement.`
      : `This role asks for ${requirement}; your profile lists ${candidateLevel}.`,
  };
}

function locationCriterion(
  jobLocation: string | null,
  candidateLocation: string | null,
  candidateCountry: string | null,
): ScoredCriterion | null {
  const job = normaliseText(jobLocation);
  if (!job) return null;

  const city = normaliseText(candidateLocation);
  const country = normaliseText(candidateCountry);
  if (!city && !country) {
    return {
      criterion: "location",
      score: 0,
      explanation: `This role is based in ${jobLocation}; your profile does not state a location yet.`,
    };
  }

  const matches =
    (city !== "" && (job.includes(city) || city.includes(job))) ||
    (country !== "" && job.includes(country));

  return {
    criterion: "location",
    score: matches ? 1 : 0,
    explanation: matches
      ? `The role's location (${jobLocation}) matches your profile.`
      : `The role is based in ${jobLocation}, which does not match your location.`,
  };
}

function arrangementCriterion(
  jobArrangement: MatchJobInput["workArrangement"],
  preference: MatchCandidateInput["preferredWorkArrangement"],
): ScoredCriterion | null {
  // A candidate who states no preference is not scored against this at all.
  if (!preference) return null;

  const score = jobArrangement === preference ? 1 : 0;
  const label: Record<MatchJobInput["workArrangement"], string> = {
    remote: "remote",
    hybrid: "hybrid",
    onsite: "on site",
  };

  return {
    criterion: "work_arrangement",
    score,
    explanation:
      score === 1
        ? `The role is ${label[jobArrangement]}, matching your preference.`
        : `The role is ${label[jobArrangement]}, but you prefer ${label[preference]}.`,
  };
}

/**
 * Score one candidate against one job. Deterministic and independent of order:
 * the same inputs always produce the same result.
 */
export function scoreMatchSync(
  candidate: MatchCandidateInput,
  job: MatchJobInput,
): MatchResult {
  const candidateSkillIds = new Set(candidate.skills.map((skill) => skill.id));

  const applicable = [
    skillCriterion("required_skills", job.requiredSkills, candidateSkillIds),
    skillCriterion("preferred_skills", job.preferredSkills, candidateSkillIds),
    experienceCriterion(job.minExperienceYears, candidate.yearsExperience),
    educationCriterion(job.educationRequirement, candidate.educationLevel),
    // Remote roles are location-independent, so the criterion does not apply.
    job.workArrangement === "remote"
      ? null
      : locationCriterion(job.location, candidate.location, candidate.country),
    arrangementCriterion(job.workArrangement, candidate.preferredWorkArrangement),
  ].filter((entry): entry is ScoredCriterion => entry !== null);

  const totalWeight = applicable.reduce(
    (sum, entry) => sum + CRITERION_WEIGHTS[entry.criterion],
    0,
  );

  const breakdown: MatchBreakdown[] = applicable
    .map((entry) => {
      const weight =
        totalWeight > 0 ? CRITERION_WEIGHTS[entry.criterion] / totalWeight : 0;
      return {
        criterion: entry.criterion,
        score: round(entry.score, 4),
        weight: round(weight, 4),
        contribution: round(entry.score * weight, 4),
        explanation: entry.explanation,
      };
    })
    .sort(
      (a, b) =>
        CRITERION_ORDER.indexOf(a.criterion) - CRITERION_ORDER.indexOf(b.criterion),
    );

  const total = breakdown.reduce((sum, entry) => sum + entry.contribution, 0);

  return {
    jobId: job.id,
    candidateId: candidate.id,
    score: Math.max(0, Math.min(100, Math.round(total * 100))),
    breakdown,
    provider: "deterministic",
    algorithmVersion: ALGORITHM_VERSION,
    computedAt: new Date().toISOString(),
  };
}

/** The contract's async signature. No provider is consulted today. */
export async function scoreMatch(
  candidate: MatchCandidateInput,
  job: MatchJobInput,
): Promise<MatchResult> {
  return scoreMatchSync(candidate, job);
}
