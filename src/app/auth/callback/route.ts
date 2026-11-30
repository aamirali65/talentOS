import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/features/auth/validation";
import { createServerSupabase } from "@/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

const OAUTH_ROLES = ["candidate", "employer"] as const;

/**
 * Supabase creates every OAuth user with the `candidate` default, so an employer
 * who signed up with Google would land in the wrong workspace. The signup screen
 * puts the chosen role on this URL; apply it, but only to a profile created
 * moments ago, so a returning visitor cannot silently have their role rewritten.
 */
async function applyOAuthRole(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  requested: string | null,
): Promise<void> {
  const role = OAUTH_ROLES.find((candidate) => candidate === requested);
  if (!role) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role === role) return;
  if (Date.now() - new Date(profile.created_at).getTime() > 120_000) return;

  await supabase.from("profiles").update({ role }).eq("id", user.id);
}

/**
 * Landing point for every emailed link (confirmation, recovery, email change).
 *
 * Supabase sends one of two shapes depending on the project's flow:
 *   ?token_hash=...&type=signup     — verified here with verifyOtp
 *   ?code=...                       — exchanged for a session
 * Either way the result is a cookie session, so the browser can continue.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const role = searchParams.get("role");
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createServerSupabase();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await applyOAuthRole(supabase, role);
      return NextResponse.redirect(new URL(next, request.url));
    }
  } else if (tokenHash && rawType) {
    const type = OTP_TYPES.find((candidate) => candidate === rawType);
    if (type) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (!error) return NextResponse.redirect(new URL(next, request.url));
    }
  }

  // An expired or already-used link is a normal outcome, not a crash.
  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
