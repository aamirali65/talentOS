import { createServerSupabase } from "@/lib/supabase/server";

/**
 * The caller's candidate profile, resolved from the session (server only).
 *
 * Every candidate write path starts here: the candidate profile id is read from
 * the session, never taken from a form, and the RLS policies check the same
 * rule independently. Returns null when there is no session or the user has no
 * candidate profile, which the action reports as an expired session.
 */
export async function getCandidateSession() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: candidate } = await supabase
    .from("candidate_profiles")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!candidate) return null;

  return { supabase, candidateId: candidate.id as string, userId: user.id };
}
