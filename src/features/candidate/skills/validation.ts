import type { FieldErrors } from "@/lib/forms";

/**
 * Validation for a candidate skill (task 3.2.3).
 *
 * Pure, so the rules are tested without a browser or a database. The skill
 * itself is chosen from the seeded catalogue, so a new entry needs a catalogue
 * id; proficiency and years are optional, because a candidate often knows the
 * skill without wanting to put a number on it.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One decimal place, no more, because the column is `numeric(4, 1)`. */
const YEARS = /^\d{1,2}(\.\d)?$/;

export const PROFICIENCY_LABELS = {
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
} as const;

export type Proficiency = keyof typeof PROFICIENCY_LABELS;

export type SkillValues = {
  /** `candidate_skills.id`; null when adding. */
  id: string | null;
  /** `skills.id`; only required when adding. */
  skillId: string | null;
  proficiency: Proficiency | null;
  yearsExperience: number | null;
};

export function parseSkillForm(formData: FormData): {
  values: SkillValues;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const rawId = String(formData.get("id") ?? "").trim();
  const id = rawId === "" ? null : rawId;
  if (id !== null && !UUID.test(id)) {
    fieldErrors.id = "That skill could not be found.";
  }

  const rawSkill = String(formData.get("skill_id") ?? "").trim();
  let skillId: string | null = null;
  if (id === null) {
    if (rawSkill === "") fieldErrors.skill_id = "Choose a skill.";
    else if (!UUID.test(rawSkill)) fieldErrors.skill_id = "Choose a skill from the list.";
    else skillId = rawSkill;
  }

  const rawProficiency = String(formData.get("proficiency") ?? "").trim();
  let proficiency: Proficiency | null = null;
  if (rawProficiency !== "") {
    const value = Number(rawProficiency);
    if (![1, 2, 3, 4, 5].includes(value)) {
      fieldErrors.proficiency = "Choose a level between Beginner and Expert.";
    } else {
      proficiency = value as Proficiency;
    }
  }

  const rawYears = String(formData.get("years_experience") ?? "").trim();
  let yearsExperience: number | null = null;
  if (rawYears !== "") {
    if (!YEARS.test(rawYears)) {
      fieldErrors.years_experience = "Use a number of years, such as 3 or 2.5.";
    } else {
      const value = Number(rawYears);
      if (value > 60) {
        fieldErrors.years_experience = "Keep the years under 60.";
      } else {
        yearsExperience = value;
      }
    }
  }

  return {
    values: { id, skillId, proficiency, yearsExperience },
    fieldErrors,
  };
}

/**
 * The one line a skill card shows under its name. Each part is optional, so
 * every partial case says something different rather than guessing.
 */
export function formatSkillMeta(
  proficiency: number | null,
  yearsExperience: number | null,
): string | null {
  const level =
    proficiency !== null && proficiency in PROFICIENCY_LABELS
      ? PROFICIENCY_LABELS[proficiency as Proficiency]
      : null;

  const years =
    yearsExperience === null
      ? null
      : `${yearsExperience} ${yearsExperience === 1 ? "year" : "years"}`;

  if (level && years) return `${level} · ${years}`;
  return level ?? years;
}
