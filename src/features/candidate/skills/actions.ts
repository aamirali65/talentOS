"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";
import { parseSkillForm } from "./validation";

/**
 * Candidate skills (task 3.2.3).
 *
 * The catalogue is seeded; a candidate only chooses from it. Every write
 * resolves the candidate profile from the session, never the form, and scopes
 * the statement by `candidate_profile_id` as well as the row id. RLS enforces
 * the same rule independently.
 */

export async function saveSkillAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const { values, fieldErrors } = parseSkillForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const row = {
    proficiency: values.proficiency,
    years_experience: values.yearsExperience,
  };

  if (values.id) {
    const { error, count } = await supabase
      .from("candidate_skills")
      .update(row, { count: "exact" })
      .eq("id", values.id)
      .eq("candidate_profile_id", candidateId);

    if (error)
      return { status: "error", message: "We could not save that skill. Try again." };
    if (count === 0) return { status: "error", message: "We could not find that skill." };
  } else {
    const { error } = await supabase.from("candidate_skills").insert({
      candidate_profile_id: candidateId,
      skill_id: values.skillId,
      ...row,
    });

    if (error?.code === "23505")
      return { status: "error", message: "You have already added that skill." };
    if (error?.code === "23503")
      return { status: "error", message: "That skill is no longer available." };
    if (error)
      return { status: "error", message: "We could not add that skill. Try again." };
  }

  revalidatePath("/profile/skills");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return {
    status: "notice",
    message: values.id ? "Skill updated." : "Skill added.",
  };
}

export async function deleteSkillAction(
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
    .from("candidate_skills")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("candidate_profile_id", candidateId);

  if (error)
    return { status: "error", message: "We could not remove that skill. Try again." };
  if (count === 0) return { status: "error", message: "We could not find that skill." };

  revalidatePath("/profile/skills");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { status: "notice", message: "Skill removed." };
}
