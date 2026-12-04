import { describe, expect, it } from "vitest";
import { isReportReason, parseReportForm, reasonLabel, statusLabel } from "./report";

describe("isReportReason", () => {
  it("accepts the six reasons only", () => {
    expect(isReportReason("scam")).toBe(true);
    expect(isReportReason("other")).toBe(true);
    expect(isReportReason("boring")).toBe(false);
    expect(isReportReason(null)).toBe(false);
  });
});

describe("parseReportForm", () => {
  it("requires a reason", () => {
    const result = parseReportForm({});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe("reason");
  });

  it("accepts a reason with no details", () => {
    expect(parseReportForm({ reason: "spam" })).toEqual({
      ok: true,
      value: { reason: "spam", details: null },
    });
  });

  it("trims the details and stores null when blank", () => {
    expect(parseReportForm({ reason: "spam", details: "   " })).toEqual({
      ok: true,
      value: { reason: "spam", details: null },
    });
    expect(
      parseReportForm({ reason: "spam", details: "  posted fifty times  " }),
    ).toEqual({
      ok: true,
      value: { reason: "spam", details: "posted fifty times" },
    });
  });

  it("makes 'something else' explain itself", () => {
    const short = parseReportForm({ reason: "other", details: "bad" });
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.field).toBe("details");

    const long = parseReportForm({ reason: "other", details: "The salary is invented." });
    expect(long.ok).toBe(true);
  });

  it("caps the details", () => {
    const result = parseReportForm({ reason: "spam", details: "x".repeat(1001) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe("details");
  });
});

describe("labels", () => {
  it("labels a known reason and passes an unknown one through", () => {
    expect(reasonLabel("scam")).toBe("Scam or fraud");
    expect(reasonLabel("legacy.reason")).toBe("legacy.reason");
  });

  it("labels a known status and passes an unknown one through", () => {
    expect(statusLabel("open")).toBe("Open");
    expect(statusLabel("escalated")).toBe("escalated");
  });
});
