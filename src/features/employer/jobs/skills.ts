/**
 * Pure parsing for the job skills form (Ahmed Phase 3, task 3.3).
 *
 * The browser never decides which skills exist: only ids from the catalogue
 * read on the server are considered, and all other field names are ignored.
 * `job_skills.is_required` is the single source of truth for required vs
 * preferred; `weight` keeps its database default.
 */
export type SkillChoice = "none" | "required" | "preferred";

export const SKILL_CHOICES: ReadonlyArray<{ value: SkillChoice; label: string }> = [
  { value: "none", label: "Not included" },
  { value: "required", label: "Required" },
  { value: "preferred", label: "Preferred" },
];

export function skillFieldName(skillId: string): string {
  return `skill_${skillId}`;
}

export function parseSkillsForm(
  formData: FormData,
  skillIds: readonly string[],
): { required: string[]; preferred: string[] } {
  const required: string[] = [];
  const preferred: string[] = [];
  const allowed = new Set(skillIds);

  for (const id of skillIds) {
    if (!allowed.has(id)) continue;
    const value = String(formData.get(skillFieldName(id)) ?? "none");
    if (value === "required") required.push(id);
    else if (value === "preferred") preferred.push(id);
  }

  return { required, preferred };
}
