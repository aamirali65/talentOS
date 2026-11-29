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
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createServerSupabase();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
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
