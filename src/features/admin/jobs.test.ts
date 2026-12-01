import { describe, expect, it } from "vitest";
import { moderationOutcome, parseModerationIntent } from "./jobs";

const ID = "a2222222-2222-4222-8222-222222222222";

describe("moderation form intent", () => {
  it("reads each of the three decisions", () => {
    for (const decision of ["approve", "flag", "remove"] as const) {
      expect(parseModerationIntent({ id: ID, decision })).toEqual({
        ok: true,
        id: ID,
        decision,
      });
    }
  });

  it("trims the posted values before judging them", () => {
    expect(parseModerationIntent({ id: ` ${ID} `, decision: " remove " })).toMatchObject({
      ok: true,
      decision: "remove",
    });
  });

  it("refuses an id that is not a uuid, so the update cannot widen", () => {
    for (const id of ["", "all", "1", `${ID}' or true --`, undefined, null, 42]) {
      expect(parseModerationIntent({ id, decision: "approve" })).toEqual({
        ok: false,
        message: "That job could not be identified.",
      });
    }
  });

  it("refuses a decision it does not know", () => {
    for (const decision of ["publish", "delete", "pending", "", undefined]) {
      expect(parseModerationIntent({ id: ID, decision })).toEqual({
        ok: false,
        message: "That change is not one this panel can make.",
      });
    }
  });
});

describe("what a moderation decision changes", () => {
  it("maps each decision to its status", () => {
    expect(moderationOutcome("pending", "approve").status).toBe("approved");
    expect(moderationOutcome("pending", "flag").status).toBe("flagged");
    expect(moderationOutcome("pending", "remove").status).toBe("removed");
  });

  it("reports a change from any other status", () => {
    expect(moderationOutcome("removed", "approve")).toEqual({
      status: "approved",
      changes: true,
    });
    expect(moderationOutcome("approved", "flag")).toEqual({
      status: "flagged",
      changes: true,
    });
    expect(moderationOutcome("flagged", "remove")).toEqual({
      status: "removed",
      changes: true,
    });
  });

  it("reports no change when the decision repeats the current status", () => {
    expect(moderationOutcome("approved", "approve")).toEqual({
      status: "approved",
      changes: false,
    });
    expect(moderationOutcome("removed", "remove")).toEqual({
      status: "removed",
      changes: false,
    });
  });
});
