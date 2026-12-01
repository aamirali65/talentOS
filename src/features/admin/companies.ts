import type { VerificationStatus } from "@/lib/admin/companies-list";

/**
 * The pure half of the verify/reject control: what the form meant, and what the
 * company's status becomes. Kept out of the action so the refusals are testable
 * without a session, a cookie jar or a server.
 */

export type VerificationDecision = "verify" | "reject";

export type VerificationIntent =
  | { ok: true; id: string; decision: VerificationDecision }
  | { ok: false; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `verify` and `reject` are the only two things the form can ask for. */
export function parseVerificationIntent(raw: {
  id?: unknown;
  decision?: unknown;
}): VerificationIntent {
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const decision = typeof raw.decision === "string" ? raw.decision.trim() : "";

  if (!UUID.test(id)) {
    return { ok: false, message: "That company could not be identified." };
  }
  if (decision !== "verify" && decision !== "reject") {
    return { ok: false, message: "That change is not one this panel can make." };
  }

  return { ok: true, id, decision };
}

/**
 * What the company's status becomes, and whether that is actually a change.
 *
 * There is deliberately no path back to `unverified`: it means "never
 * reviewed", and a review cannot be unseen. An administrator who was wrong
 * rejects the company instead, which is its own recorded decision.
 */
export function verificationOutcome(
  current: VerificationStatus,
  decision: VerificationDecision,
): { status: VerificationStatus; changes: boolean } {
  const status: VerificationStatus = decision === "verify" ? "verified" : "rejected";
  return { status, changes: status !== current };
}
