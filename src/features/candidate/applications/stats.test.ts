import { describe, expect, it } from "vitest";
import {
  computeApplicationStats,
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
} from "./stats";

describe("computeApplicationStats", () => {
  it("returns zeros and an empty distribution for no applications", () => {
    const stats = computeApplicationStats([]);
    expect(stats).toEqual({
      total: 0,
      interviews: 0,
      offers: 0,
      rejected: 0,
      distribution: [],
    });
  });

  it("counts a single submitted application", () => {
    const stats = computeApplicationStats([{ status: "submitted" }]);
    expect(stats.total).toBe(1);
    expect(stats.interviews).toBe(0);
    expect(stats.distribution).toEqual([
      { status: "submitted", label: "Applied", count: 1 },
    ]);
  });

  it("separates interview, offer/hired and rejected", () => {
    const stats = computeApplicationStats([
      { status: "submitted" },
      { status: "interview" },
      { status: "offer" },
      { status: "hired" },
      { status: "rejected" },
      { status: "rejected" },
    ]);
    expect(stats.total).toBe(6);
    expect(stats.interviews).toBe(1);
    expect(stats.offers).toBe(2);
    expect(stats.rejected).toBe(2);
  });

  it("keeps the canonical enum order in the distribution", () => {
    const stats = computeApplicationStats([
      { status: "hired" },
      { status: "submitted" },
      { status: "rejected" },
      { status: "interview" },
    ]);
    expect(stats.distribution.map((entry) => entry.status)).toEqual([
      "submitted",
      "interview",
      "hired",
      "rejected",
    ]);
  });

  it("ignores unknown statuses instead of guessing", () => {
    const stats = computeApplicationStats([
      { status: "submitted" },
      { status: "not_a_real_status" },
      { status: "" },
    ]);
    expect(stats.total).toBe(1);
    expect(stats.distribution).toEqual([
      { status: "submitted", label: "Applied", count: 1 },
    ]);
  });

  it("has a label for every status in the enum", () => {
    for (const status of APPLICATION_STATUSES) {
      expect(typeof APPLICATION_STATUS_LABELS[status]).toBe("string");
      expect(APPLICATION_STATUS_LABELS[status].length).toBeGreaterThan(0);
    }
  });
});
