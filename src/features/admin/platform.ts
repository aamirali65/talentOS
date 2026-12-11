import type { MatchCriterion } from "@/types/matching";

/**
 * Presentation helpers for the admin settings page (Phase 6).
 *
 * Pure and dependency-free: the page states the rules this deployment enforces,
 * and these functions turn the constants that enforce them into readable text.
 * None of them decides anything; `@/lib/matching/score` and
 * `../candidate/cv/limits` stay the single source of truth for the values.
 */

export const CRITERION_LABELS: Record<MatchCriterion, string> = {
  required_skills: "Required skills",
  preferred_skills: "Preferred skills",
  experience: "Experience",
  education: "Education",
  location: "Location",
  work_arrangement: "Work arrangement",
  preferences: "Preferences",
};

/** The order the matcher reports criteria in, so the page matches the product. */
const SHOWN_ORDER: MatchCriterion[] = [
  "required_skills",
  "preferred_skills",
  "experience",
  "education",
  "location",
  "work_arrangement",
];

export type WeightRow = {
  criterion: MatchCriterion;
  label: string;
  percent: number;
};

/**
 * Rows for the weights table: only the criteria the engine actually weighs, in
 * report order. A criterion worth zero (a reserved one) is left out rather than
 * shown as "0%", because it does not affect any score today.
 */
export function weightRows(weights: Record<MatchCriterion, number>): WeightRow[] {
  return SHOWN_ORDER.filter((criterion) => weights[criterion] > 0).map((criterion) => ({
    criterion,
    label: CRITERION_LABELS[criterion],
    percent: Math.round(weights[criterion] * 100),
  }));
}

/** Bytes in binary units, one decimal at most: "5 MiB", "1.5 KiB", "512 B". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "unknown";
  if (bytes < 1024) return `${Math.trunc(bytes)} B`;

  const units = ["KiB", "MiB", "GiB"] as const;
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }

  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} ${units[unit]}`;
}

/** A byte count with thousand separators, independent of the server's locale. */
export function groupDigits(value: number): string {
  if (!Number.isFinite(value)) return "unknown";
  return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const MIME_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "Word (.docx)",
};

/** A friendly label for a stored MIME type; anything unknown is shown as-is. */
export function mimeLabel(mimeType: string): string {
  return MIME_LABELS[mimeType] ?? mimeType;
}
