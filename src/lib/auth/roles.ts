import "server-only";

import type { UserRole } from "@/types";
import { createServerClient, createServerSupabase } from "@/lib/supabase/server";
import {
  decideAuthorization,
  type AuthorizationResult,
  type ProfileRead,
} from "@/lib/auth/authorization";

export type { AuthorizationReason, AuthorizationResult } from "@/lib/auth/authorization";

/**
 * Distinguishes "there is no session" from "we could not check".
 *
 * Supabase reports a missing or invalid session as `AuthSessionMissingError`
 * (status 400) or 401/403. Anything else — a timeout, a 5xx, a network reset —
 * means we simply do not know, and must not tell the user they are signed out.
 */
function sessionFailure(error: { name?: string; status?: number } | null): ProfileRead {
  const name = error?.name ?? "";
  const status = error?.status ?? 0;
  const invalid =
    name === "AuthSessionMissingError" ||
    status === 400 ||
    status === 401 ||
    status === 403;

  return invalid ? { kind: "no_session" } : { kind: "unavailable" };
}

async function readProfile(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  userId: string,
): Promise<ProfileRead> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, role, is_suspended")
    .eq("id", userId)
    .maybeSingle();

  // The signup trigger always creates this row, so a missing one or a failed
  // read is our fault, not a sign-out.
  if (error || !profile) return { kind: "unavailable" };

  return {
    kind: "ok",
    userId: profile.id,
    role: profile.role as UserRole,
    isSuspended: profile.is_suspended,
  };
}

/**
 * Server-side role check for route handlers that receive an explicit bearer
 * token. The role is read from the profiles table, never from the client.
 */
export async function requireRole(
  accessToken: string | undefined,
  allowedRoles: readonly UserRole[],
): Promise<AuthorizationResult> {
  if (!accessToken) return decideAuthorization({ kind: "no_session" }, allowedRoles);

  const supabase = createServerClient(accessToken);
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data.user)
    return decideAuthorization(sessionFailure(error), allowedRoles);

  return decideAuthorization(await readProfile(supabase, data.user.id), allowedRoles);
}

/**
 * The same check, bound to the current request's session cookie. Use this from
 * Server Components, Server Actions and layouts. Hiding a button is not
 * authorization (API_CONTRACT.md §5) — this reads the role from the database.
 */
export async function requireRoleForCurrentUser(
  allowedRoles: readonly UserRole[],
): Promise<AuthorizationResult> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user)
    return decideAuthorization(sessionFailure(error), allowedRoles);

  return decideAuthorization(await readProfile(supabase, data.user.id), allowedRoles);
}
