import type { ApplicationStatus } from "./list";

/**
 * The employer's active shortlist (task 4.4). `shortlisted`, `interview` and
 * `offer` are one continuing shortlist: moving a candidate forward must not
 * make them disappear from the recruiter's view. Terminal and early statuses
 * are excluded.
 */
export const SHORTLIST_STATUSES: readonly ApplicationStatus[] = [
  "shortlisted",
  "interview",
  "offer",
];

export function isShortlisted(status: ApplicationStatus): boolean {
  return SHORTLIST_STATUSES.includes(status);
}
