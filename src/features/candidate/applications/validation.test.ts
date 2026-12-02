import { describe, expect, it } from "vitest";
import { MAX_COVER_LETTER, parseApplyForm } from "./validation";

const JOB = "b1111111-1111-4111-8111-111111111111";
const RESUME = "c1111111-1111-4111-8111-111111111111";

describe("apply form", () => {
  it("reads a complete application", () => {
    const { values, fieldErrors } = parseApplyForm({
      jobId: JOB,
      resumeId: RESUME,
      coverLetter: "  I have shipped three design systems.  ",
      consent: "on",
    });

    expect(fieldErrors).toEqual({});
    expect(values).toEqual({
      jobId: JOB,
      resumeId: RESUME,
      coverLetter: "I have shipped three design systems.",
    });
  });

  it("allows applying without a CV or a cover note", () => {
    const { values, fieldErrors } = parseApplyForm({ jobId: JOB, consent: "on" });
    expect(fieldErrors).toEqual({});
    expect(values.resumeId).toBeNull();
    expect(values.coverLetter).toBeNull();
  });

  it("refuses an application with no explicit consent", () => {
    for (const consent of [undefined, "", "off", "no", false]) {
      const { fieldErrors } = parseApplyForm({ jobId: JOB, consent });
      expect(fieldErrors.consent).toBe("Tick the box to confirm you want to apply.");
    }
  });

  it("accepts the HTML checkbox value and a plain true", () => {
    expect(
      parseApplyForm({ jobId: JOB, consent: "on" }).fieldErrors.consent,
    ).toBeUndefined();
    expect(
      parseApplyForm({ jobId: JOB, consent: "true" }).fieldErrors.consent,
    ).toBeUndefined();
  });

  it("refuses a job id that is not a uuid", () => {
    for (const jobId of ["", "all", "1", `${JOB}' or true --`, undefined, 42]) {
      expect(parseApplyForm({ jobId, consent: "on" }).fieldErrors.jobId).toBe(
        "That job could not be identified.",
      );
    }
  });

  it("refuses a CV id that is not a uuid", () => {
    expect(
      parseApplyForm({ jobId: JOB, resumeId: "mine", consent: "on" }).fieldErrors
        .resumeId,
    ).toBe("That CV could not be identified.");
  });

  it("caps the cover note at the documented length", () => {
    expect(
      parseApplyForm({
        jobId: JOB,
        consent: "on",
        coverLetter: "a".repeat(MAX_COVER_LETTER),
      }).fieldErrors.coverLetter,
    ).toBeUndefined();

    expect(
      parseApplyForm({
        jobId: JOB,
        consent: "on",
        coverLetter: "a".repeat(MAX_COVER_LETTER + 1),
      }).fieldErrors.coverLetter,
    ).toBe(`Keep the cover note to ${MAX_COVER_LETTER} characters or fewer.`);
  });
});
