import type { FieldErrors } from "@/lib/forms";

/**
 * Validation for the company profile form (Ahmed Phase 2, task 2.1).
 *
 * Pure, so the rules are tested without a browser or a database, and shared by
 * the Server Action (the real gate) and the form markup (for `aria-invalid`,
 * never for trust). Field names match the database columns so a message can be
 * attached to the input that caused it. No package is added: this follows the
 * existing `src/features/candidate/profile/validation.ts` pattern.
 *
 * `verification_status`, `slug` and `logo_url` are deliberately absent. They are
 * not editable here — the badge is an administrator decision and the other two
 * belong to later tasks.
 */
export type CompanyValues = {
  name: string;
  description: string | null;
  website: string | null;
  size: string | null;
  location: string | null;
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
  }
  return raw;
}

export function parseCompanyForm(formData: FormData): {
  values: CompanyValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const name = String(formData.get("name") ?? "").trim();
  if (!name) fieldErrors.name = "Enter your company name.";
  else if (name.length > 120) fieldErrors.name = "Keep the name under 120 characters.";

  const description = optionalText(
    formData,
    "description",
    2000,
    "Description",
    fieldErrors,
  );
  const website = optionalText(formData, "website", 300, "Website", fieldErrors);
  const size = optionalText(formData, "size", 40, "Company size", fieldErrors);
  const location = optionalText(formData, "location", 120, "Location", fieldErrors);

  if (website) {
    let valid = false;
    try {
      const url = new URL(website);
      valid = url.protocol === "http:" || url.protocol === "https:";
    } catch {
      valid = false;
    }
    if (!valid) fieldErrors.website = "Use a full address starting with http or https.";
  }

  return {
    values: { name, description, website, size, location },
    fieldErrors,
  };
}
