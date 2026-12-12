"use server";

import { revalidatePath } from "next/cache";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";
import { APPLICATION_STATUSES, STATUS_LABEL, type ApplicationStatus } from "./list";
import { canTransitionApplication } from "./status";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Moves an application through the hiring pipeline (task 4.3).
 *
 * The database trigger is the final gate: it refuses terminal applications and
 * skipped stages. This action checks the same table first so the UI never
 * offers a move that would fail, and scopes the write by the caller's own job.
 */
export async function transitionApplicationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const authorization = await requireRoleForCurrentUser(["employer"]);
  if (!authorization.allowed) {
    if (authorization.reason === "unauthenticated") {
      return { status: "error", message: "Your session expired. Sign in again." };
    }
    if (authorization.reason === "unavailable") {
      return { status: "error", message: "We could not verify your account. Try again." };
    }
    return { status: "error", message: "You do not have access to this application." };
  }

  const jobId = String(formData.get("job_id") ?? "");
  const applicationId = String(formData.get("application_id") ?? "");
  const raw = String(formData.get("status") ?? "");
  if (!UUID.test(jobId) || !UUID.test(applicationId)) {
    return { status: "error", message: "We could not find that application." };
  }
  if (!(APPLICATION_STATUSES as readonly string[]).includes(raw)) {
    return { status: "error", message: "That status change is not available." };
  }
  const target = raw as ApplicationStatus;

  const supabase = await createServerSupabase();
  const { data: employer, error: companyError } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", authorization.userId)
    .maybeSingle();
  if (companyError) {
    return { status: "error", message: "We could not load your company. Try again." };
  }

  const companyId = employer?.company_id ?? null;
  const { data: job, error: jobError } = companyId
    ? await supabase
        .from("jobs")
        .select("id")
        .eq("id", jobId)
        .eq("company_id", companyId)
        .maybeSingle()
    : { data: null, error: null };
  if (jobError) {
    return { status: "error", message: "We could not load the job. Try again." };
  }
  if (!job) {
    return { status: "error", message: "We could not find that application." };
  }

  const { data: application, error: readError } = await supabase
    .from("applications")
    .select("status")
    .eq("id", applicationId)
    .eq("job_id", jobId)
    .maybeSingle();
  if (readError) {
    return { status: "error", message: "We could not load the application. Try again." };
  }
  if (!application) {
    return { status: "error", message: "We could not find that application." };
  }

  if (!canTransitionApplication(application.status as ApplicationStatus, target)) {
    return { status: "error", message: "That status change is not available." };
  }

  const { error, count } = await supabase
    .from("applications")
    .update({ status: target }, { count: "exact" })
    .eq("id", applicationId)
    .eq("job_id", jobId);

  if (error?.code === "23514") {
    return { status: "error", message: "That status change is no longer available." };
  }
  if (error) {
    return { status: "error", message: "We could not change the status. Try again." };
  }
  if (count === 0) {
    return { status: "error", message: "We could not find that application." };
  }

  revalidatePath(`/employer/jobs/${jobId}/applications`);
  revalidatePath(`/employer/jobs/${jobId}/applications/${applicationId}`);
  revalidatePath("/employer/dashboard");
  return { status: "notice", message: `Status set to ${STATUS_LABEL[target]}.` };
}
