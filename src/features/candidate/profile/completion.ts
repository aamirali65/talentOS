/**
 * Profile completion, computed from the fields the candidate actually filled.
 *
 * The stored `candidate_profiles.profile_completion` column only counts five
 * things at 20 each, so it cannot say which section is missing or distinguish a
 * required gap from an optional one. This engine is the source the interface
 * uses; it never invents a figure and never awards credit for a blank field.
 *
 * Weights sum to 100. Projects and certifications are optional: they raise the
 * score but their absence never blocks "Profile complete", which is reached at
 * the 85 points the required sections are worth.
 */

export type CompletionInput = {
  hasName: boolean;
  hasHeadline: boolean;
  hasLocation: boolean;
  /** Characters of written summary; a one-liner earns part of the weight. */
  summaryLength: number;
  experienceCount: number;
  educationCount: number;
  skillCount: number;
  projectCount: number;
  certificationCount: number;
  hasWorkArrangement: boolean;
  hasSalaryRange: boolean;
};

export type SectionKey =
  | "personal"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "preferences"
  | "projects"
  | "certifications";

export type CompletionSection = {
  key: SectionKey;
  label: string;
  weight: number;
  earned: number;
  done: boolean;
  optional: boolean;
  /** What is still missing, in the candidate's words. */
  hint: string;
  href: string;
};

export type Completion = {
  /** 0-100, from real fields only. */
  score: number;
  requiredPoints: number;
  /** True when every required section is filled (score is then at least 85). */
  complete: boolean;
  sections: CompletionSection[];
  /** The most valuable thing still missing, or null when nothing required is. */
  nextStep: CompletionSection | null;
};

const REQUIRED_POINTS = 85;

const ORDER: SectionKey[] = [
  "personal",
  "summary",
  "experience",
  "skills",
  "education",
  "preferences",
  "projects",
  "certifications",
];

function clamp(value: number, max: number): number {
  return Math.max(0, Math.min(max, value));
}

export function computeCompletion(input: CompletionInput): Completion {
  const personal = clamp(
    (input.hasName ? 4 : 0) + (input.hasHeadline ? 3 : 0) + (input.hasLocation ? 3 : 0),
    10,
  );

  const summary =
    input.summaryLength >= 80
      ? 10
      : input.summaryLength >= 40
        ? 7
        : input.summaryLength > 0
          ? 4
          : 0;

  const experience =
    input.experienceCount >= 2 ? 20 : input.experienceCount === 1 ? 15 : 0;

  const skills =
    input.skillCount >= 5
      ? 20
      : input.skillCount >= 3
        ? 15
        : input.skillCount >= 1
          ? 8
          : 0;

  const education = input.educationCount >= 1 ? 15 : 0;

  const preferences =
    input.hasWorkArrangement && input.hasSalaryRange
      ? 10
      : input.hasWorkArrangement || input.hasSalaryRange
        ? 5
        : 0;

  const projects = input.projectCount >= 1 ? 10 : 0;
  const certifications = input.certificationCount >= 1 ? 5 : 0;

  const sections: CompletionSection[] = [
    {
      key: "personal",
      label: "Personal details",
      weight: 10,
      earned: personal,
      done: personal === 10,
      optional: false,
      hint: !input.hasName
        ? "Add your full name"
        : !input.hasHeadline
          ? "Add a professional headline"
          : "Add your location",
      href: "/profile",
    },
    {
      key: "summary",
      label: "Professional summary",
      weight: 10,
      earned: summary,
      done: summary === 10,
      optional: false,
      hint:
        summary === 10
          ? "Written"
          : summary === 0
            ? "Write a short summary of your work"
            : "Expand your summary to a few sentences",
      href: "/profile",
    },
    {
      key: "experience",
      label: "Work experience",
      weight: 20,
      earned: experience,
      done: experience === 20,
      optional: false,
      hint:
        experience === 20
          ? "Two or more roles"
          : experience === 0
            ? "Add your first role"
            : "Add another role, or a previous one",
      href: "/profile/experience",
    },
    {
      key: "skills",
      label: "Skills",
      weight: 20,
      earned: skills,
      done: skills === 20,
      optional: false,
      hint:
        skills === 20
          ? "Five or more skills"
          : skills === 0
            ? "Add the skills you use at work"
            : `Add ${5 - input.skillCount} more`,
      href: "/profile/skills",
    },
    {
      key: "education",
      label: "Education",
      weight: 15,
      earned: education,
      done: education === 15,
      optional: false,
      hint: education === 15 ? "Added" : "Add your highest qualification",
      href: "/profile/education",
    },
    {
      key: "preferences",
      label: "Job preferences",
      weight: 10,
      earned: preferences,
      done: preferences === 10,
      optional: false,
      hint:
        preferences === 10
          ? "Saved"
          : !input.hasWorkArrangement
            ? "Choose how you want to work"
            : "Add your expected salary range",
      href: "/profile",
    },
    {
      key: "projects",
      label: "Projects",
      weight: 10,
      earned: projects,
      done: projects === 10,
      optional: true,
      hint: projects === 10 ? "Added" : "Optional: show work you built",
      href: "/profile/projects",
    },
    {
      key: "certifications",
      label: "Certifications",
      weight: 5,
      earned: certifications,
      done: certifications === 5,
      optional: true,
      hint: certifications === 5 ? "Added" : "Optional: add a certificate",
      href: "/profile/certifications",
    },
  ];

  const score = clamp(
    sections.reduce((total, section) => total + section.earned, 0),
    100,
  );

  const requiredSections = sections.filter((section) => !section.optional);
  const requiredEarned = requiredSections.reduce(
    (total, section) => total + section.earned,
    0,
  );

  const ordered = ORDER.map((key) => sections.find((section) => section.key === key)!);

  // The next step is the open required section worth the most points, with the
  // onboarding order breaking ties: a candidate who has written nothing is sent
  // to the highest-value section, not to whichever field happens to come first.
  const nextStep =
    ordered
      .filter((section) => !section.optional && !section.done)
      .sort((a, b) => b.weight - b.earned - (a.weight - a.earned))[0] ?? null;

  return {
    score,
    requiredPoints: requiredEarned,
    complete: requiredEarned >= REQUIRED_POINTS,
    sections: ordered,
    nextStep,
  };
}
