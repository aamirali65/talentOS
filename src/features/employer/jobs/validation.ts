import type { FieldErrors } from "@/lib/forms";
import type { EmploymentType, WorkArrangement } from "@/lib/jobs/discovery";

/**
 * Validation for the create/edit job form (Ahmed Phase 3, task 3.2). Pure, so
 * the rules are tested without a browser or a database, and shared by the
 * Server Actions (the real gate) and the form markup (for `aria-invalid`).
 *
 * Status and moderation are intentionally absent: a new job starts as `draft`
 * in the database, and moving it to `published` is a separate task.
 */
export const WORK_ARRANGEMENTS = ["remote", "hybrid", "onsite"] as const;
export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "temporary",
] as const;

export type JobValues = {
  title: string;
  description: string;
  location: string | null;
  workArrangement: WorkArrangement;
  employmentType: EmploymentType;
  experienceLevel: string | null;
  minExperienceYears: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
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

function moneyField(
  formData: FormData,
  name: string,
  label: string,
  fieldErrors: FieldErrors,
): number | null {
  const raw = String(formData.get(name) ?? "").trim();
  if (raw === "") return null;
  if (!/^\d+$/.test(raw)) {
    fieldErrors[name] = `${label} must be a whole number.`;
    return null;
  }
  const value = Number(raw);
  if (value > 100_000_000) {
    fieldErrors[name] = `${label} is too large.`;
    return null;
  }
  return value;
}

export function parseJobForm(formData: FormData): {
  values: JobValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const title = String(formData.get("title") ?? "").trim();
  if (!title) fieldErrors.title = "Enter a job title.";
  else if (title.length > 160) fieldErrors.title = "Keep the title under 160 characters.";

  const description = String(formData.get("description") ?? "").trim();
  if (!description) fieldErrors.description = "Describe the role.";
  else if (description.length > 5000)
    fieldErrors.description = "Keep the description under 5000 characters.";

  const location = optionalText(formData, "location", 120, "Location", fieldErrors);
  const experienceLevel = optionalText(
    formData,
    "experience_level",
    80,
    "Experience level",
    fieldErrors,
  );

  const rawArrangement =
    String(formData.get("work_arrangement") ?? "").trim() || "onsite";
  const workArrangement = (WORK_ARRANGEMENTS as readonly string[]).includes(
    rawArrangement,
  )
    ? (rawArrangement as WorkArrangement)
    : "onsite";
  if (
    rawArrangement !== "onsite" &&
    !(WORK_ARRANGEMENTS as readonly string[]).includes(rawArrangement)
  ) {
    fieldErrors.work_arrangement = "Choose one of the listed arrangements.";
  }

  const rawEmployment =
    String(formData.get("employment_type") ?? "").trim() || "full_time";
  const employmentType = (EMPLOYMENT_TYPES as readonly string[]).includes(rawEmployment)
    ? (rawEmployment as EmploymentType)
    : "full_time";
  if (
    rawEmployment !== "full_time" &&
    !(EMPLOYMENT_TYPES as readonly string[]).includes(rawEmployment)
  ) {
    fieldErrors.employment_type = "Choose one of the listed employment types.";
  }

  const rawYears = String(formData.get("min_experience_years") ?? "").trim();
  let minExperienceYears: number | null = null;
  if (rawYears !== "") {
    if (!/^\d{1,2}(\.\d)?$/.test(rawYears) || Number(rawYears) > 70) {
      fieldErrors.min_experience_years = "Use a number like 3 or 3.5, up to 70.";
    } else {
      minExperienceYears = Number(rawYears);
    }
  }

  const salaryMin = moneyField(formData, "salary_min", "Minimum salary", fieldErrors);
  const salaryMax = moneyField(formData, "salary_max", "Maximum salary", fieldErrors);
  if (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin) {
    fieldErrors.salary_max = "The maximum must be at least the minimum.";
  }

  const currency =
    String(formData.get("salary_currency") ?? "")
      .trim()
      .toUpperCase() || "USD";
  if (!/^[A-Z]{3}$/.test(currency)) {
    fieldErrors.salary_currency = "Use a three-letter code, such as USD.";
  }

  return {
    values: {
      title,
      description,
      location,
      workArrangement,
      employmentType,
      experienceLevel,
      minExperienceYears,
      salaryMin,
      salaryMax,
      currency,
    },
    fieldErrors,
  };
}
