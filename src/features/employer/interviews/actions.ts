"use server";

import { revalidatePath } from "next/cache";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseInterviewForm } from "./validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Supabase = Awaited<ReturnType<typeof createServerSupabase>>;

async function employerCompany() {
  const authorization = await requireRoleForCurrentUser(["employer"]);
  if (!authorization.allowed) {
    if (authorization.reason === "unauthenticated") {
      return { message: "Your session expired. Sign in again." } as const;
    }
    if (authorization.reason === "unavailable") {
      return { message: "We could not verify your account. Try again." } as const;
    }
    return { message: "You do not have access to these interviews." } as const;
  }
  const supabase = await createServerSupabase();
  const { data: employer, error } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", authorization.userId)
    .maybeSingle();
  if (error) return { message: "We could not load your company. Try again." } as const;
  return {
    supabase,
    companyId: employer?.company_id ?? null,
    userId: authorization.userId,
  } as const;
}

/** Returns the application's job id only when it belongs to this employer. */
async function ownedApplication(
  supabase: Supabase,
  companyId: string | null,
  applicationId: string,
): Promise<string | null> {
  if (!companyId || !UUID.test(applicationId)) return null;
  const { data: application } = await supabase
    .from("applications")
    .select("job_id")
    .eq("id", applicationId)
    .maybeSingle();
  if (!application) return null;
  const { data: job } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", application.job_id)
    .eq("company_id", companyId)
    .maybeSingle();
  return job?.id ?? null;
}

async function ownedInterview(
  supabase: Supabase,
  companyId: string | null,
  interviewId: string,
): Promise<{ id: string; application_id: string; status: string } | null> {
  if (!UUID.test(interviewId)) return null;
  const { data: interview } = await supabase
    .from("interviews")
    .select("id, application_id, status")
    .eq("id", interviewId)
    .maybeSingle();
  if (!interview) return null;
  const jobId = await ownedApplication(supabase, companyId, interview.application_id);
  return jobId ? interview : null;
}

export async function scheduleInterviewAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await employerCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const applicationId = String(formData.get("application_id") ?? "");
  const jobId = await ownedApplication(
    context.supabase,
    context.companyId,
    applicationId,
  );
  if (!jobId) return { status: "error", message: "We could not find that application." };

  const { values, fieldErrors } = parseInterviewForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const { error } = await context.supabase.from("interviews").insert({
    application_id: applicationId,
    created_by: context.userId,
    scheduled_at: values.scheduledAt,
    duration_minutes: values.durationMinutes,
    mode: values.mode,
    location: values.location,
    meeting_url: values.meetingUrl,
    notes: values.notes,
  });
  if (error) {
    return {
      status: "error",
      message: "We could not schedule the interview. Try again.",
    };
  }

  revalidatePath("/employer/interviews");
  revalidatePath(`/employer/jobs/${jobId}/applications/${applicationId}`);
  return { status: "notice", message: "Interview scheduled." };
}

export async function cancelInterviewAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await employerCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const interviewId = String(formData.get("interview_id") ?? "");
  const interview = await ownedInterview(
    context.supabase,
    context.companyId,
    interviewId,
  );
  if (!interview)
    return { status: "error", message: "We could not find that interview." };
  if (interview.status !== "scheduled") {
    return { status: "error", message: "That interview can no longer be cancelled." };
  }

  const { error } = await context.supabase
    .from("interviews")
    .update({ status: "cancelled" })
    .eq("id", interviewId);
  if (error) {
    return { status: "error", message: "We could not cancel the interview. Try again." };
  }

  revalidatePath("/employer/interviews");
  return { status: "notice", message: "Interview cancelled." };
}

export async function rescheduleInterviewAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await employerCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const interviewId = String(formData.get("interview_id") ?? "");
  const interview = await ownedInterview(
    context.supabase,
    context.companyId,
    interviewId,
  );
  if (!interview)
    return { status: "error", message: "We could not find that interview." };
  if (interview.status !== "scheduled") {
    return { status: "error", message: "That interview can no longer be rescheduled." };
  }

  const { values, fieldErrors } = parseInterviewForm(formData);
  if (fieldErrors.scheduled_at) {
    return { status: "error", message: "Check the highlighted field.", fieldErrors };
  }

  const { error } = await context.supabase
    .from("interviews")
    .update({ scheduled_at: values.scheduledAt })
    .eq("id", interviewId);
  if (error) {
    return {
      status: "error",
      message: "We could not reschedule the interview. Try again.",
    };
  }

  revalidatePath("/employer/interviews");
  return { status: "notice", message: "Interview rescheduled." };
}
