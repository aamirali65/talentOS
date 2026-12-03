import "server-only";

import { getCandidateSession } from "../session";
import type { SavedJobCarrier } from "./rows";

/**
 * Reads for saved jobs (task 5.5), kept out of the `"use server"` module so they
 * stay server-side reads rather than callable endpoints.
 */

export type SavedJobRow = {
  job_id: string;
  created_at: string;
  job: SavedJobCarrier;
};

/** True when the signed-in candidate has this job saved. */
export async function isJobSaved(jobId: string): Promise<boolean> {
  const context = await getCandidateSession();
  if (!context) return false;

  const { data } = await context.supabase
    .from("saved_jobs")
    .select("job_id")
    .eq("candidate_profile_id", context.candidateId)
    .eq("job_id", jobId)
    .maybeSingle();

  return Boolean(data);
}

/** The candidate's saved jobs, most recently saved first. */
export async function listMySavedJobs(): Promise<SavedJobRow[]> {
  const context = await getCandidateSession();
  if (!context) return [];

  const { data } = await context.supabase
    .from("saved_jobs")
    .select(
      "job_id, created_at, job:jobs(id, title, location, work_arrangement, employment_type, salary_min, salary_max, salary_currency, company:companies(name))",
    )
    .eq("candidate_profile_id", context.candidateId)
    .order("created_at", { ascending: false });

  return (data ?? []) as SavedJobRow[];
}
