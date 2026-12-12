import { describe, expect, it } from "vitest";
import { normaliseAmount, STATUS_LABEL, STATUS_TONE } from "./list";

describe("job list presentation", () => {
  it("labels every status in sentence case", () => {
    expect(STATUS_LABEL).toEqual({
      draft: "Draft",
      published: "Published",
      closed: "Closed",
      archived: "Archived",
    });
  });

  it("gives each status a semantic text tone", () => {
    expect(STATUS_TONE.published).toContain("text-positive");
    expect(STATUS_TONE.closed).toContain("text-warning");
    expect(STATUS_TONE.draft).toContain("text-ink-secondary");
    expect(STATUS_TONE.archived).toContain("text-ink-muted");
  });
});

describe("normaliseAmount", () => {
  it("passes numbers through", () => {
    expect(normaliseAmount(80000)).toBe(80000);
  });

  it("accepts numeric strings from PostgREST", () => {
    expect(normaliseAmount("95000")).toBe(95000);
    expect(normaliseAmount("12.5")).toBe(12.5);
  });

  it("treats missing and unusable values as null", () => {
    expect(normaliseAmount(null)).toBeNull();
    expect(normaliseAmount("")).toBeNull();
    expect(normaliseAmount("not-a-number")).toBeNull();
  });
});
