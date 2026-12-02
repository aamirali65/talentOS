"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";
import { parseProjectForm } from "./validation";

/**
 * Project entries (task 3.2.4).
 *
 * Every write resolves the caller's candidate profile from their session, never
 * from the form, and scopes the statement by `candidate_profile_id` as well as
 * the row id. RLS enforces the same rule independently.
 */

/** Insert when `id` is empty, update that row when it is not. */
export async function saveProjectAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const { values, fieldErrors } = parseProjectForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const row = {
    name: values.name,
    description: values.description,
    url: values.url,
    start_date: values.startDate,
    end_date: values.endDate,
  };

  const { error, count } = values.id
    ? await supabase
        .from("projects")
        .update(row, { count: "exact" })
        .eq("id", values.id)
        .eq("candidate_profile_id", candidateId)
    : await supabase
        .from("projects")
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
    return { status: "error", message: "We could not save that project. Try again." };
  }

  // An update that matched no row means the id is not this candidate's. RLS
  // would hide it quietly, so treat an empty result as a refusal.
  if (values.id && count === 0) {
    return { status: "error", message: "We could not find that project." };
  }

  revalidatePath("/profile/projects");
  revalidatePath("/profile");
  return {
    status: "notice",
    message: values.id ? "Project updated." : "Project added.",
  };
}

export async function deleteProjectAction(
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
    .from("projects")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("candidate_profile_id", candidateId);

  if (error)
    return { status: "error", message: "We could not remove that project. Try again." };
  if (count === 0) return { status: "error", message: "We could not find that project." };

  revalidatePath("/profile/projects");
  revalidatePath("/profile");
  return { status: "notice", message: "Project removed." };
}
