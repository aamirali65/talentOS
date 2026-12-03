import { validateFullName, validatePassword } from "@/features/auth/validation";
import type { FieldErrors } from "@/lib/forms";

/**
 * Validation for account settings (task 3.5).
 *
 * Pure, so the rules are tested without a browser or a database. The name uses
 * the same rule as signup; a password change needs the current password, a new
 * one that meets the shared rule, and a matching confirmation.
 */

export type AccountValues = {
  fullName: string;
};

export type PasswordValues = {
  currentPassword: string;
  newPassword: string;
};

export function parseAccountForm(formData: FormData): {
  values: AccountValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};
  const fullName = String(formData.get("full_name") ?? "").trim();

  const nameError = validateFullName(fullName);
  if (nameError) fieldErrors.full_name = nameError;

  return { values: { fullName }, fieldErrors };
}

export function parsePasswordChange(formData: FormData): {
  values: PasswordValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  if (!currentPassword) fieldErrors.current_password = "Enter your current password.";

  const passwordError = validatePassword(newPassword);
  if (passwordError) fieldErrors.new_password = passwordError;
  else if (newPassword === currentPassword)
    fieldErrors.new_password = "Choose a password different from your current one.";

  if (newPassword !== confirm)
    fieldErrors.confirm_password = "The two passwords do not match.";

  return { values: { currentPassword, newPassword }, fieldErrors };
}
