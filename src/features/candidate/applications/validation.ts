import type { FieldErrors } from "@/lib/forms";

/**
 * What the apply form meant. The consent box is part of the shape, not a UI
 * courtesy: the database constraint refuses an application without it, and this
 * parser refuses it one step earlier with a message the candidate can read.
 */

export const MAX_COVER_LETTER = 2000;

export type ApplyValues = {
  jobId: string;
  resumeId: string | null;
  coverLetter: string | null;
};

export type ApplyFormInput = {
  jobId?: unknown;
  resumeId?: unknown;
  coverLetter?: unknown;
  consent?: unknown;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseApplyForm(raw: ApplyFormInput): {
  values: ApplyValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const jobId = typeof raw.jobId === "string" ? raw.jobId.trim() : "";
  if (!UUID.test(jobId)) {
    fieldErrors.jobId = "That job could not be identified.";
  }

  const consent = typeof raw.consent === "string" ? raw.consent : "";
  if (consent !== "on" && consent !== "true") {
    fieldErrors.consent = "Tick the box to confirm you want to apply.";
  }

  const resume = typeof raw.resumeId === "string" ? raw.resumeId.trim() : "";
  let resumeId: string | null = null;
  if (resume) {
    if (UUID.test(resume)) resumeId = resume;
    else fieldErrors.resumeId = "That CV could not be identified.";
  }

  const cover = typeof raw.coverLetter === "string" ? raw.coverLetter.trim() : "";
  if (cover.length > MAX_COVER_LETTER) {
    fieldErrors.coverLetter = `Keep the cover note to ${MAX_COVER_LETTER} characters or fewer.`;
  }

  return {
    values: { jobId, resumeId, coverLetter: cover || null },
    fieldErrors,
  };
}
