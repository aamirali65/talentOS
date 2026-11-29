import "server-only";

import type { UserRole } from "@/types";
import { createServerClient, createServerSupabase } from "@/lib/supabase/server";

export type AuthorizationResult =
  | { allowed: true; userId: string; role: UserRole }
  | { allowed: false; reason: "unauthenticated" | "forbidden" };

/**
 * Server-side role check for route handlers that receive an explicit bearer
 * token. The role is read from the profiles table, never from the client.
 */
export async function requireRole(
  accessToken: string | undefined,
  allowedRoles: readonly UserRole[],
): Promise<AuthorizationResult> {
  if (!accessToken) return { allowed: false, reason: "unauthenticated" };

  const supabase = createServerClient(accessToken);
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data.user) return { allowed: false, reason: "unauthenticated" };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile) return { allowed: false, reason: "unauthenticated" };

  const role = profile.role as UserRole;
  if (!allowedRoles.includes(role)) return { allowed: false, reason: "forbidden" };

  return { allowed: true, userId: data.user.id, role };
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

  if (error || !data.user) return { allowed: false, reason: "unauthenticated" };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile) return { allowed: false, reason: "unauthenticated" };

  const role = profile.role as UserRole;
  if (!allowedRoles.includes(role)) return { allowed: false, reason: "forbidden" };

  return { allowed: true, userId: data.user.id, role };
}
