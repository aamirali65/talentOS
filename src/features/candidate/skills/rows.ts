/**
 * Normalising the skills catalogue and the candidate's saved rows (task 3.2.3).
 *
 * PostgREST can return a to-one embed as an array, so the page cannot assume an
 * object. Kept pure and tested so the page only renders a view that has already
 * been checked.
 */

export type CatalogueSkill = {
  id: string;
  name: string;
  category: string | null;
};

export type SkillEntry = {
  /** `candidate_skills.id` */
  id: string;
  skillId: string;
  name: string;
  category: string | null;
  proficiency: number | null;
  yearsExperience: number | null;
};

type SkillCarrier =
  | { id: string; name: string; category: string | null }
  | { id: string; name: string; category: string | null }[]
  | null;

export type CandidateSkillRow = {
  id: string;
  skill_id: string;
  proficiency: number | null;
  /** `numeric` arrives as a string from PostgREST in some shapes. */
  years_experience: number | string | null;
  skill: SkillCarrier;
};

function pickSkill(skill: SkillCarrier): CatalogueSkill | null {
  const row = Array.isArray(skill) ? (skill[0] ?? null) : skill;
  if (!row) return null;
  return { id: row.id, name: row.name, category: row.category };
}

/**
 * The candidate's saved skills, with the catalogue name attached. A row whose
 * skill has disappeared from the catalogue is dropped rather than rendered as
 * a nameless card; the foreign key makes that case impossible in practice.
 */
export function normaliseSkillRows(rows: CandidateSkillRow[]): SkillEntry[] {
  const entries: SkillEntry[] = [];
  for (const row of rows) {
    const skill = pickSkill(row.skill);
    if (!skill) continue;
    entries.push({
      id: row.id,
      skillId: row.skill_id,
      name: skill.name,
      category: skill.category,
      proficiency: row.proficiency,
      yearsExperience:
        row.years_experience === null ? null : Number(row.years_experience),
    });
  }
  return entries;
}

export type CatalogueGroup = {
  category: string;
  skills: CatalogueSkill[];
};

/** Catalogue skills grouped for a select, categories and names alphabetical. */
export function groupCatalogue(skills: CatalogueSkill[]): CatalogueGroup[] {
  const groups = new Map<string, CatalogueSkill[]>();
  for (const skill of skills) {
    const key = skill.category?.trim() || "Other";
    const list = groups.get(key) ?? [];
    list.push(skill);
    groups.set(key, list);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, list]) => ({
      category,
      skills: [...list].sort((a, b) => a.name.localeCompare(b.name)),
    }));
}

export type EntryGroup = {
  category: string;
  entries: SkillEntry[];
};

/** The candidate's saved skills grouped the same way, for the page headings. */
export function groupEntries(entries: SkillEntry[]): EntryGroup[] {
  const groups = new Map<string, SkillEntry[]>();
  for (const entry of entries) {
    const key = entry.category?.trim() || "Other";
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, list]) => ({
      category,
      entries: [...list].sort((a, b) => a.name.localeCompare(b.name)),
    }));
}
