/**
 * Field validation for the auth forms.
 *
 * Pure functions so they can be unit tested without a browser or a server, and
 * shared by the Server Actions (the real gate) and the form markup (for
 * `aria-invalid`, not for trust).
 */

export type FieldErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(value: string): string | null {
  const email = normaliseEmail(value);
  if (!email) return "Enter your email address.";
  if (email.length > 254) return "That email address is too long.";
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address.";
  return null;
}

/**
 * Passwords are checked here for shape only. Supabase applies its own minimum
 * (currently 6). We ask for 8 so the product is stricter than the platform
 * default, and cap at 72 because bcrypt silently ignores anything after that.
 */
export function validatePassword(value: string): string | null {
  if (!value) return "Enter a password.";
  if (value.length < 8) return "Use at least 8 characters.";
  if (value.length > 72) return "Use at most 72 characters.";
  return null;
}

export function validateFullName(value: string): string | null {
  const name = value.trim();
  if (!name) return "Enter your name.";
  if (name.length > 120) return "Keep your name under 120 characters.";
  return null;
}

export const SIGNUP_ROLES = ["candidate", "employer"] as const;
export type SignupRole = (typeof SIGNUP_ROLES)[number];

export function parseSignupRole(value: FormDataEntryValue | null): SignupRole | null {
  return SIGNUP_ROLES.find((role) => role === value) ?? null;
}

/**
 * Only same-origin absolute paths are accepted as a post-login destination.
 * `//evil.example` and `https://evil.example` both collapse to "/" so the login
 * form cannot be used as an open redirect.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export type AuthCredentials = {
  email: string;
  password: string;
};

export function validateCredentials(formData: FormData): {
  values: AuthCredentials;
  fieldErrors: FieldErrors;
} {
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  const fieldErrors: FieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;

  return { values: { email, password }, fieldErrors };
}
