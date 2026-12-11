import { dashboardPathFor } from "@/lib/auth/role-home";
import type { UserRole } from "@/types";

/**
 * The onboarding essentials a signed-in user still has to provide, read from
 * the database right after a sign-in and reduced to a routing decision.
 *
 * Kept as plain values so the "does this account still need onboarding?"
 * decision is a pure function that can be unit tested without a database, a
 * cookie jar or a server.
 */
export type OnboardingFacts = {
  role: UserRole;
  /** Candidates only: the headline they gave at onboarding. */
  headline: string | null;
  /** Candidates only: the location they gave at onboarding. */
  location: string | null;
  /** Employers only: the job title they gave at onboarding. */
  jobTitle: string | null;
};

/**
 * Whether the user's onboarding essentials are in place.
 *
 * The sign-in flow uses this to decide where a freshly signed-in user belongs:
 * an account that has not finished onboarding yet goes to `/onboarding`, a
 * complete one goes to the page its role uses next.
 *
 * - Candidate: onboarding is complete once they have a headline or a location
 *   — the two things the onboarding form asks for before the profile counts as
 *   started. Location and discoverability can still change later, and the
 *   summary / skills / experience / education / CV steps are separate tasks
 *   that do not reopen onboarding.
 * - Employer: onboarding is complete once they have a job title at the company.
 * - Admin: no onboarding step of their own, so they are always complete.
 */
export function hasCompletedOnboarding(facts: OnboardingFacts): boolean {
  if (facts.role === "candidate") {
    const headline = (facts.headline ?? "").trim();
    const location = (facts.location ?? "").trim();
    return headline.length > 0 || location.length > 0;
  }
  if (facts.role === "employer") {
    return (facts.jobTitle ?? "").trim().length > 0;
  }
  return facts.role === "admin";
}

/**
 * Where a signed-in user should land after a successful email sign-in:
 * `/onboarding` while the essentials are missing, otherwise the role's own
 * dashboard, read from the same table the header and the hero use. Before the
 * employer workspace existed this sent an employer (and an admin) to `/`, the
 * marketing home, which was the "workspace is unbuilt" half of R-004.
 */
export function onboardingDestination(facts: OnboardingFacts): string {
  if (!hasCompletedOnboarding(facts)) return "/onboarding";
  return dashboardPathFor(facts.role);
}
