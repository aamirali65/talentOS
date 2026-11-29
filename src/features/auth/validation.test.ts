import { describe, expect, it } from "vitest";
import {
  normaliseEmail,
  parseSignupRole,
  safeNextPath,
  validateEmail,
  validateFullName,
  validatePassword,
} from "./validation";

describe("validateEmail", () => {
  it("rejects an empty value", () => {
    expect(validateEmail("")).toBe("Enter your email address.");
  });

  it("rejects a value without a domain", () => {
    expect(validateEmail("someone@example")).toBe("Enter a valid email address.");
  });

  it("rejects internal whitespace", () => {
    expect(validateEmail("some one@example.test")).toBe("Enter a valid email address.");
  });

  it("accepts a normal address", () => {
    expect(validateEmail("Candidate.A@Example.test")).toBeNull();
  });

  it("normalises case and surrounding space", () => {
    expect(normaliseEmail("  A@B.test  ")).toBe("a@b.test");
  });
});

describe("validatePassword", () => {
  it("rejects short passwords", () => {
    expect(validatePassword("short")).toBe("Use at least 8 characters.");
  });

  it("rejects passwords past the bcrypt limit", () => {
    expect(validatePassword("a".repeat(73))).toBe("Use at most 72 characters.");
  });

  it("accepts eight characters", () => {
    expect(validatePassword("12345678")).toBeNull();
  });
});

describe("validateFullName", () => {
  it("rejects whitespace only", () => {
    expect(validateFullName("   ")).toBe("Enter your name.");
  });

  it("accepts a name", () => {
    expect(validateFullName("  Aamir Ali ")).toBeNull();
  });
});

describe("parseSignupRole", () => {
  it("accepts the two signup roles", () => {
    expect(parseSignupRole("candidate")).toBe("candidate");
    expect(parseSignupRole("employer")).toBe("employer");
  });

  it("refuses admin, which a signup may never choose", () => {
    expect(parseSignupRole("admin")).toBeNull();
  });

  it("refuses a missing role", () => {
    expect(parseSignupRole(null)).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("keeps a same-origin path", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
  });

  it("collapses an absolute URL", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
  });

  it("collapses a protocol-relative path", () => {
    expect(safeNextPath("//evil.example")).toBe("/");
  });

  it("falls back when empty", () => {
    expect(safeNextPath(null)).toBe("/");
  });
});
