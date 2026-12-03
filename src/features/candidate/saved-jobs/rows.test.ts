import { describe, expect, it } from "vitest";
import { pickSavedJob, type SavedJobCarrier } from "./rows";

const job = {
  id: "a1111111-1111-4111-8111-111111111111",
  title: "Backend engineer",
  location: "Lahore",
  work_arrangement: "hybrid",
  employment_type: "full_time",
  salary_min: 150000,
  salary_max: 220000,
  salary_currency: "USD",
  company: { name: "Alpha" },
};

describe("pickSavedJob", () => {
  it("normalises a single object embed", () => {
    expect(pickSavedJob(job as SavedJobCarrier)).toEqual({
      id: job.id,
      title: "Backend engineer",
      location: "Lahore",
      workArrangement: "hybrid",
      employmentType: "full_time",
      salaryMin: 150000,
      salaryMax: 220000,
      salaryCurrency: "USD",
      companyName: "Alpha",
    });
  });

  it("normalises an array embed and an array company", () => {
    const view = pickSavedJob([{ ...job, company: [{ name: "Alpha" }] }]);
    expect(view?.companyName).toBe("Alpha");
    expect(view?.title).toBe("Backend engineer");
  });

  it("returns null when the job is hidden from the public read rule", () => {
    expect(pickSavedJob(null)).toBeNull();
    expect(pickSavedJob([])).toBeNull();
  });

  it("keeps a missing company as null rather than inventing one", () => {
    const view = pickSavedJob({ ...job, company: null } as SavedJobCarrier);
    expect(view?.companyName).toBeNull();
  });
});
