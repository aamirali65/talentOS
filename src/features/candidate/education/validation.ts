import type { FieldErrors } from "@/lib/forms";
import { formatYear, isIsoDate } from "@/lib/dates";

/**
 * Validation for an education entry (task 3.2.2).
 *
 * Pure, so the rules can be tested without a browser or a database. Both dates
 * are optional in the schema, because a candidate may only remember the years,
 * and the order rule only applies when both are present.
 */

export type EducationValues = {
  id: string | null;
  institution: string;
  degree: string | null;
  fieldOfStudy: string | null;
  startDate: string | null;
  endDate: string | null;
  grade: string | null;
  description: string | null;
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
  if (raw.length > max) {
    fieldErrors[name] = `${label} must be under ${max} characters.`;
    return raw;
  }
  return raw;
}

export function parseEducationForm(formData: FormData): {
  values: EducationValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const rawId = String(formData.get("id") ?? "").trim();
  const id = rawId === "" ? null : rawId;

  const institution = String(formData.get("institution") ?? "").trim();
  if (institution === "") fieldErrors.institution = "Enter the school or university.";
  else if (institution.length > 160)
    fieldErrors.institution = "Keep the institution name under 160 characters.";

  const degree = optionalText(formData, "degree", 160, "Degree", fieldErrors);
  const fieldOfStudy = optionalText(
    formData,
    "field_of_study",
    160,
    "Field of study",
    fieldErrors,
  );
  const grade = optionalText(formData, "grade", 64, "Grade", fieldErrors);
  const description = optionalText(
    formData,
    "description",
    2000,
    "Description",
    fieldErrors,
  );

  const today = new Date().toISOString().slice(0, 10);

  const rawStart = String(formData.get("start_date") ?? "").trim();
  let startDate: string | null = null;
  if (rawStart !== "") {
    if (!isIsoDate(rawStart))
      fieldErrors.start_date = "Enter a real date, such as 2019-09-01.";
    else if (rawStart < "1950-01-01")
      fieldErrors.start_date = "That date is too far back.";
    else if (rawStart > today)
      fieldErrors.start_date = "The start date cannot be in the future.";
    else startDate = rawStart;
  }

  const rawEnd = String(formData.get("end_date") ?? "").trim();
  let endDate: string | null = null;
  if (rawEnd !== "") {
    if (!isIsoDate(rawEnd)) {
      fieldErrors.end_date = "Enter a real date, such as 2023-06-30.";
    } else if (startDate !== null && rawEnd < startDate) {
      fieldErrors.end_date = "The end date must be on or after the start date.";
    } else {
      // A future end date is allowed: an expected graduation is a real fact.
      endDate = rawEnd;
    }
  }

  return {
    values: {
      id,
      institution,
      degree,
      fieldOfStudy,
      startDate,
      endDate,
      grade,
      description,
    },
    fieldErrors,
  };
}

/**
 * The one date line an education card shows. Both dates are optional, so the
 * three partial cases each say something different rather than guessing.
 */
export function formatEducationYears(
  startDate: string | null,
  endDate: string | null,
): string | null {
  if (startDate && endDate) return `${formatYear(startDate)} – ${formatYear(endDate)}`;
  if (startDate) return `Since ${formatYear(startDate)}`;
  if (endDate) return `Completed ${formatYear(endDate)}`;
  return null;
}
