import { describe, expect, it } from "vitest";
import {
  JOB_STATUS_LABEL,
  MODERATION_LABEL,
  jobsHref,
  parseJobListParams,
} from "./jobs-list";

describe("admin job list parameters", () => {
  it("falls back to every job on page one", () => {
    expect(parseJobListParams({})).toEqual({ q: "", moderation: "all", page: 1 });
  });

  it("keeps a real moderation status and drops anything else", () => {
    expect(parseJobListParams({ moderation: "flagged" }).moderation).toBe("flagged");
    expect(parseJobListParams({ moderation: "removed" }).moderation).toBe("removed");
    expect(parseJobListParams({ moderation: "rejected" }).moderation).toBe("all");
    expect(parseJobListParams({ moderation: "" }).moderation).toBe("all");
  });

  it("treats a bad page as page one", () => {
    expect(parseJobListParams({ page: "0" }).page).toBe(1);
    expect(parseJobListParams({ page: "-3" }).page).toBe(1);
    expect(parseJobListParams({ page: "two" }).page).toBe(1);
    expect(parseJobListParams({ page: "5" }).page).toBe(5);
  });

  it("takes the first value when a parameter repeats", () => {
    expect(parseJobListParams({ q: ["alpha", "beta"] }).q).toBe("alpha");
    expect(parseJobListParams({ moderation: ["flagged", "removed"] }).moderation).toBe(
      "flagged",
    );
  });

  it("labels every value the two enums allow", () => {
    expect(Object.keys(JOB_STATUS_LABEL).sort()).toEqual([
      "archived",
      "closed",
      "draft",
      "published",
    ]);
    expect(Object.keys(MODERATION_LABEL).sort()).toEqual([
      "approved",
      "flagged",
      "pending",
      "removed",
    ]);
  });

  it("rebuilds a short URL, omitting defaults", () => {
    expect(jobsHref({})).toBe("/admin/jobs");
    expect(jobsHref({ moderation: "all", page: 1 })).toBe("/admin/jobs");
    expect(jobsHref({ q: "designer", moderation: "pending", page: 2 })).toBe(
      "/admin/jobs?q=designer&moderation=pending&page=2",
    );
  });
});
