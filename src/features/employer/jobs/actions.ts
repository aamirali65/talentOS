"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseSkillsForm } from "./skills";
import { canTransition, type JobStatus } from "./status";
import { parseJobForm } from "./validation";

const JOB_STATUSES: readonly JobStatus[] = ["draft", "published", "closed", "archived"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Denied = { message: string };
type OwnCompany = {
  userId: string;
  companyId: string;
  supabase: Awaited<ReturnType<typeof createServerSupabase>>;
};

/**
 * The company id is always read from `employer_profiles` on the server, never
 * from a hidden form field. `jobs_insert_employer` additionally checks
 * `created_by = auth.uid()`; `jobs_update_owner` checks `owns_company`.
 */
async function ownCompany(): Promise<OwnCompany | Denied> {
  const authorization = await requireRoleForCurrentUser(["employer"]);
  if (!authorization.allowed) {
    if (authorization.reason === "unauthenticated") {
      return { message: "Your session expired. Sign in again." };
    }
    if (authorization.reason === "unavailable") {
      return { message: "We could not verify your account. Try again." };
    }
    return { message: "You do not have access to this company." };
  }

  const supabase = await createServerSupabase();
  const { data: employer, error } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", authorization.userId)
    .maybeSingle();

  if (error) return { message: "We could not load your company. Try again." };
  if (!employer?.company_id) return { message: "No company is linked to your account." };

  return {
    userId: authorization.userId,
    companyId: employer.company_id,
    supabase,
  };
}

function jobColumns(values: ReturnType<typeof parseJobForm>["values"]) {
  return {
    title: values.title,
    description: values.description,
    location: values.location,
    work_arrangement: values.workArrangement,
    employment_type: values.employmentType,
    experience_level: values.experienceLevel,
    min_experience_years: values.minExperienceYears,
    salary_min: values.salaryMin,
    salary_max: values.salaryMax,
    salary_currency: values.currency,
  };
}

export async function createJobAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await ownCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const { values, fieldErrors } = parseJobForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const { error } = await context.supabase.from("jobs").insert({
    ...jobColumns(values),
    company_id: context.companyId,
    created_by: context.userId,
  });

  if (error) {
    if (error.code === "23514") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: { salary_max: "The maximum must be at least the minimum." },
      };
    }
    if (error.code === "42501") {
      return { status: "error", message: "You cannot add a job for this company." };
    }
    return { status: "error", message: "We could not save the job. Try again." };
  }

  revalidatePath("/employer/jobs");
  redirect("/employer/jobs");
}

export async function updateJobAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await ownCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) {
    return { status: "error", message: "We could not find that job." };
  }

  const { values, fieldErrors } = parseJobForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const { error, count } = await context.supabase
    .from("jobs")
    .update(jobColumns(values), { count: "exact" })
    .eq("id", id)
    .eq("company_id", context.companyId);

  if (error) {
    if (error.code === "23514") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: { salary_max: "The maximum must be at least the minimum." },
      };
    }
    return { status: "error", message: "We could not save the job. Try again." };
  }
  if (count === 0) {
    return { status: "error", message: "We could not find that job." };
  }

  revalidatePath("/employer/jobs");
  redirect("/employer/jobs");
}

/**
 * Saves required and preferred skills for one of the caller's jobs (task 3.3).
 *
 * Only catalogue ids read from the database are accepted from the form. The
 * job is scoped by `company_id` before anything is written, and `job_skills`
 * RLS checks `owns_company` independently. `is_required` is the single flag;
 * `weight` keeps its database default.
 */
export async function saveJobSkillsAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await ownCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) {
    return { status: "error", message: "We could not find that job." };
  }

  const { data: job, error: jobError } = await context.supabase
    .from("jobs")
    .select("id")
    .eq("id", id)
    .eq("company_id", context.companyId)
    .maybeSingle();
  if (jobError) {
    return { status: "error", message: "We could not load that job. Try again." };
  }
  if (!job) {
    return { status: "error", message: "We could not find that job." };
  }

  const { data: catalogue, error: catalogueError } = await context.supabase
    .from("skills")
    .select("id");
  if (catalogueError) {
    return {
      status: "error",
      message: "We could not load the skills catalogue. Try again.",
    };
  }
  const skillIds = (catalogue ?? []).map((row) => row.id as string);
  const { required, preferred } = parseSkillsForm(formData, skillIds);

  const { data: current, error: readError } = await context.supabase
    .from("job_skills")
    .select("skill_id")
    .eq("job_id", id);
  if (readError) {
    return { status: "error", message: "We could not load the job's skills. Try again." };
  }

  const desired = new Set([...required, ...preferred]);
  const removals = (current ?? [])
    .map((row) => row.skill_id as string)
    .filter((skillId) => !desired.has(skillId));

  for (const skillId of removals) {
    const { error } = await context.supabase
      .from("job_skills")
      .delete()
      .eq("job_id", id)
      .eq("skill_id", skillId);
    if (error) {
      return {
        status: "error",
        message: "We could not save the job's skills. Try again.",
      };
    }
  }

  if (desired.size > 0) {
    const rows = [
      ...required.map((skill_id) => ({ job_id: id, skill_id, is_required: true })),
      ...preferred.map((skill_id) => ({ job_id: id, skill_id, is_required: false })),
    ];
    const { error } = await context.supabase
      .from("job_skills")
      .upsert(rows, { onConflict: "job_id,skill_id" });
    if (error) {
      return {
        status: "error",
        message: "We could not save the job's skills. Try again.",
      };
    }
  }

  revalidatePath(`/employer/jobs/${id}/skills`);
  return { status: "notice", message: "Skills saved." };
}

/**
 * Moves one of the caller's jobs through its status lifecycle (task 3.4).
 * RLS only checks ownership, so the transition table is enforced here before
 * the write. The database trigger stamps `published_at` on publication.
 */
export async function transitionJobStatusAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await ownCompany();
  if ("message" in context) return { status: "error", message: context.message };

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) {
    return { status: "error", message: "We could not find that job." };
  }

  const { data: job, error: readError } = await context.supabase
    .from("jobs")
    .select("status")
    .eq("id", id)
    .eq("company_id", context.companyId)
    .maybeSingle();
  if (readError) {
    return { status: "error", message: "We could not load that job. Try again." };
  }
  if (!job) {
    return { status: "error", message: "We could not find that job." };
  }

  const raw = String(formData.get("status") ?? "");
  if (!(JOB_STATUSES as readonly string[]).includes(raw)) {
    return { status: "error", message: "That status change is not available." };
  }
  const target = raw as JobStatus;
  if (!canTransition(job.status as JobStatus, target)) {
    return { status: "error", message: "That status change is not available." };
  }

  const { error, count } = await context.supabase
    .from("jobs")
    .update({ status: target }, { count: "exact" })
    .eq("id", id)
    .eq("company_id", context.companyId);

  if (error?.code === "23514") {
    return { status: "error", message: "That status change is not available." };
  }
  if (error) {
    return {
      status: "error",
      message: "We could not change the job's status. Try again.",
    };
  }
  if (count === 0) {
    return { status: "error", message: "We could not find that job." };
  }

  revalidatePath("/employer/jobs");
  revalidatePath(`/employer/jobs/${id}/edit`);
  const message: Record<JobStatus, string> = {
    draft: "Job moved to drafts.",
    published: "Job published.",
    closed: "Job closed.",
    archived: "Job archived.",
  };
  return { status: "notice", message: message[target] };
}
