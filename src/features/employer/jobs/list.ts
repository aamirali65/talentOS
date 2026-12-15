import type { EmploymentType, WorkArrangement } from "@/lib/jobs/discovery";

/**
 * Pure presentation rules for the employer's own job list (Ahmed Phase 3,
 * task 3.1). No database access lives here, so the labels and the money
 * normalisation are tested without a live client.
 */
export type EmployerJobRow = {
  id: string;
  title: string;
  status: "draft" | "published" | "closed" | "archived";
  work_arrangement: WorkArrangement;
  employment_type: EmploymentType;
  location: string | null;
  // PostgREST can return numeric(4,1) and integer columns as strings.
  salary_min: number | string | null;
  salary_max: number | string | null;
  salary_currency: string | null;
  created_at: string;
};

export const STATUS_LABEL: Record<EmployerJobRow["status"], string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  archived: "Archived",
};

// Meaning comes from the word and a semantic text tone; the pill stays neutral.
export const STATUS_TONE: Record<EmployerJobRow["status"], string> = {
  draft: "text-ink-secondary",
  published: "text-positive",
  closed: "text-warning",
  archived: "text-ink-muted",
};

export function normaliseAmount(value: number | string | null): number | null {
  if (value === null || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}
