/**
 * Matching domain types. Must stay aligned with API_CONTRACT.md section 3.
 *
 * Aamir-owned (TEAM_OWNERSHIP.md). Ahmed's AI talent discovery screen imports
 * these types and the `scoreMatch` result; it never re-implements scoring.
 *
 * Protected attributes (age, gender, ethnicity, religion, disability, marital
 * status, nationality) are deliberately absent from every input below. The
 * scoring function cannot use what it is not given.
 */

export type MatchProvider = "deterministic" | "ai" | "hybrid";

export type MatchCriterion =
  | "required_skills"
  | "preferred_skills"
  | "experience"
  | "education"
  | "location"
  | "work_arrangement"
  | "preferences";

export type MatchBreakdown = {
  criterion: MatchCriterion;
  /** This criterion's own score, 0 to 1. */
  score: number;
  /** Normalised weight, 0 to 1. The applicable weights sum to 1. */
  weight: number;
  /** `score * weight`, 0 to 1. */
  contribution: number;
  /** One plain sentence a recruiter can read. */
  explanation: string;
};

export type MatchResult = {
  jobId: string;
  candidateId: string;
  /** 0 to 100, rounded. */
  score: number;
  breakdown: MatchBreakdown[];
  provider: MatchProvider;
  /** For example `det-v1`. */
  algorithmVersion: string;
  /** ISO timestamp. */
  computedAt: string;
};

export type MatchWorkArrangement = "remote" | "hybrid" | "onsite";

export type MatchSkill = {
  /** `skills.id`. */
  id: string;
  /** `skills.name`, used only to write a readable explanation. */
  name?: string;
};

export type MatchCandidateInput = {
  /** `candidate_profiles.id`. */
  id: string;
  skills: MatchSkill[];
  yearsExperience: number | null;
  location: string | null;
  country: string | null;
  preferredWorkArrangement: MatchWorkArrangement | null;
  /** Reserved: no job field states an education requirement yet. */
  educationLevel?: string | null;
};

export type MatchJobInput = {
  /** `jobs.id`. */
  id: string;
  requiredSkills: MatchSkill[];
  preferredSkills: MatchSkill[];
  minExperienceYears: number | null;
  location: string | null;
  workArrangement: MatchWorkArrangement;
  /** Reserved: no job field states an education requirement yet. */
  educationRequirement?: string | null;
};
