import type { FieldErrors } from "@/lib/forms";

/**
 * Validation for a work experience entry (task 3.2.1).
 *
 * Pure, so the rules can be tested without a browser or a database. The Server
 * Action is the real gate; the form only uses this for `aria-invalid`. Field
 * names match the database columns so a message can be attached to the input
 * that caused it.
 */

export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "temporary",
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export type ExperienceValues = {
  id: string | null;
  companyName: string;
  jobTitle: string;
  employmentType: EmploymentType | null;
  location: string | null;
  /** `YYYY-MM-DD`, the format the `date` column accepts. */
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
};

/** True only for a real calendar day written as `YYYY-MM-DD`. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function requiredText(
  formData: FormData,
  name: string,
  max: number,
  missing: string,
  tooLong: string,
  fieldErrors: FieldErrors,
): string {
  const raw = String(formData.get(name) ?? "").trim();
  if (raw === "") fieldErrors[name] = missing;
  else if (raw.length > max) fieldErrors[name] = tooLong;
  return raw;
}

function optionalText(
  formData: FormData,
  name: string,
  max: number,
  label: string,
  fieldErrors: FieldErrors,
): string | null {
  const raw = String(formData.get(name) ?? "").trim();
  if (raw === "") return null;
  if (raw.length > max) {
    fieldErrors[name] = `${label} must be under ${max} characters.`;
    return raw;
  }
  return raw;
}

export function parseExperienceForm(formData: FormData): {
  values: ExperienceValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const rawId = String(formData.get("id") ?? "").trim();
  const id = rawId === "" ? null : rawId;

  const companyName = requiredText(
    formData,
    "company_name",
    160,
    "Enter the company name.",
    "Keep the company name under 160 characters.",
    fieldErrors,
  );
  const jobTitle = requiredText(
    formData,
    "job_title",
    160,
    "Enter your job title.",
    "Keep the job title under 160 characters.",
    fieldErrors,
  );
  const location = optionalText(formData, "location", 120, "Location", fieldErrors);
  const description = optionalText(
    formData,
    "description",
    2000,
    "Description",
    fieldErrors,
  );

  const rawStart = String(formData.get("start_date") ?? "").trim();
  if (rawStart === "") {
    fieldErrors.start_date = "Enter a start date.";
  } else if (!isIsoDate(rawStart)) {
    fieldErrors.start_date = "Enter a real date, such as 2021-03-01.";
  } else if (rawStart < "1950-01-01") {
    fieldErrors.start_date = "That date is too far back.";
  } else if (rawStart > new Date().toISOString().slice(0, 10)) {
    fieldErrors.start_date = "The start date cannot be in the future.";
  }

  const isCurrent = formData.get("is_current") !== null;

  // A current role has no end date — the database constraint says so, and
  // silently ignoring a stray end date is kinder than refusing the save.
  const rawEnd = isCurrent ? "" : String(formData.get("end_date") ?? "").trim();
  let endDate: string | null = null;
  if (rawEnd !== "") {
    if (!isIsoDate(rawEnd)) {
      fieldErrors.end_date = "Enter a real date, such as 2023-08-31.";
    } else if (rawStart !== "" && isIsoDate(rawStart) && rawEnd < rawStart) {
      fieldErrors.end_date = "The end date must be on or after the start date.";
    } else {
      endDate = rawEnd;
    }
  } else if (!isCurrent) {
    // An open-ended role that is not marked current would read as "Present" in
    // the list while the database says it ended. Ask for the fact that settles it.
    fieldErrors.end_date = "Enter an end date, or mark this as your current role.";
  }

  const rawType = String(formData.get("employment_type") ?? "");
  const employmentType = EMPLOYMENT_TYPES.find((value) => value === rawType) ?? null;
  if (rawType !== "" && employmentType === null) {
    fieldErrors.employment_type = "Choose one of the listed types.";
  }

  return {
    values: {
      id,
      companyName,
      jobTitle,
      employmentType,
      location,
      startDate: rawStart,
      endDate,
      isCurrent,
      description,
    },
    fieldErrors,
  };
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** `2021-03-01` → `Mar 2021`. Formatted from the string so no timezone shifts it. */
export function formatMonth(isoDate: string): string {
  const [year, month] = isoDate.split("-");
  const index = Number(month) - 1;
  return `${MONTHS[index] ?? month} ${year}`;
}

export function formatDateRange(
  startDate: string,
  endDate: string | null,
  isCurrent: boolean,
): string {
  const end = isCurrent
    ? "Present"
    : endDate === null
      ? "No end date"
      : formatMonth(endDate);
  return `${formatMonth(startDate)} – ${end}`;
}
