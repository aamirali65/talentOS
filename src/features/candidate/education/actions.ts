"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";
import { parseEducationForm } from "./validation";

/**
 * Education entries (task 3.2.2).
 *
 * The caller's candidate profile comes from the session, never from the form,
 * and every statement is scoped by `candidate_profile_id` as well as the row
 * id. RLS enforces the same rule independently.
 */

/** Insert when `id` is empty, update that row when it is not. */
export async function saveEducationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const { values, fieldErrors } = parseEducationForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const row = {
    institution: values.institution,
    degree: values.degree,
    field_of_study: values.fieldOfStudy,
    start_date: values.startDate,
    end_date: values.endDate,
    grade: values.grade,
    description: values.description,
  };

  const { error, count } = values.id
    ? await supabase
        .from("education")
        .update(row, { count: "exact" })
        .eq("id", values.id)
        .eq("candidate_profile_id", candidateId)
    : await supabase
        .from("education")
        .insert({ ...row, candidate_profile_id: candidateId });

  if (error) {
    // The database's own date constraint. Say which field broke it rather than
    // passing a Postgres message to the user.
    if (error.code === "23514") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: { end_date: "The end date must be on or after the start date." },
      };
    }
    return { status: "error", message: "We could not save that entry. Try again." };
  }

  // An update that matched no row means the id is not this candidate's. RLS
  // would hide it quietly, so treat an empty result as a refusal.
  if (values.id && count === 0) {
    return { status: "error", message: "We could not find that entry." };
  }

  revalidatePath("/profile/education");
  revalidatePath("/profile");
  return {
    status: "notice",
    message: values.id ? "Education updated." : "Education added.",
  };
}

export async function deleteEducationAction(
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
    .from("education")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("candidate_profile_id", candidateId);

  if (error)
    return { status: "error", message: "We could not remove that entry. Try again." };
  if (count === 0) return { status: "error", message: "We could not find that entry." };

  revalidatePath("/profile/education");
  revalidatePath("/profile");
  return { status: "notice", message: "Entry removed." };
}
