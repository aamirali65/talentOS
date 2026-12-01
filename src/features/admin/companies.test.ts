import { describe, expect, it } from "vitest";
import { parseVerificationIntent, verificationOutcome } from "./companies";

const ID = "9a7f2b40-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

describe("verification form intent", () => {
  it("reads a verify request", () => {
    expect(parseVerificationIntent({ id: ID, decision: "verify" })).toEqual({
      ok: true,
      id: ID,
      decision: "verify",
    });
  });

  it("reads a reject request", () => {
    expect(parseVerificationIntent({ id: ID, decision: "reject" })).toEqual({
      ok: true,
      id: ID,
      decision: "reject",
    });
  });

  it("trims the posted values before judging them", () => {
    expect(
      parseVerificationIntent({ id: ` ${ID} `, decision: " verify " }),
    ).toMatchObject({
      ok: true,
      decision: "verify",
    });
  });

  it("refuses an id that is not a uuid, so the update cannot widen", () => {
    for (const id of ["", "all", "1", `${ID}' or true --`, undefined, null, 42]) {
      expect(parseVerificationIntent({ id, decision: "verify" })).toEqual({
        ok: false,
        message: "That company could not be identified.",
      });
    }
  });

  it("refuses a decision it does not know", () => {
    for (const decision of ["approve", "delete", "", undefined]) {
      expect(parseVerificationIntent({ id: ID, decision })).toEqual({
        ok: false,
        message: "That change is not one this panel can make.",
      });
    }
  });
});

describe("what a decision changes", () => {
  it("verifies from any status that is not already verified", () => {
    expect(verificationOutcome("unverified", "verify")).toEqual({
      status: "verified",
      changes: true,
    });
    expect(verificationOutcome("pending", "verify")).toEqual({
      status: "verified",
      changes: true,
    });
    expect(verificationOutcome("rejected", "verify")).toEqual({
      status: "verified",
      changes: true,
    });
  });

  it("rejects from any status that is not already rejected", () => {
    expect(verificationOutcome("unverified", "reject")).toEqual({
      status: "rejected",
      changes: true,
    });
    expect(verificationOutcome("verified", "reject")).toEqual({
      status: "rejected",
      changes: true,
    });
  });

  it("reports no change when the decision repeats the current status", () => {
    expect(verificationOutcome("verified", "verify")).toEqual({
      status: "verified",
      changes: false,
    });
    expect(verificationOutcome("rejected", "reject")).toEqual({
      status: "rejected",
      changes: false,
    });
  });
});
