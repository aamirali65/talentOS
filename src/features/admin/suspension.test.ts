import { describe, expect, it } from "vitest";
import { decideSuspension, parseSuspensionIntent } from "./suspension";

const ID = "3f0c0c62-8a2e-4b4e-9c55-0f3f6a1d2b10";

describe("suspension form intent", () => {
  it("reads a suspend request", () => {
    expect(parseSuspensionIntent({ id: ID, action: "suspend" })).toEqual({
      ok: true,
      id: ID,
      suspend: true,
    });
  });

  it("reads a restore request", () => {
    expect(parseSuspensionIntent({ id: ID, action: "restore" })).toEqual({
      ok: true,
      id: ID,
      suspend: false,
    });
  });

  it("trims the posted values before judging them", () => {
    expect(parseSuspensionIntent({ id: ` ${ID} `, action: " suspend " })).toMatchObject({
      ok: true,
      suspend: true,
    });
  });

  it("refuses an id that is not a uuid, so the update cannot widen", () => {
    for (const id of ["", "all", "1", `${ID}' or true --`, undefined, null, 42]) {
      expect(parseSuspensionIntent({ id, action: "suspend" })).toEqual({
        ok: false,
        message: "That account could not be identified.",
      });
    }
  });

  it("refuses an action it does not know", () => {
    for (const action of ["delete", "promote", "", undefined]) {
      expect(parseSuspensionIntent({ id: ID, action })).toEqual({
        ok: false,
        message: "That change is not one this panel can make.",
      });
    }
  });
});

describe("who can be suspended", () => {
  const actorId = "11111111-1111-4111-8111-111111111111";
  const targetId = "22222222-2222-4222-8222-222222222222";

  it("allows a candidate or an employer", () => {
    expect(
      decideSuspension({ actorId, targetId, targetRole: "candidate", suspend: true }),
    ).toEqual({ ok: true });
    expect(
      decideSuspension({ actorId, targetId, targetRole: "employer", suspend: true }),
    ).toEqual({ ok: true });
  });

  it("allows restoring either of them", () => {
    expect(
      decideSuspension({ actorId, targetId, targetRole: "candidate", suspend: false }),
    ).toEqual({ ok: true });
  });

  it("refuses to suspend the signed-in administrator", () => {
    expect(
      decideSuspension({
        actorId,
        targetId: actorId,
        targetRole: "admin",
        suspend: true,
      }),
    ).toEqual({ ok: false, message: "You cannot suspend your own account." });
  });

  it("refuses to suspend any other administrator", () => {
    expect(
      decideSuspension({ actorId, targetId, targetRole: "admin", suspend: true }),
    ).toEqual({
      ok: false,
      message: "Administrator accounts cannot be suspended from this panel.",
    });
  });
});
