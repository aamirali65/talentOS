import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";
import { computeCompletion, type Completion, type CompletionInput } from "./completion";

/**
 * Reads the fields the completion engine scores, straight from the candidate's
 * own rows. Nothing is cached and nothing is defaulted: a missing row counts as
 * a missing section.
 *
 * `candidateId` is `candidate_profiles.id`; the child tables reference that,
 * while `profiles` and `candidate_profiles` are reached through the user id.
 */
export async function readCompletionInput(
  supabase: SupabaseClient,
  ids: { userId: string; candidateId: string },
): Promise<CompletionInput> {
  const [
    { data: profile },
    { data: candidate },
    experience,
    education,
    skills,
    projects,
    certifications,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", ids.userId).maybeSingle(),
    supabase
      .from("candidate_profiles")
      .select(
        "headline, summary, location, preferred_work_arrangement, expected_salary_min, expected_salary_max",
      )
      .eq("id", ids.candidateId)
      .maybeSingle(),
    supabase
      .from("work_experience")
      .select("id", { count: "exact", head: true })
      .eq("candidate_profile_id", ids.candidateId),
    supabase
      .from("education")
      .select("id", { count: "exact", head: true })
      .eq("candidate_profile_id", ids.candidateId),
    supabase
      .from("candidate_skills")
      .select("skill_id", { count: "exact", head: true })
      .eq("candidate_profile_id", ids.candidateId),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("candidate_profile_id", ids.candidateId),
    supabase
      .from("certifications")
      .select("id", { count: "exact", head: true })
      .eq("candidate_profile_id", ids.candidateId),
  ]);

  return {
    hasName: Boolean(profile?.full_name?.trim()),
    hasHeadline: Boolean(candidate?.headline?.trim()),
    hasLocation: Boolean(candidate?.location?.trim()),
    summaryLength: candidate?.summary?.trim().length ?? 0,
    experienceCount: experience.count ?? 0,
    educationCount: education.count ?? 0,
    skillCount: skills.count ?? 0,
    projectCount: projects.count ?? 0,
    certificationCount: certifications.count ?? 0,
    hasWorkArrangement: Boolean(candidate?.preferred_work_arrangement),
    hasSalaryRange:
      candidate?.expected_salary_min !== null &&
      candidate?.expected_salary_min !== undefined &&
      candidate?.expected_salary_max !== null &&
      candidate?.expected_salary_max !== undefined,
  };
}

/** Convenience for a page that only has the signed-in user id. */
export async function getCandidateCompletion(userId: string): Promise<Completion | null> {
  const supabase = await createServerSupabase();
  const { data: candidate } = await supabase
    .from("candidate_profiles")
    .select("id")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!candidate) return null;

  const input = await readCompletionInput(supabase, {
    userId,
    candidateId: candidate.id as string,
  });

  return computeCompletion(input);
}
