import "server-only";

import type { UserRole } from "@/types";
import { createServerSupabase } from "@/lib/supabase/server";

export type SessionProfile = {
  userId: string;
  role: UserRole;
  email: string;
  fullName: string | null;
  companyName: string | null;
  /** Candidates only: the stored completion figure, 0-100. */
  profileCompletion: number | null;
};

/**
 * The signed-in account as the interface needs it: role, display name and, for
 * an employer, the company name. One read path for the public navigation and
 * the hero, so they cannot disagree about who is signed in.
 *
 * Returns null for a guest. A failed profile read is also null here: the public
 * pages must render for everyone, and the guarded areas do the strict check.
 */
export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  const role = profile.role as UserRole;
  let companyName: string | null = null;
  let profileCompletion: number | null = null;

  if (role === "candidate") {
    const { data: candidate } = await supabase
      .from("candidate_profiles")
      .select("profile_completion")
      .eq("profile_id", user.id)
      .maybeSingle();

    profileCompletion =
      candidate?.profile_completion === null ||
      candidate?.profile_completion === undefined
        ? null
        : Number(candidate.profile_completion);
  }

  if (role === "employer") {
    const { data: employer } = await supabase
      .from("employer_profiles")
      .select("companies(name)")
      .eq("profile_id", user.id)
      .maybeSingle();

    const company = employer?.companies as { name?: string } | null;
    companyName = company?.name ?? null;
  }

  return {
    userId: user.id,
    role,
    email: profile.email ?? user.email ?? "",
    fullName: profile.full_name ?? null,
    companyName,
    profileCompletion,
  };
}
