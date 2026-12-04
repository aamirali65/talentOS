import { describe, expect, it } from "vitest";
import { rankJobs, topReasons, type RankableJob } from "./ranking";
import type { MatchCandidateInput } from "@/types/matching";

const candidate: MatchCandidateInput = {
  id: "candidate-1",
  skills: [
    { id: "ts", name: "TypeScript" },
    { id: "react", name: "React" },
  ],
  yearsExperience: 4,
  location: "Lahore",
  country: "Pakistan",
  preferredWorkArrangement: "hybrid",
};

function job(overrides: Partial<RankableJob> = {}): RankableJob {
  return {
    id: "job-1",
    title: "Frontend engineer",
    location: "Lahore",
    workArrangement: "hybrid",
    employmentType: "full_time",
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: null,
    companyName: "Acme",
    requiredSkills: [
      { id: "ts", name: "TypeScript" },
      { id: "react", name: "React" },
    ],
    preferredSkills: [],
    minExperienceYears: 3,
    ...overrides,
  };
}

describe("rankJobs", () => {
  it("orders by score and caps the list at the limit", () => {
    const ranked = rankJobs(
      candidate,
      [
        job({ id: "weak", title: "Weak", requiredSkills: [{ id: "go", name: "Go" }] }),
        job({ id: "strong", title: "Strong" }),
      ],
      1,
    );

    expect(ranked).toHaveLength(1);
    expect(ranked[0].job.id).toBe("strong");
    expect(ranked[0].result.score).toBeGreaterThan(0);
  });

  it("never removes a low-scoring job from the ordering", () => {
    const ranked = rankJobs(
      candidate,
      [
        job({ id: "strong" }),
        job({ id: "weak", requiredSkills: [{ id: "go", name: "Go" }] }),
      ],
      10,
    );

    expect(ranked.map((entry) => entry.job.id)).toEqual(["strong", "weak"]);
  });

  it("breaks an equal score by title so the order is stable", () => {
    const ranked = rankJobs(
      candidate,
      [job({ id: "b", title: "Beta" }), job({ id: "a", title: "Alpha" })],
      10,
    );

    expect(ranked.map((entry) => entry.job.title)).toEqual(["Alpha", "Beta"]);
  });
});

describe("topReasons", () => {
  it("returns the strongest contributions first, and respects the count", () => {
    const [best] = rankJobs(candidate, [job()], 1);
    const reasons = topReasons(best.result, 2);

    expect(reasons).toHaveLength(2);
    expect(reasons[0].contribution).toBeGreaterThanOrEqual(reasons[1].contribution);
    expect(reasons[0].explanation.length).toBeGreaterThan(0);
  });
});
