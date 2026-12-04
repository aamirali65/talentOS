"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { requireRoleForCurrentUser, type AuthorizationReason } from "@/lib/auth/roles";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseReportForm } from "./report";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refusal(reason: AuthorizationReason): FormState {
  if (reason === "unauthenticated") {
    return { status: "error", message: "Sign in to report a job." };
  }
  if (reason === "suspended") {
    return { status: "error", message: "A suspended account cannot send reports." };
  }
  if (reason === "unavailable") {
    return { status: "error", message: "Your account could not be checked. Try again." };
  }
  return { status: "error", message: "Only a signed-in account can send reports." };
}

/**
 * Sends a report about a job.
 *
 * `reports_insert_authenticated` already pins `reporter_id` to the caller, so
 * the database refuses a forged reporter. This action adds the checks the
 * policy cannot express: the job must be one the public can see, and the same
 * reporter cannot open a second report for the same job while the first is
 * still open.
 */
export async function reportJobAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["candidate", "employer", "admin"]);
  if (!actor.allowed) return refusal(actor.reason);

  const jobId = formData.get("jobId");
  if (typeof jobId !== "string" || !UUID.test(jobId)) {
    return { status: "error", message: "That job could not be identified." };
  }

  const parsed = parseReportForm({
    reason: formData.get("reason"),
    details: formData.get("details"),
  });
  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.message,
      fieldErrors: { [parsed.field]: parsed.message },
    };
  }

  const supabase = await createServerSupabase();

  const { data: job } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", jobId)
    .eq("status", "published")
    .in("moderation_status", ["approved", "pending"])
    .maybeSingle();

  if (!job) {
    return {
      status: "error",
      message: "That role is no longer open, so it cannot be reported.",
    };
  }

  const { data: existing, error: existingError } = await supabase
    .from("reports")
    .select("id")
    .eq("reporter_id", actor.userId)
    .eq("entity_type", "job")
    .eq("entity_id", jobId)
    .in("status", ["open", "reviewing"])
    .limit(1);

  if (existingError) {
    return {
      status: "error",
      message: "Your earlier reports could not be checked. Try again.",
    };
  }
  if (existing && existing.length > 0) {
    return {
      status: "notice",
      message: "You already reported this job. It is still with the review team.",
    };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: actor.userId,
    entity_type: "job",
    entity_id: jobId,
    reason: parsed.value.reason,
    details: parsed.value.details,
  });

  if (error) {
    return { status: "error", message: "The report could not be sent. Try again." };
  }

  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/admin/reports");

  return {
    status: "notice",
    message: "Report sent. The review team sees the job and your note.",
  };
}
