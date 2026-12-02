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
