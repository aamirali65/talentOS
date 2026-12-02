import { APPLICATION_STATUSES, type ApplicationStatus } from "./stats";

/**
 * What a candidate may still do to one of their own applications.
 *
 * Pure, so the withdrawal rules are testable without a database. The RLS
 * policy `applications_update_candidate` is narrower still: a candidate may
 * only ever write `status = 'withdrawn'` to their own rows. This module decides
 * when that write is offered and when the action should still refuse it, so the
 * database and the interface agree.
 */

const KNOWN = APPLICATION_STATUSES as readonly string[];

const TERMINAL: readonly ApplicationStatus[] = ["hired", "rejected", "withdrawn"];

/** An application past these statuses is final; there is nothing to withdraw. */
export function canWithdraw(status: string): boolean {
  return KNOWN.includes(status) && !TERMINAL.includes(status as ApplicationStatus);
}

/**
 * The status dot tone for the tracking list, matching the dashboard's
 * distribution bar: interview is the brand colour, offer/hired positive,
 * rejected negative, everything else neutral.
 */
export function statusTone(
  status: string,
): "brand" | "positive" | "negative" | "neutral" {
  switch (status) {
    case "interview":
      return "brand";
    case "offer":
    case "hired":
      return "positive";
    case "rejected":
      return "negative";
    default:
      return "neutral";
  }
}
