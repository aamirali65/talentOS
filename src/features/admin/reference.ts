/**
 * The reference catalogue behind job posting: industries, job categories and
 * skills. Admin-owned data, validated here so the page and the Server Action
 * refuse the same input for the same reason.
 */

export const REFERENCE_KINDS = ["industry", "job_category", "skill"] as const;
export type ReferenceKind = (typeof REFERENCE_KINDS)[number];

export const REFERENCE_KIND_LABEL: Record<ReferenceKind, string> = {
  industry: "Industry",
  job_category: "Job category",
  skill: "Skill",
};

export const REFERENCE_TABLE: Record<ReferenceKind, string> = {
  industry: "industries",
  job_category: "job_categories",
  skill: "skills",
};

/** A slug that is only ever a-z, 0-9 and single hyphens. */
export function slugify(value: string): string {
  return (
    value
      .normalize("NFKD")
      // Separate accents from their base letter, then drop the accent marks.
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64)
      .replace(/-+$/g, "")
  );
}

export function isReferenceKind(value: unknown): value is ReferenceKind {
  return (
    typeof value === "string" && (REFERENCE_KINDS as readonly string[]).includes(value)
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export type ParsedReference = {
  name: string;
  /** Industries and job categories only; null for a skill. */
  slug: string | null;
  /** Skills only; null when left blank. */
  category: string | null;
};

export type ParseReferenceResult =
  | { ok: true; value: ParsedReference }
  | { ok: false; message: string; field: "name" | "slug" | "category" };

export type RawReferenceForm = {
  name?: unknown;
  slug?: unknown;
  category?: unknown;
};

/**
 * Validate one-reference form. `slug` is accepted so a non-Latin name can still
 * be given a stable URL part; when it is blank the slug is derived from the
 * name, and when that derivation is empty the form is refused rather than
 * storing a meaningless key.
 */
export function parseReferenceForm(
  kind: ReferenceKind,
  raw: RawReferenceForm,
): ParseReferenceResult {
  const name = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ") : "";

  if (!name) {
    return {
      ok: false,
      field: "name",
      message: `Enter a ${REFERENCE_KIND_LABEL[kind].toLowerCase()} name.`,
    };
  }
  if (name.length > 80) {
    return {
      ok: false,
      field: "name",
      message: "Keep the name to 80 characters or fewer.",
    };
  }

  if (kind === "skill") {
    const category =
      typeof raw.category === "string" ? raw.category.trim().replace(/\s+/g, " ") : "";

    if (category.length > 60) {
      return {
        ok: false,
        field: "category",
        message: "Keep the category to 60 characters or fewer.",
      };
    }

    return { ok: true, value: { name, slug: null, category: category || null } };
  }

  const supplied = typeof raw.slug === "string" ? raw.slug.trim() : "";
  const slug = supplied ? slugify(supplied) : slugify(name);

  if (!slug) {
    return {
      ok: false,
      field: "slug",
      message:
        "That name produced no URL slug. Add one using Latin letters, numbers and hyphens.",
    };
  }

  return { ok: true, value: { name, slug, category: null } };
}

/** A readable usage line for the delete guard. */
export function usageLabel(kind: ReferenceKind, count: number): string {
  const noun =
    kind === "industry"
      ? count === 1
        ? "company"
        : "companies"
      : kind === "job_category"
        ? count === 1
          ? "job"
          : "jobs"
        : count === 1
          ? "profile or job entry"
          : "profile or job entries";

  return `Used by ${count} ${noun}`;
}
