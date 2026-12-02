import type { FieldErrors } from "@/lib/forms";
import { formatYear, isIsoDate } from "@/lib/dates";

/**
 * Validation for a project entry (task 3.2.4).
 *
 * Pure, so the rules can be tested without a browser or a database. A project
 * needs a name; the link and the dates are optional because a candidate often
 * has work to show without a live URL, or remembers only the year.
 */

export type ProjectValues = {
  id: string | null;
  name: string;
  description: string | null;
  url: string | null;
  /** `YYYY-MM-DD`, the format the `date` column accepts. */
  startDate: string | null;
  endDate: string | null;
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

/**
 * A link a stranger can open. `example.com/project` is accepted and stored as
 * `https://example.com/project`; anything that is not http(s) is refused, so a
 * stored link can never be a `javascript:` URL on a future profile page.
 */
export function parseProjectUrl(raw: string): string | null {
  if (raw === "") return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (!parsed.hostname.includes(".")) return null;
  if (/\s/.test(withScheme)) return null;

  return parsed.toString();
}

export function parseProjectForm(formData: FormData): {
  values: ProjectValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const rawId = String(formData.get("id") ?? "").trim();
  const id = rawId === "" ? null : rawId;

  const name = String(formData.get("name") ?? "").trim();
  if (name === "") fieldErrors.name = "Give the project a name.";
  else if (name.length > 160)
    fieldErrors.name = "Keep the project name under 160 characters.";

  const description = optionalText(
    formData,
    "description",
    2000,
    "Description",
    fieldErrors,
  );

  const rawUrl = String(formData.get("url") ?? "").trim();
  let url: string | null = null;
  if (rawUrl.length > 500) {
    fieldErrors.url = "Keep the link under 500 characters.";
  } else if (rawUrl !== "") {
    url = parseProjectUrl(rawUrl);
    if (url === null) {
      fieldErrors.url = "Enter a link like https://github.com/you/project.";
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  const rawStart = String(formData.get("start_date") ?? "").trim();
  let startDate: string | null = null;
  if (rawStart !== "") {
    if (!isIsoDate(rawStart))
      fieldErrors.start_date = "Enter a real date, such as 2023-01-01.";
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
      fieldErrors.end_date = "Enter a real date, such as 2024-06-30.";
    } else if (startDate !== null && rawEnd < startDate) {
      fieldErrors.end_date = "The end date must be on or after the start date.";
    } else {
      // A future end date is allowed: a planned launch is a real fact.
      endDate = rawEnd;
    }
  }

  return {
    values: { id, name, description, url, startDate, endDate },
    fieldErrors,
  };
}

/**
 * The one date line a project card shows. Both dates are optional, so the three
 * partial cases each say something different rather than guessing.
 */
export function formatProjectYears(
  startDate: string | null,
  endDate: string | null,
): string | null {
  if (startDate && endDate) return `${formatYear(startDate)} – ${formatYear(endDate)}`;
  if (startDate) return `Since ${formatYear(startDate)}`;
  if (endDate) return `Completed ${formatYear(endDate)}`;
  return null;
}
