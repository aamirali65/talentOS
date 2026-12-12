"use server";

import { revalidatePath } from "next/cache";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function employerContext() {
  const authorization = await requireRoleForCurrentUser(["employer"]);
  if (!authorization.allowed) {
    if (authorization.reason === "unauthenticated") {
      return { message: "Your session expired. Sign in again." } as const;
    }
    if (authorization.reason === "unavailable") {
      return { message: "We could not verify your account. Try again." } as const;
    }
    return { message: "You do not have access to this account." } as const;
  }
  const supabase = await createServerSupabase();
  const { data: employer, error } = await supabase
    .from("employer_profiles")
    .select("id")
    .eq("profile_id", authorization.userId)
    .maybeSingle();
  if (error)
    return { message: "We could not load your employer profile. Try again." } as const;
  if (!employer?.id)
    return { message: "No employer profile is linked to your account." } as const;
  return { supabase, employerProfileId: employer.id as string } as const;
}

/**
 * Saves a discoverable candidate (task 6.3). The candidate id is checked
 * against `candidate_directory`, so a hidden candidate cannot be saved by a
 * hand-made request. RLS also confines the row to this employer profile.
 */
export async function saveCandidateAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await employerContext();
  if ("message" in context) return { status: "error", message: context.message };

  const candidateId = String(formData.get("candidate_id") ?? "");
  if (!UUID.test(candidateId)) {
    return { status: "error", message: "We could not find that candidate." };
  }

  const { data: visible, error: visibilityError } = await context.supabase
    .from("candidate_directory")
    .select("candidate_profile_id")
    .eq("candidate_profile_id", candidateId)
    .maybeSingle();
  if (visibilityError) {
    return { status: "error", message: "We could not check that candidate. Try again." };
  }
  if (!visible) {
    return { status: "error", message: "That candidate is not discoverable." };
  }

  const { error } = await context.supabase.from("saved_candidates").insert({
    employer_profile_id: context.employerProfileId,
    candidate_profile_id: candidateId,
  });
  if (error?.code === "23505") {
    return { status: "notice", message: "Already in your saved candidates." };
  }
  if (error) {
    return { status: "error", message: "We could not save that candidate. Try again." };
  }

  revalidatePath("/employer/saved-candidates");
  revalidatePath(`/employer/candidates/${candidateId}`);
  return { status: "notice", message: "Candidate saved." };
}

export async function removeSavedCandidateAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await employerContext();
  if ("message" in context) return { status: "error", message: context.message };

  const candidateId = String(formData.get("candidate_id") ?? "");
  if (!UUID.test(candidateId)) {
    return { status: "error", message: "We could not find that candidate." };
  }

  const { error, count } = await context.supabase
    .from("saved_candidates")
    .delete({ count: "exact" })
    .eq("employer_profile_id", context.employerProfileId)
    .eq("candidate_profile_id", candidateId);
  if (error) {
    return { status: "error", message: "We could not remove that candidate. Try again." };
  }
  if (count === 0) {
    return { status: "error", message: "That candidate is not in your saved list." };
  }

  revalidatePath("/employer/saved-candidates");
  revalidatePath(`/employer/candidates/${candidateId}`);
  return { status: "notice", message: "Candidate removed from your saved list." };
}
