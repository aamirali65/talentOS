/**
 * Shared form plumbing. Lives here rather than inside a feature so the auth and
 * candidate forms can use the same shape without importing across feature
 * boundaries.
 */
export type FieldErrors = Record<string, string>;

export type FormState = {
  status: "idle" | "error" | "notice";
  message?: string;
  fieldErrors?: FieldErrors;
};

export const initialFormState: FormState = { status: "idle" };
