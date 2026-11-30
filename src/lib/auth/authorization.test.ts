import { describe, expect, it } from "vitest";
import { decideAuthorization, type ProfileRead } from "./authorization";

const candidate: ProfileRead = {
  kind: "ok",
  userId: "11111111-1111-4111-8111-111111111111",
  role: "candidate",
  isSuspended: false,
};

describe("decideAuthorization", () => {
  it("allows the matching role", () => {
    expect(decideAuthorization(candidate, ["candidate"])).toEqual({
      allowed: true,
      userId: candidate.kind === "ok" ? candidate.userId : "",
      role: "candidate",
    });
  });

  it("allows any listed role", () => {
    const result = decideAuthorization(candidate, ["candidate", "admin"]);
    expect(result.allowed).toBe(true);
  });

  it("refuses the wrong role as forbidden, not as signed out", () => {
    expect(decideAuthorization(candidate, ["employer", "admin"])).toEqual({
      allowed: false,
      reason: "forbidden",
    });
  });

  it("reports a missing session as unauthenticated", () => {
    expect(decideAuthorization({ kind: "no_session" }, ["candidate"])).toEqual({
      allowed: false,
      reason: "unauthenticated",
    });
  });

  it("reports an unreadable profile as unavailable, never as unauthenticated", () => {
    // This is the regression: a failed read used to look like a sign-out.
    expect(decideAuthorization({ kind: "unavailable" }, ["candidate"])).toEqual({
      allowed: false,
      reason: "unavailable",
    });
  });

  it("refuses a suspended account even when the role matches", () => {
    expect(
      decideAuthorization({ ...candidate, isSuspended: true }, ["candidate"]),
    ).toEqual({
      allowed: false,
      reason: "suspended",
    });
  });

  it("prefers suspended over forbidden when both apply", () => {
    expect(
      decideAuthorization(
        { kind: "ok", userId: "x", role: "employer", isSuspended: true },
        ["candidate"],
      ),
    ).toEqual({ allowed: false, reason: "suspended" });
  });

  it("refuses an empty role list", () => {
    expect(decideAuthorization(candidate, [])).toEqual({
      allowed: false,
      reason: "forbidden",
    });
  });
});
