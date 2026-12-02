import { describe, expect, it } from "vitest";
import { canWithdraw, statusTone } from "./tracking";

describe("canWithdraw", () => {
  it("allows withdrawal while an application is still active", () => {
    for (const status of [
      "submitted",
      "under_review",
      "shortlisted",
      "interview",
      "offer",
    ]) {
      expect(canWithdraw(status), status).toBe(true);
    }
  });

  it("refuses to withdraw a terminal application", () => {
    for (const status of ["hired", "rejected", "withdrawn"]) {
      expect(canWithdraw(status), status).toBe(false);
    }
  });

  it("refuses an unknown or empty status", () => {
    expect(canWithdraw("garbage")).toBe(false);
    expect(canWithdraw("")).toBe(false);
  });
});

describe("statusTone", () => {
  it("maps interview to the brand tone", () => {
    expect(statusTone("interview")).toBe("brand");
  });

  it("maps offer and hired to positive", () => {
    expect(statusTone("offer")).toBe("positive");
    expect(statusTone("hired")).toBe("positive");
  });

  it("maps rejected to negative", () => {
    expect(statusTone("rejected")).toBe("negative");
  });

  it("keeps everything else neutral, including an unknown status", () => {
    expect(statusTone("submitted")).toBe("neutral");
    expect(statusTone("withdrawn")).toBe("neutral");
    expect(statusTone("wat")).toBe("neutral");
  });
});
