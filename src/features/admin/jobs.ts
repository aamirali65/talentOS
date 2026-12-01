import type { ModerationStatus } from "@/lib/admin/jobs-list";

/**
 * The pure half of the moderation control: what the form meant, and what the
 * job's moderation status becomes. Kept out of the action so the refusals are
 * testable without a session, a cookie jar or a server.
 */

export type ModerationDecision = "approve" | "flag" | "remove";

export type ModerationIntent =
  { ok: true; id: string; decision: ModerationDecision } | { ok: false; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DECISIONS: Record<ModerationDecision, ModerationStatus> = {
  approve: "approved",
  flag: "flagged",
  remove: "removed",
};

/** `approve`, `flag` and `remove` are the only three things the form may ask for. */
export function parseModerationIntent(raw: {
  id?: unknown;
  decision?: unknown;
}): ModerationIntent {
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const decision = typeof raw.decision === "string" ? raw.decision.trim() : "";

  if (!UUID.test(id)) {
    return { ok: false, message: "That job could not be identified." };
  }
  if (decision !== "approve" && decision !== "flag" && decision !== "remove") {
    return { ok: false, message: "That change is not one this panel can make." };
  }

  return { ok: true, id, decision };
}

/**
 * What the job's moderation status becomes, and whether that is a change.
 *
 * There is no path back to `pending`: it means "not yet reviewed", and a review
 * cannot be unseen. A moderator who was wrong approves the job again.
 */
export function moderationOutcome(
  current: ModerationStatus,
  decision: ModerationDecision,
): { status: ModerationStatus; changes: boolean } {
  const status = DECISIONS[decision];
  return { status, changes: status !== current };
}
