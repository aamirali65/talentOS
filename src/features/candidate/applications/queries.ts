import "server-only";

import { getCandidateSession } from "../session";

/**
 * Reads for the apply panel. Kept out of the `"use server"` action module so
 * they stay server-side reads rather than callable endpoints.
 */

export type MyApplication = {
  id: string;
  status: string;
  submitted_at: string;
};

/** The signed-in candidate's application to one job, if there is one. */
export async function readMyApplication(jobId: string): Promise<MyApplication | null> {
  const context = await getCandidateSession();
  if (!context) return null;

  const { data } = await context.supabase
    .from("applications")
    .select("id, status, submitted_at")
    .eq("job_id", jobId)
    .eq("candidate_profile_id", context.candidateId)
    .maybeSingle();

  return (data as MyApplication | null) ?? null;
}

export type MyResume = {
  id: string;
  file_name: string;
  is_primary: boolean;
  created_at: string;
};

/** The candidate's CVs, newest first; the primary one is preselected by the form. */
type CompanyEmbed = { name: string } | { name: string }[] | null;
type JobEmbed =
  | {
      id: string;
      title: string;
      location: string | null;
      work_arrangement: string;
      employment_type: string;
      salary_min: number | null;
      salary_max: number | null;
      salary_currency: string | null;
      company: CompanyEmbed;
    }
  | Array<{
      id: string;
      title: string;
      location: string | null;
      work_arrangement: string;
      employment_type: string;
      salary_min: number | null;
      salary_max: number | null;
      salary_currency: string | null;
      company: CompanyEmbed;
    }>
  | null;

function firstEmbed<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export type MyApplicationWithJob = {
  id: string;
  status: string;
  submittedAt: string;
  jobId: string;
  jobTitle: string;
  companyName: string | null;
  location: string | null;
  workArrangement: string;
  employmentType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
};

/**
 * The candidate's applications with enough job detail for the dashboard list:
 * title, company, location, arrangement, type and salary. Ordered newest first
 * so an application just sent is the first row.
 */
export async function listMyApplicationsWithJobs(): Promise<MyApplicationWithJob[]> {
  const context = await getCandidateSession();
  if (!context) return [];

  const { data } = await context.supabase
    .from("applications")
    .select(
      "id, status, submitted_at, job:jobs(id, title, location, work_arrangement, employment_type, salary_min, salary_max, salary_currency, company:companies(name))",
    )
    .eq("candidate_profile_id", context.candidateId)
    .order("submitted_at", { ascending: false });

  return (
    (data ?? []) as Array<{
      id: string;
      status: string;
      submitted_at: string;
      job: JobEmbed;
    }>
  ).map((row) => {
    const job = firstEmbed(row.job);
    const company = job ? firstEmbed(job.company) : null;
    return {
      id: row.id,
      status: row.status,
      submittedAt: row.submitted_at,
      jobId: job?.id ?? "",
      jobTitle: job?.title ?? "This job is no longer listed",
      companyName: company?.name ?? null,
      location: job?.location ?? null,
      workArrangement: job?.work_arrangement ?? "onsite",
      employmentType: job?.employment_type ?? "full_time",
      salaryMin: job?.salary_min ?? null,
      salaryMax: job?.salary_max ?? null,
      salaryCurrency: job?.salary_currency ?? null,
    };
  });
}

export async function listMyResumes(): Promise<MyResume[]> {
  const context = await getCandidateSession();
  if (!context) return [];

  const { data } = await context.supabase
    .from("resumes")
    .select("id, file_name, is_primary, created_at")
    .eq("candidate_profile_id", context.candidateId)
    .order("created_at", { ascending: false });

  return (data ?? []) as MyResume[];
}
