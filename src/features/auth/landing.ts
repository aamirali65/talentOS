import type { createServerSupabase } from "@/lib/supabase/server";
import type { UserRole } from "@/types";
import { onboardingDestination, type OnboardingFacts } from "./onboarding-state";

/**
 * Where a signed-in account belongs: `/onboarding` while its essentials are
 * missing, the role's own page once they are saved.
 *
 * The decision itself lives in the pure `onboarding-destination` module so it
 * can be unit tested without a database; this helper only reads the rows.
 *
 * The role and the onboarding state are read from the database on the server, so
 * a candidate cannot choose to land in the employer area by editing a form.
 */
export async function landingPathFor(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  userId: string,
): Promise<string> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) return "/";

  const facts: OnboardingFacts = {
    role: profile.role as UserRole,
    headline: null,
    location: null,
    jobTitle: null,
  };

  if (facts.role === "candidate") {
    const { data: candidate } = await supabase
      .from("candidate_profiles")
      .select("headline, location")
      .eq("profile_id", userId)
      .maybeSingle();
    facts.headline = candidate?.headline ?? null;
    facts.location = candidate?.location ?? null;
  }

  if (facts.role === "employer") {
    const { data: employer } = await supabase
      .from("employer_profiles")
      .select("job_title")
      .eq("profile_id", userId)
      .maybeSingle();
    facts.jobTitle = employer?.job_title ?? null;
  }

  return onboardingDestination(facts);
}
