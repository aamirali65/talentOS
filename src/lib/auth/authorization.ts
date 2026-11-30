import type { UserRole } from "@/types";

/**
 * The decision half of the authorization helper, kept pure so it can be tested
 * without a database, a cookie jar or a server.
 *
 * The four reasons are deliberately distinct. An earlier version collapsed all
 * of them into "unauthenticated", which meant a transient database error — or a
 * missing profile row — was reported as "you are signed out" and the caller
 * redirected a signed-in user to the login page. That is a logout the user never
 * asked for, caused by us.
 */
export type AuthorizationReason =
  "unauthenticated" | "forbidden" | "suspended" | "unavailable";

export type AuthorizationResult =
  | { allowed: true; userId: string; role: UserRole }
  | { allowed: false; reason: AuthorizationReason };

/** What the caller managed to learn about the current user. */
export type ProfileRead =
  | { kind: "ok"; userId: string; role: UserRole; isSuspended: boolean }
  | { kind: "no_session" }
  | { kind: "unavailable" };

/**
 * Order matters: suspended is checked before the role, because "your account is
 * suspended" is the useful message whether or not the role would also have been
 * refused, and forbidden is only reported when we actually know the role.
 */
export function decideAuthorization(
  read: ProfileRead,
  allowedRoles: readonly UserRole[],
): AuthorizationResult {
  if (read.kind === "no_session") return { allowed: false, reason: "unauthenticated" };
  if (read.kind === "unavailable") return { allowed: false, reason: "unavailable" };
  if (read.isSuspended) return { allowed: false, reason: "suspended" };
  if (!allowedRoles.includes(read.role)) return { allowed: false, reason: "forbidden" };

  return { allowed: true, userId: read.userId, role: read.role };
}
