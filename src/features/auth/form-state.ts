import type { FieldErrors } from "./validation";

/**
 * Shared shape for the auth form actions.
 *
 * This lives outside `actions.ts` on purpose: a `"use server"` module may only
 * export async functions, and exporting the initial state from there fails at
 * runtime — not at build time, which is how it got through the first build.
 */
export type FormState = {
  status: "idle" | "error" | "notice";
  message?: string;
  fieldErrors?: FieldErrors;
};

export const initialFormState: FormState = { status: "idle" };
