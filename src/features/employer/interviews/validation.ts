import type { FieldErrors } from "@/lib/forms";

/** Interview form rules (task 7.1), tested without a browser or database. */
export const INTERVIEW_MODES = ["video", "phone", "onsite"] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];

export type InterviewValues = {
  scheduledAt: string;
  durationMinutes: number;
  mode: InterviewMode;
  location: string | null;
  meetingUrl: string | null;
  notes: string | null;
};

function optionalText(
  formData: FormData,
  name: string,
  max: number,
  label: string,
  fieldErrors: FieldErrors,
): string | null {
  const raw = String(formData.get(name) ?? "").trim();
  if (raw === "") return null;
  if (raw.length > max) fieldErrors[name] = `${label} must be under ${max} characters.`;
  return raw;
}

export function parseInterviewForm(
  formData: FormData,
  now: Date = new Date(),
): { values: InterviewValues; fieldErrors: FieldErrors } {
  const fieldErrors: FieldErrors = {};

  const rawDate = String(formData.get("scheduled_at") ?? "").trim();
  let scheduledAt: string | null = null;
  if (!rawDate) {
    fieldErrors.scheduled_at = "Choose a date and time.";
  } else {
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) {
      fieldErrors.scheduled_at = "Use a real date and time.";
    } else if (parsed.getTime() <= now.getTime()) {
      fieldErrors.scheduled_at = "Choose a time in the future.";
    } else {
      scheduledAt = parsed.toISOString();
    }
  }

  const rawDuration = String(formData.get("duration_minutes") ?? "60").trim();
  const duration = Number(rawDuration);
  if (
    !/^\d+$/.test(rawDuration) ||
    !Number.isInteger(duration) ||
    duration < 15 ||
    duration > 480
  ) {
    fieldErrors.duration_minutes = "Use a whole number of minutes from 15 to 480.";
  }

  const rawMode = String(formData.get("mode") ?? "video").trim() || "video";
  const mode = (INTERVIEW_MODES as readonly string[]).includes(rawMode)
    ? (rawMode as InterviewMode)
    : "video";
  if (!(INTERVIEW_MODES as readonly string[]).includes(rawMode)) {
    fieldErrors.mode = "Choose one of the listed modes.";
  }

  const location = optionalText(formData, "location", 200, "Location", fieldErrors);
  const meetingUrl = optionalText(
    formData,
    "meeting_url",
    300,
    "Meeting link",
    fieldErrors,
  );
  const notes = optionalText(formData, "notes", 1000, "Notes", fieldErrors);

  if (meetingUrl) {
    let valid = false;
    try {
      const url = new URL(meetingUrl);
      valid = url.protocol === "http:" || url.protocol === "https:";
    } catch {
      valid = false;
    }
    if (!valid)
      fieldErrors.meeting_url = "Use a full address starting with http or https.";
  }

  return {
    values: {
      scheduledAt: scheduledAt ?? "",
      durationMinutes: duration,
      mode,
      location,
      meetingUrl,
      notes,
    },
    fieldErrors,
  };
}
