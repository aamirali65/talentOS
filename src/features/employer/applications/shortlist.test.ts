import { describe, expect, it } from "vitest";
import { APPLICATION_STATUSES } from "./list";
import { isShortlisted, SHORTLIST_STATUSES } from "./shortlist";

describe("shortlist membership", () => {
  it("includes the active consideration stages", () => {
    expect(SHORTLIST_STATUSES).toEqual(["shortlisted", "interview", "offer"]);
    for (const status of SHORTLIST_STATUSES) expect(isShortlisted(status)).toBe(true);
  });

  it("excludes early, terminal and withdrawn applications", () => {
    for (const status of APPLICATION_STATUSES) {
      if (!SHORTLIST_STATUSES.includes(status)) expect(isShortlisted(status)).toBe(false);
    }
  });
});
