import type { ApplicationStatus } from "./list";

/**
 * Employer application transitions (task 4.3). This mirrors the database's
 * `applications_guard_status` trigger exactly — RLS alone would allow any
 * status — so the UI shows only moves the database will accept.
 *
 * `hired`, `rejected` and `withdrawn` are terminal. A candidate may withdraw
 * their own application; every other move here is an employer action.
 */
const NEXT: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  submitted: ["under_review", "rejected"],
  under_review: ["shortlisted", "rejected"],
  shortlisted: ["interview", "rejected"],
  interview: ["offer", "rejected"],
  offer: ["hired", "rejected"],
  hired: [],
  rejected: [],
  withdrawn: [],
};

export const APPLICATION_ACTION_LABEL: Partial<Record<ApplicationStatus, string>> = {
  under_review: "Start review",
  shortlisted: "Shortlist",
  interview: "Move to interview",
  offer: "Make offer",
  hired: "Mark hired",
  rejected: "Reject",
};

export function nextApplicationStatuses(
  status: ApplicationStatus,
): readonly ApplicationStatus[] {
  return NEXT[status] ?? [];
}

export function canTransitionApplication(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  return nextApplicationStatuses(from).includes(to);
}
