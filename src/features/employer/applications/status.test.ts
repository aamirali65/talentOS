import { describe, expect, it } from "vitest";
import { APPLICATION_STATUSES } from "./list";
import { canTransitionApplication, nextApplicationStatuses } from "./status";

describe("application status transitions", () => {
  it("follows the database's one-step pipeline", () => {
    expect(nextApplicationStatuses("submitted")).toEqual(["under_review", "rejected"]);
    expect(nextApplicationStatuses("under_review")).toEqual(["shortlisted", "rejected"]);
    expect(nextApplicationStatuses("shortlisted")).toEqual(["interview", "rejected"]);
    expect(nextApplicationStatuses("interview")).toEqual(["offer", "rejected"]);
    expect(nextApplicationStatuses("offer")).toEqual(["hired", "rejected"]);
  });

  it("treats hired, rejected and withdrawn as terminal", () => {
    for (const status of ["hired", "rejected", "withdrawn"] as const) {
      expect(nextApplicationStatuses(status)).toEqual([]);
    }
  });

  it("refuses skipped stages and backwards moves", () => {
    expect(canTransitionApplication("submitted", "shortlisted")).toBe(false);
    expect(canTransitionApplication("interview", "submitted")).toBe(false);
    expect(canTransitionApplication("offer", "offer")).toBe(false);
  });

  it("covers every status in the contract", () => {
    for (const status of APPLICATION_STATUSES) {
      expect(nextApplicationStatuses(status)).toBeDefined();
    }
  });
});
