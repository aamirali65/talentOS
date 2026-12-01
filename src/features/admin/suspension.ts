import type { UserRole } from "@/types";

/**
 * The pure half of the suspend/restore control: what the form meant, and
 * whether the database should be asked to do it. Kept out of the action so the
 * refusals are testable without a session, a cookie jar or a server.
 */

export type SuspensionIntent =
  { ok: true; id: string; suspend: boolean } | { ok: false; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `suspend` and `restore` are the only two things the form can ask for. */
export function parseSuspensionIntent(raw: {
  id?: unknown;
  action?: unknown;
}): SuspensionIntent {
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const action = typeof raw.action === "string" ? raw.action.trim() : "";

  if (!UUID.test(id)) {
    return { ok: false, message: "That account could not be identified." };
  }
  if (action !== "suspend" && action !== "restore") {
    return { ok: false, message: "That change is not one this panel can make." };
  }

  return { ok: true, id, suspend: action === "suspend" };
}

export type SuspensionDecision = { ok: true } | { ok: false; message: string };

/**
 * Who may be suspended from this panel.
 *
 * An administrator is refused in both directions: the panel is not the place to
 * lock out the account that manages it, and an admin suspending another admin
 * would need a policy the product has not set. The action repeats these checks
 * after reading the target's role from the database, so a hand-made request gets
 * the same answer as the rendered form.
 */
export function decideSuspension(input: {
  actorId: string;
  targetId: string;
  targetRole: UserRole;
  suspend: boolean;
}): SuspensionDecision {
  if (input.suspend && input.targetId === input.actorId) {
    return { ok: false, message: "You cannot suspend your own account." };
  }
  if (input.targetRole === "admin") {
    return {
      ok: false,
      message: "Administrator accounts cannot be suspended from this panel.",
    };
  }
  return { ok: true };
}
