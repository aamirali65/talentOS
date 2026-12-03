"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";

/**
 * Saved jobs (task 5.5).
 *
 * The candidate profile comes from the session, never the form, and every
 * statement is scoped by `candidate_profile_id`; RLS enforces the same rule
 * independently. Saving is idempotent: a double submit that trips the primary
 * key is treated as already saved rather than as an error.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function toggleSavedJobAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context) {
    return { status: "error", message: "Your session expired. Sign in again." };
  }
  const { supabase, candidateId } = context;

  const jobId = String(formData.get("job_id") ?? "").trim();
  const remove = formData.get("intent") === "remove";
  if (!UUID.test(jobId)) {
    return { status: "error", message: "That job could not be found." };
  }

  if (remove) {
    const { error } = await supabase
      .from("saved_jobs")
      .delete()
      .eq("candidate_profile_id", candidateId)
      .eq("job_id", jobId);

    if (error) {
      return { status: "error", message: "We could not remove that job. Try again." };
    }
  } else {
    // Only an open job can be saved: a closed or moderated job is hidden by the
    // same read rule the public page uses, so check it rather than guess.
    const { data: job } = await supabase
      .from("jobs")
      .select("id")
      .eq("id", jobId)
      .eq("status", "published")
      .maybeSingle();

    if (!job) {
      return { status: "error", message: "That job is no longer open." };
    }

    const { error } = await supabase
      .from("saved_jobs")
      .insert({ candidate_profile_id: candidateId, job_id: jobId });

    // 23505 is the composite primary key: the job is already saved.
    if (error && error.code !== "23505") {
      return { status: "error", message: "We could not save that job. Try again." };
    }
  }

  revalidatePath("/saved-jobs");
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/dashboard");

  return {
    status: "notice",
    message: remove ? "Removed from saved jobs." : "Saved. Find it under Saved jobs.",
  };
}
