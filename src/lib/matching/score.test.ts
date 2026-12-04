import { describe, expect, it } from "vitest";
import {
  ALGORITHM_VERSION,
  CRITERION_WEIGHTS,
  scoreMatch,
  scoreMatchSync,
} from "./score";
import type { MatchCandidateInput, MatchJobInput } from "@/types/matching";

function candidate(overrides: Partial<MatchCandidateInput> = {}): MatchCandidateInput {
  return {
    id: "candidate-1",
    skills: [
      { id: "ts", name: "TypeScript" },
      { id: "react", name: "React" },
      { id: "sql", name: "SQL" },
    ],
    yearsExperience: 4,
    location: "Lahore",
    country: "Pakistan",
    preferredWorkArrangement: "hybrid",
    ...overrides,
  };
}

function job(overrides: Partial<MatchJobInput> = {}): MatchJobInput {
  return {
    id: "job-1",
    requiredSkills: [
      { id: "ts", name: "TypeScript" },
      { id: "react", name: "React" },
    ],
    preferredSkills: [{ id: "sql", name: "SQL" }],
    minExperienceYears: 3,
    location: "Lahore",
    workArrangement: "hybrid",
    ...overrides,
  };
}

function byCriterion(result: ReturnType<typeof scoreMatchSync>) {
  return new Map(result.breakdown.map((entry) => [entry.criterion, entry]));
}

describe("scoreMatch", () => {
  it("scores a fully matching profile at 100 and names the algorithm", () => {
    const result = scoreMatchSync(candidate(), job());

    expect(result.score).toBe(100);
    expect(result.provider).toBe("deterministic");
    expect(result.algorithmVersion).toBe(ALGORITHM_VERSION);
    expect(result.jobId).toBe("job-1");
    expect(result.candidateId).toBe("candidate-1");
    expect(new Date(result.computedAt).toString()).not.toBe("Invalid Date");
  });

  it("uses the published weights when every criterion applies", () => {
    const result = scoreMatchSync(
      candidate({ educationLevel: "BSc Computer Science" }),
      job({ educationRequirement: "BSc Computer Science" }),
    );
    const criteria = byCriterion(result);

    expect(criteria.get("required_skills")?.weight).toBeCloseTo(0.35, 4);
    expect(criteria.get("preferred_skills")?.weight).toBeCloseTo(0.15, 4);
    expect(criteria.get("experience")?.weight).toBeCloseTo(0.25, 4);
    expect(criteria.get("education")?.weight).toBeCloseTo(0.05, 4);
    expect(criteria.get("location")?.weight).toBeCloseTo(0.1, 4);
    expect(criteria.get("work_arrangement")?.weight).toBeCloseTo(0.1, 4);
  });

  it("scores required-skill coverage and explains the gap", () => {
    const result = scoreMatchSync(
      candidate({ skills: [{ id: "ts", name: "TypeScript" }] }),
      job(),
    );
    const entry = byCriterion(result).get("required_skills");

    expect(entry?.score).toBe(0.5);
    expect(entry?.explanation).toBe(
      "You have 1 of the 2 required skills this role lists.",
    );
    expect(result.score).toBeLessThan(100);
  });

  it("does not penalise a candidate who is over-qualified in years", () => {
    const result = scoreMatchSync(
      candidate({ yearsExperience: 12 }),
      job({ minExperienceYears: 2 }),
    );

    expect(byCriterion(result).get("experience")?.score).toBe(1);
    expect(result.score).toBe(100);
  });

  it("scores under-qualified experience proportionally, not as a rejection", () => {
    const result = scoreMatchSync(
      candidate({ yearsExperience: 1 }),
      job({ minExperienceYears: 4 }),
    );

    expect(byCriterion(result).get("experience")?.score).toBe(0.25);
    expect(result.score).toBeGreaterThan(0);
  });

  it("excludes location for a remote role and renormalises the weights", () => {
    const result = scoreMatchSync(
      candidate({ location: "Karachi" }),
      job({ workArrangement: "remote", location: "Berlin" }),
    );
    const criteria = byCriterion(result);

    expect(criteria.has("location")).toBe(false);
    const sum = result.breakdown.reduce((total, entry) => total + entry.weight, 0);
    expect(sum).toBeCloseTo(1, 3);
    expect(criteria.get("work_arrangement")?.explanation).toBe(
      "The role is remote, but you prefer hybrid.",
    );
  });

  it("excludes work arrangement when the candidate states no preference", () => {
    const result = scoreMatchSync(candidate({ preferredWorkArrangement: null }), job());

    expect(byCriterion(result).has("work_arrangement")).toBe(false);
  });

  it("ignores education when the job states no requirement", () => {
    const result = scoreMatchSync(candidate(), job());
    expect(byCriterion(result).has("education")).toBe(false);
  });

  it("returns a safe zero rather than NaN when nothing applies", () => {
    const result = scoreMatchSync(
      candidate({
        skills: [],
        yearsExperience: null,
        location: null,
        country: null,
        preferredWorkArrangement: null,
      }),
      {
        id: "job-empty",
        requiredSkills: [],
        preferredSkills: [],
        minExperienceYears: null,
        location: null,
        workArrangement: "remote",
      },
    );

    expect(result.score).toBe(0);
    expect(result.breakdown).toEqual([]);
    expect(Number.isNaN(result.score)).toBe(false);
  });

  it("reports criteria in a stable order every time", () => {
    const first = scoreMatchSync(candidate(), job()).breakdown.map(
      (entry) => entry.criterion,
    );
    const second = scoreMatchSync(candidate(), job()).breakdown.map(
      (entry) => entry.criterion,
    );

    expect(first).toEqual(second);
    expect(first).toEqual([
      "required_skills",
      "preferred_skills",
      "experience",
      "location",
      "work_arrangement",
    ]);
  });

  it("keeps the reserved preferences weight at zero", () => {
    expect(CRITERION_WEIGHTS.preferences).toBe(0);
    const total =
      CRITERION_WEIGHTS.required_skills +
      CRITERION_WEIGHTS.preferred_skills +
      CRITERION_WEIGHTS.experience +
      CRITERION_WEIGHTS.education +
      CRITERION_WEIGHTS.location +
      CRITERION_WEIGHTS.work_arrangement;
    expect(total).toBeCloseTo(1, 10);
  });

  it("honours the async contract signature", async () => {
    const result = await scoreMatch(candidate(), job());
    expect(result.score).toBe(100);
  });
});
