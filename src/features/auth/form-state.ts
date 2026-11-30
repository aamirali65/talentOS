/**
 * Kept as the auth feature's entry point; the shape itself is shared.
 *
 * It lived here originally because a `"use server"` module may only export
 * async functions, and exporting the initial state from `actions.ts` fails at
 * runtime — not at build time, which is how that bug once got through.
 */
export type { FormState } from "@/lib/forms";
export { initialFormState } from "@/lib/forms";
