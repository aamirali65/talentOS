import "server-only";

import type { UserRole } from "@/types";
import { createServerClient } from "@/lib/supabase/server";

export type AuthorizationResult =
  | { allowed: true; userId: string; role: UserRole }
  | { allowed: false; reason: "unauthenticated" | "forbidden" };

/**
 * Server-side role check. Role is read from the profiles table, never from the
 * client or a cookie claim. Hiding a button is not authorization (API_CONTRACT §5).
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
