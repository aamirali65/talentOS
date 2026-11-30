import type { FieldErrors } from "@/lib/forms";

/**
 * Validation for the candidate profile form (task 3.1).
 *
 * Pure, so the rules can be tested without a browser or a database, and shared
 * by the Server Action (the real gate) and the form markup (for `aria-invalid`,
 * never for trust). Field names match the database columns so a message can be
 * attached to the input that caused it.
 */

export const WORK_ARRANGEMENTS = ["remote", "hybrid", "onsite"] as const;
export type WorkArrangement = (typeof WORK_ARRANGEMENTS)[number];

export type ProfileValues = {
  fullName: string;
  phone: string | null;
  headline: string | null;
  summary: string | null;
  location: string | null;
  country: string | null;
  yearsExperience: number | null;
  workArrangement: WorkArrangement | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
};

function textField(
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

function integerField(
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

export function parseProfileForm(formData: FormData): {
  values: ProfileValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) fieldErrors.full_name = "Enter your name.";
  else if (fullName.length > 120)
    fieldErrors.full_name = "Keep your name under 120 characters.";

  const phone = textField(formData, "phone", 32, "Phone number", fieldErrors);
  if (phone && !/^[0-9+()\-.\s]+$/.test(phone)) {
    fieldErrors.phone = "Use digits, spaces and + ( ) - only.";
  }

  const headline = textField(formData, "headline", 160, "Headline", fieldErrors);
  const summary = textField(formData, "summary", 2000, "Summary", fieldErrors);
  const location = textField(formData, "location", 120, "Location", fieldErrors);
  const country = textField(formData, "country", 80, "Country", fieldErrors);

  const rawYears = String(formData.get("years_experience") ?? "").trim();
  let yearsExperience: number | null = null;
  if (rawYears !== "") {
    if (!/^\d{1,2}(\.\d)?$/.test(rawYears)) {
      fieldErrors.years_experience = "Use a number like 3 or 3.5.";
    } else {
      const parsed = Number(rawYears);
      if (parsed > 70) fieldErrors.years_experience = "That is more than 70 years.";
      else yearsExperience = parsed;
    }
  }

  const salaryMin = integerField(
    formData,
    "expected_salary_min",
    "Minimum salary",
    fieldErrors,
  );
  const salaryMax = integerField(
    formData,
    "expected_salary_max",
    "Maximum salary",
    fieldErrors,
  );
  if (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin) {
    fieldErrors.expected_salary_max = "The maximum must be at least the minimum.";
  }

  const rawCurrency = String(formData.get("salary_currency") ?? "")
    .trim()
    .toUpperCase();
  const currency = rawCurrency === "" ? "USD" : rawCurrency;
  if (!/^[A-Z]{3}$/.test(currency)) {
    fieldErrors.salary_currency = "Use a three-letter code, such as USD.";
  }

  const rawArrangement = String(formData.get("preferred_work_arrangement") ?? "");
  const workArrangement =
    WORK_ARRANGEMENTS.find((value) => value === rawArrangement) ?? null;
  if (rawArrangement !== "" && workArrangement === null) {
    fieldErrors.preferred_work_arrangement = "Choose one of the listed arrangements.";
  }

  return {
    values: {
      fullName,
      phone,
      headline,
      summary,
      location,
      country,
      yearsExperience,
      workArrangement,
      salaryMin,
      salaryMax,
      currency,
    },
    fieldErrors,
  };
}
