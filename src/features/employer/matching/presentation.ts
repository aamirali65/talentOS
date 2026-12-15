import type { MatchCriterion, MatchProvider } from "@/types/matching";

/** Plain-language labels for the breakdown rows (task 5.2). */
export const CRITERION_LABEL: Record<MatchCriterion, string> = {
  required_skills: "Required skills",
  preferred_skills: "Preferred skills",
  experience: "Experience",
  education: "Education",
  location: "Location",
  work_arrangement: "Work arrangement",
  preferences: "Preferences",
};

/**
 * The provider line is honest about what actually produced the score. No AI
 * provider is wired today, so a configured provider that fails still yields a
 * deterministic result rather than a fabricated AI explanation.
 */
export function providerNotice(
  configuredProvider: string,
  resultProvider: MatchProvider,
): string {
  if (resultProvider !== "deterministic") {
    return "The ranking was produced with an AI provider.";
  }
  if (configuredProvider && configuredProvider !== "none") {
    return "The AI provider is unavailable. These are deterministic scores.";
  }
  return "Scores are deterministic. No AI provider is configured.";
}
