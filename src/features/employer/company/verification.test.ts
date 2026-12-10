import { describe, expect, it } from "vitest";
import { canRequestVerification, parseVerificationForm } from "./verification";

describe("canRequestVerification", () => {
  it("allows a submission only from unverified or rejected", () => {
    expect(canRequestVerification("unverified")).toBe(true);
    expect(canRequestVerification("rejected")).toBe(true);
    expect(canRequestVerification("pending")).toBe(false);
    expect(canRequestVerification("verified")).toBe(false);
  });
});

describe("parseVerificationForm", () => {
  function form(value: string): FormData {
    const data = new FormData();
    data.set("notes", value);
    return data;
  }

  it("turns a blank note into null", () => {
    expect(parseVerificationForm(form("   "))).toEqual({ notes: null, fieldErrors: {} });
  });

  it("trims and keeps a real note", () => {
    expect(parseVerificationForm(form("  Registered in 2019  ")).notes).toBe(
      "Registered in 2019",
    );
  });

  it("refuses a note over 1000 characters", () => {
    const { fieldErrors } = parseVerificationForm(form("x".repeat(1001)));
    expect(fieldErrors.notes).toBe("Keep your note under 1000 characters.");
  });
});
