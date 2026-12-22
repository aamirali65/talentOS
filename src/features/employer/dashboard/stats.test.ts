import { describe, expect, it } from "vitest";
import { computeEmployerStats } from "./stats";

describe("computeEmployerStats", () => {
  it("counts only the rows it is given", () => {
    const result = computeEmployerStats({
      jobs: [{ status: "published" }, { status: "published" }, { status: "draft" }],
      applications: [
        { status: "submitted" },
        { status: "shortlisted" },
        { status: "shortlisted" },
        { status: "interview" },
        { status: "offer" },
      ],
      interviews: [{ status: "scheduled" }, { status: "cancelled" }],
    });

    expect(result).toEqual({
      jobs: { total: 3, published: 2, drafts: 1 },
      applications: { total: 5, shortlisted: 2, interviewing: 1, offers: 1 },
      upcomingInterviews: 1,
    });
  });

  it("reports zeroes for an empty workspace", () => {
    expect(computeEmployerStats({ jobs: [], applications: [], interviews: [] })).toEqual({
      jobs: { total: 0, published: 0, drafts: 0 },
      applications: { total: 0, shortlisted: 0, interviewing: 0, offers: 0 },
      upcomingInterviews: 0,
    });
  });
});
