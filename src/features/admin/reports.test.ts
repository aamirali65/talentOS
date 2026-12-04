import { describe, expect, it } from "vitest";
import { parseReportListParams, reportsHref } from "./reports";

describe("parseReportListParams", () => {
  it("defaults to every report on page one", () => {
    expect(parseReportListParams({})).toEqual({ status: "all", page: 1 });
  });

  it("keeps a known status and rejects an unknown one", () => {
    expect(parseReportListParams({ status: "reviewing" }).status).toBe("reviewing");
    expect(parseReportListParams({ status: "escalated" }).status).toBe("all");
  });

  it("clamps the page to a positive integer", () => {
    expect(parseReportListParams({ page: "0" }).page).toBe(1);
    expect(parseReportListParams({ page: "-3" }).page).toBe(1);
    expect(parseReportListParams({ page: "2.7" }).page).toBe(2);
  });
});

describe("reportsHref", () => {
  it("omits the default filter and page", () => {
    expect(reportsHref({ status: "all", page: 1 })).toBe("/admin/reports");
  });

  it("carries a real filter and page", () => {
    expect(reportsHref({ status: "open", page: 3 })).toBe(
      "/admin/reports?status=open&page=3",
    );
  });
});
