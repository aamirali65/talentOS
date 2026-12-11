import { describe, expect, it } from "vitest";
import { applicationsHref, parseApplicationListParams } from "./list";

describe("parseApplicationListParams", () => {
  it("defaults to all statuses and page one", () => {
    expect(parseApplicationListParams({})).toEqual({ status: "all", page: 1 });
  });

  it("accepts a known status and a valid page", () => {
    expect(parseApplicationListParams({ status: "under_review", page: "3" })).toEqual({
      status: "under_review",
      page: 3,
    });
  });

  it("ignores unknown statuses and bad pages", () => {
    expect(parseApplicationListParams({ status: "verified", page: "-2" })).toEqual({
      status: "all",
      page: 1,
    });
    expect(parseApplicationListParams({ status: ["shortlisted", "hired"] })).toEqual({
      status: "shortlisted",
      page: 1,
    });
  });
});

describe("applicationsHref", () => {
  it("keeps the URL short by omitting defaults", () => {
    expect(applicationsHref("job-1", { status: "all", page: 1 })).toBe(
      "/employer/jobs/job-1/applications",
    );
  });

  it("keeps a filter and page in the URL", () => {
    expect(applicationsHref("job-1", { status: "shortlisted", page: 2 })).toBe(
      "/employer/jobs/job-1/applications?status=shortlisted&page=2",
    );
  });
});
