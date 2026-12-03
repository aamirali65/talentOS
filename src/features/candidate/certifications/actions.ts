"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";
import { parseCertificationForm } from "./validation";

/**
 * Certification entries (task 3.3.2).
 *
 * Every write resolves the caller's candidate profile from their session, never
 * from the form, and scopes the statement by `candidate_profile_id` as well as
 * the row id. RLS enforces the same rule independently.
 */

/** Insert when `id` is empty, update that row when it is not. */
export async function saveCertificationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const { values, fieldErrors } = parseCertificationForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const row = {
    name: values.name,
    issuer: values.issuer,
    issue_date: values.issueDate,
    expiry_date: values.expiryDate,
    credential_url: values.credentialUrl,
  };

  const { error, count } = values.id
    ? await supabase
        .from("certifications")
        .update(row, { count: "exact" })
        .eq("id", values.id)
        .eq("candidate_profile_id", candidateId)
    : await supabase
        .from("certifications")
        .insert({ ...row, candidate_profile_id: candidateId });

  if (error) {
    return {
      status: "error",
      message: "We could not save that certification. Try again.",
    };
  }

  // An update that matched no row means the id is not this candidate's. RLS
  // would hide it quietly, so treat an empty result as a refusal.
  if (values.id && count === 0) {
    return { status: "error", message: "We could not find that certification." };
  }

  revalidatePath("/profile/certifications");
  revalidatePath("/profile");
  return {
    status: "notice",
    message: values.id ? "Certification updated." : "Certification added.",
  };
}

export async function deleteCertificationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { status: "error", message: "Nothing to remove." };

  const { error, count } = await supabase
    .from("certifications")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("candidate_profile_id", candidateId);

  if (error)
    return {
      status: "error",
      message: "We could not remove that certification. Try again.",
    };
  if (count === 0)
    return { status: "error", message: "We could not find that certification." };

  revalidatePath("/profile/certifications");
  revalidatePath("/profile");
  return { status: "notice", message: "Certification removed." };
}
