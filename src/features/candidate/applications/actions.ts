"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";
import { parseApplyForm } from "./validation";
import { canWithdraw } from "./tracking";

/**
 * Sends one application, with the candidate's explicit consent.
 *
 * The candidate id comes from the session, never the form, and three independent
 * layers agree on the rule: this action checks the job is open, the insert
 * policy requires `consent_given`, and the table rejects an application without
 * it. The unique `(job_id, candidate_profile_id)` pair means a second attempt
 * is reported as already applied rather than silently duplicated.
 */
export async function applyToJobAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context) {
    return {
      status: "error",
      message: "Your session expired. Sign in again to apply.",
    };
  }
  const { supabase, candidateId } = context;

  const { values, fieldErrors } = parseApplyForm({
    jobId: formData.get("jobId"),
    resumeId: formData.get("resumeId"),
    coverLetter: formData.get("coverLetter"),
    consent: formData.get("consent"),
  });

  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Please check the form.", fieldErrors };
  }

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, title, status, moderation_status")
    .eq("id", values.jobId)
    .maybeSingle();

  if (jobError) {
    return { status: "error", message: "The job could not be loaded. Try again." };
  }
  if (!job || job.status !== "published" || job.moderation_status !== "approved") {
    return { status: "error", message: "This job is not accepting applications." };
  }

  if (values.resumeId) {
    const { data: resume } = await supabase
      .from("resumes")
      .select("id")
      .eq("id", values.resumeId)
      .eq("candidate_profile_id", candidateId)
      .maybeSingle();

    if (!resume) {
      return {
        status: "error",
        message: "That CV could not be found. Pick another one.",
      };
    }
  }

  const { data: existing } = await supabase
    .from("applications")
    .select("id")
    .eq("job_id", values.jobId)
    .eq("candidate_profile_id", candidateId)
    .maybeSingle();

  if (existing) {
    return { status: "notice", message: "You have already applied to this job." };
  }

  const { error } = await supabase.from("applications").insert({
    job_id: values.jobId,
    candidate_profile_id: candidateId,
    resume_id: values.resumeId,
    cover_letter: values.coverLetter,
    consent_given: true,
  });

  if (error) {
    // 23505 is the unique pair: two tabs, or a double submit.
    if (error.code === "23505") {
      return { status: "notice", message: "You have already applied to this job." };
    }
    return {
      status: "error",
      message: "The application could not be sent. Try again in a moment.",
    };
  }

  revalidatePath(`/jobs/${values.jobId}`);
  revalidatePath("/jobs");
  revalidatePath("/dashboard");

  // Send the candidate to their dashboard with this application highlighted,
  // so the new row and its detail link are the first thing they see.
  redirect(`/dashboard?applied=${values.jobId}`);
}

/**
 * Withdraws one of the candidate's own applications.
 *
 * The id comes from the form but the statement is scoped by the session's
 * candidate id, and the database refuses anything but a candidate setting
 * their own row to `withdrawn`. The action re-checks both anyway: a missing or
 * foreign row is "not found", and a terminal status is refused even if a stale
 * form still offered the control.
 */
export async function withdrawApplicationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context) {
    return { status: "error", message: "Your session expired. Sign in again." };
  }
  const { supabase, candidateId } = context;

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { status: "error", message: "Nothing to withdraw." };

  const { data: application } = await supabase
    .from("applications")
    .select("id, job_id, status")
    .eq("id", id)
    .eq("candidate_profile_id", candidateId)
    .maybeSingle();

  if (!application) {
    return { status: "error", message: "We could not find that application." };
  }
  if (!canWithdraw(application.status)) {
    return {
      status: "error",
      message: "That application is no longer open to withdraw.",
    };
  }

  const { error, count } = await supabase
    .from("applications")
    .update({ status: "withdrawn" }, { count: "exact" })
    .eq("id", id)
    .eq("candidate_profile_id", candidateId);

  if (error) {
    return { status: "error", message: "We could not withdraw it. Try again." };
  }
  if (count === 0) {
    return { status: "error", message: "We could not find that application." };
  }

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  revalidatePath(`/jobs/${application.job_id}`);

  return { status: "notice", message: "Application withdrawn." };
}
