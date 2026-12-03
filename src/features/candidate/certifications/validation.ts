import { formatMonthYear, isIsoDate } from "@/lib/dates";
import type { FieldErrors } from "@/lib/forms";
import { parseHttpUrl } from "@/lib/urls";

/**
 * Validation for a certification (task 3.3.2).
 *
 * Pure, so the rules can be tested without a browser or a database. A
 * certification needs a name; the issuer, both dates and the credential link
 * are optional, because many certificates are only a name and a year.
 */

export type CertificationValues = {
  id: string | null;
  name: string;
  issuer: string | null;
  /** `YYYY-MM-DD`, the format the `date` column accepts. */
  issueDate: string | null;
  expiryDate: string | null;
  credentialUrl: string | null;
};

const EARLIEST_DATE = "1950-01-01";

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

export function parseCertificationForm(formData: FormData): {
  values: CertificationValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const rawId = String(formData.get("id") ?? "").trim();
  const id = rawId === "" ? null : rawId;

  const name = String(formData.get("name") ?? "").trim();
  if (name === "") fieldErrors.name = "Give the certificate a name.";
  else if (name.length > 160)
    fieldErrors.name = "Keep the certificate name under 160 characters.";

  const issuer = optionalText(formData, "issuer", 160, "Issuer", fieldErrors);

  const rawUrl = String(formData.get("credential_url") ?? "").trim();
  let credentialUrl: string | null = null;
  if (rawUrl.length > 500) {
    fieldErrors.credential_url = "Keep the link under 500 characters.";
  } else if (rawUrl !== "") {
    credentialUrl = parseHttpUrl(rawUrl);
    if (credentialUrl === null) {
      fieldErrors.credential_url = "Enter a link like https://example.com/verify.";
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  const rawIssue = String(formData.get("issue_date") ?? "").trim();
  let issueDate: string | null = null;
  if (rawIssue !== "") {
    if (!isIsoDate(rawIssue))
      fieldErrors.issue_date = "Enter a real date, such as 2024-03-01.";
    else if (rawIssue < EARLIEST_DATE)
      fieldErrors.issue_date = "That date is too far back.";
    else if (rawIssue > today)
      fieldErrors.issue_date = "A certificate cannot be issued in the future.";
    else issueDate = rawIssue;
  }

  const rawExpiry = String(formData.get("expiry_date") ?? "").trim();
  let expiryDate: string | null = null;
  if (rawExpiry !== "") {
    if (!isIsoDate(rawExpiry)) {
      fieldErrors.expiry_date = "Enter a real date, such as 2027-03-01.";
    } else if (issueDate !== null && rawExpiry < issueDate) {
      fieldErrors.expiry_date = "The expiry date must be on or after the issue date.";
    } else {
      // An expiry in the past is allowed: an expired certificate is still part
      // of an honest history.
      expiryDate = rawExpiry;
    }
  }

  return {
    values: { id, name, issuer, issueDate, expiryDate, credentialUrl },
    fieldErrors,
  };
}

/**
 * The one date line a certification card shows. Both dates are optional, so
 * each partial case says something different rather than guessing, and an
 * expiry that has passed reads "Expired" rather than "Expires".
 */
export function formatCertificationDates(
  issueDate: string | null,
  expiryDate: string | null,
  today: string = new Date().toISOString().slice(0, 10),
): string | null {
  const issued = issueDate ? `Issued ${formatMonthYear(issueDate)}` : null;
  const expiry = expiryDate
    ? `${expiryDate < today ? "Expired" : "Expires"} ${formatMonthYear(expiryDate)}`
    : null;

  if (issued && expiry) return `${issued} · ${expiry}`;
  return issued ?? expiry;
}
