"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseExperienceForm } from "./validation";

/**
 * Work experience entries (task 3.2.1).
 *
 * Every write resolves the caller's candidate profile from their session, never
 * from the form, and scopes the statement by `candidate_profile_id` as well as
 * the row id. RLS enforces the same rule independently.
 */
async function session() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: candidate } = await supabase
    .from("candidate_profiles")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!candidate) return null;

  return { supabase, candidateId: candidate.id as string };
}

/** Insert when `id` is empty, update that row when it is not. */
export async function saveExperienceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await session();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const { values, fieldErrors } = parseExperienceForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const row = {
    company_name: values.companyName,
    job_title: values.jobTitle,
    employment_type: values.employmentType,
    location: values.location,
    start_date: values.startDate,
    end_date: values.endDate,
    is_current: values.isCurrent,
    description: values.description,
  };

  const { error, count } = values.id
    ? await supabase
        .from("work_experience")
        .update(row, { count: "exact" })
        .eq("id", values.id)
        .eq("candidate_profile_id", candidateId)
    : await supabase
        .from("work_experience")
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
    return { status: "error", message: "We could not save that role. Try again." };
  }

  // An update that matched no row means the id is not this candidate's. RLS
  // would hide it quietly, so treat an empty result as a refusal.
  if (values.id && count === 0) {
    return { status: "error", message: "We could not find that role." };
  }

  revalidatePath("/profile/experience");
  revalidatePath("/profile");
  return {
    status: "notice",
    message: values.id ? "Role updated." : "Role added.",
  };
}

export async function deleteExperienceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await session();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { status: "error", message: "Nothing to remove." };

  const { error, count } = await supabase
    .from("work_experience")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("candidate_profile_id", candidateId);

  if (error)
    return { status: "error", message: "We could not remove that role. Try again." };
  if (count === 0) return { status: "error", message: "We could not find that role." };

  revalidatePath("/profile/experience");
  revalidatePath("/profile");
  return { status: "notice", message: "Role removed." };
}
