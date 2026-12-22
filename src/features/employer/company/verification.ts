import type { FieldErrors } from "@/lib/forms";

/**
 * Verification submission state (Ahmed Phase 2, task 2.3).
 *
 * The schema already holds this state: an employer may insert a
 * `company_verifications` row with status `pending`, and the
 * `companies_guard_verification` trigger allows `unverified`/`rejected` to move
 * to `pending`. A verified company cannot be taken back down, and a company
 * already pending does not need a second request. No migration is needed.
 */
export type EmployerVerificationStatus =
  "unverified" | "pending" | "verified" | "rejected";

export const VERIFICATION_LABEL: Record<EmployerVerificationStatus, string> = {
  unverified: "Not verified",
  pending: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
};

// Meaning comes from the word and a semantic text tone; the pill stays neutral.
export const VERIFICATION_TONE: Record<EmployerVerificationStatus, string> = {
  unverified: "text-ink-secondary",
  pending: "text-warning",
  verified: "text-positive",
  rejected: "text-negative",
};

export function canRequestVerification(status: EmployerVerificationStatus): boolean {
  return status === "unverified" || status === "rejected";
}

/**
 * Without generated database types, PostgREST types a joined row as an array.
 * Normalise both shapes so a page or action never has to guess.
 */
export function firstRow<T>(joined: T | T[] | null | undefined): T | null {
  if (joined == null) return null;
  return Array.isArray(joined) ? (joined[0] ?? null) : joined;
}

export function parseVerificationForm(formData: FormData): {
  notes: string | null;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};
  const raw = String(formData.get("notes") ?? "").trim();
  if (raw.length > 1000) {
    fieldErrors.notes = "Keep your note under 1000 characters.";
  }
  return { notes: raw === "" ? null : raw, fieldErrors };
}
