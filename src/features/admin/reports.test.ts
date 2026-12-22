import { describe, expect, it } from "vitest";
import {
  parseReportListParams,
  parseReportStatusIntent,
  reportControlLabel,
  reportMoves,
  reportStatusNotice,
  reportsHref,
} from "./reports";

const REPORT_ID = "0b8f7a52-3f0e-4a43-9d7d-6f5b8c2e9a11";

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

describe("reportMoves", () => {
  it("offers the moves an open report allows", () => {
    expect(reportMoves("open").map((move) => move.status)).toEqual([
      "reviewing",
      "resolved",
      "dismissed",
    ]);
    expect(reportMoves("open")[0].label).toBe("Start review");
  });

  it("does not offer a move to the status the report is already in", () => {
    expect(reportMoves("reviewing").map((move) => move.status)).toEqual([
      "resolved",
      "dismissed",
    ]);
    expect(reportMoves("resolved").map((move) => move.status)).toEqual(["open"]);
    expect(reportMoves("resolved")[0].label).toBe("Reopen");
  });

  it("renders no control for a stored value it does not know", () => {
    expect(reportMoves("escalated")).toEqual([]);
  });
});

describe("parseReportStatusIntent", () => {
  it("accepts a uuid and a known status", () => {
    expect(parseReportStatusIntent({ id: REPORT_ID, status: "resolved" })).toEqual({
      ok: true,
      id: REPORT_ID,
      status: "resolved",
    });
  });

  it("trims the id", () => {
    const result = parseReportStatusIntent({ id: ` ${REPORT_ID} `, status: "open" });
    expect(result.ok && result.id).toBe(REPORT_ID);
  });

  it("refuses an id that is not a uuid", () => {
    for (const id of ["", "report-1", null, 42]) {
      const result = parseReportStatusIntent({ id, status: "resolved" });
      expect(result.ok).toBe(false);
    }
  });

  it("refuses a status outside the four the database accepts", () => {
    for (const status of ["closed", "RESOLVED", "", null]) {
      const result = parseReportStatusIntent({ id: REPORT_ID, status });
      expect(result.ok).toBe(false);
    }
  });
});

describe("reportStatusNotice", () => {
  it("says what happened without claiming more than the database did", () => {
    expect(reportStatusNotice("open")).toContain("reopened");
    expect(reportStatusNotice("reviewing")).toContain("being reviewed");
    expect(reportStatusNotice("resolved")).toContain("audit log");
    expect(reportStatusNotice("dismissed")).toContain("audit log");
  });
});

describe("reportControlLabel", () => {
  it("names the report a button acts on", () => {
    expect(reportControlLabel("Spam", "Job: Alpha Published Role")).toBe(
      "Spam on Job: Alpha Published Role",
    );
  });
});
