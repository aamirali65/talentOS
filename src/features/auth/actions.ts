"use server";

import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { UserRole } from "@/types";
import { onboardingDestination, type OnboardingFacts } from "./onboarding-state";
import type { FormState } from "./form-state";
import {
  normaliseEmail,
  parseSignupRole,
  safeNextPath,
  validateEmail,
  validateFullName,
  validatePassword,
  type FieldErrors,
} from "./validation";

/**
 * Supabase messages are accurate but written for developers. These map the ones
 * a user can actually cause to copy that says what to do next. Anything
 * unrecognised becomes a generic sentence: a raw provider string is not UI.
 */
function authErrorCode(error: { code?: string }): string | undefined {
  return error.code;
}

function messageFor(errorCode: string | undefined, errorMessage: string): string {
  const code = (errorCode ?? "").toLowerCase();
  const message = errorMessage.toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Confirm your email address first. Check your inbox for the link.";
  }
  if (message.includes("already registered") || code === "user_already_exists") {
    return "An account with that email already exists. Sign in instead.";
  }
  if (code === "over_email_send_rate_limit" || message.includes("rate limit")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (code === "weak_password" || message.includes("password should be")) {
    return "That password is not strong enough. Use at least 8 characters.";
  }
  if (code === "same_password") {
    return "That is already your password. Choose a different one.";
  }
  return "That did not work. Try again, and check your connection.";
}

function invalid(fieldErrors: FieldErrors): FormState {
  return { status: "error", message: "Check the highlighted fields.", fieldErrors };
}

/**
 * Sign up. The role is passed as user metadata and the database's
 * `handle_new_user` trigger reads it: only `candidate` and `employer` are
 * accepted, anything else becomes `candidate`. A signup can never create an
 * admin (docs/DATABASE_DESIGN.md section 8.1).
 */
export async function signUpAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const role = parseSignupRole(formData.get("role"));

  const fieldErrors: FieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  const nameError = validateFullName(fullName);
  if (nameError) fieldErrors.full_name = nameError;
  if (!role) fieldErrors.role = "Choose whether you are hiring or looking for work.";

  if (Object.keys(fieldErrors).length > 0) return invalid(fieldErrors);

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role, full_name: fullName },
      emailRedirectTo: `${env.appUrl}/auth/callback?next=${encodeURIComponent("/onboarding")}`,
    },
  });

  if (error) {
    return { status: "error", message: messageFor(authErrorCode(error), error.message) };
  }

  // With email confirmation on, no session exists yet and the user must confirm.
  if (!data.session) {
    redirect(`/verify-email?email=${encodeURIComponent(email)}`);
  }

  redirect("/onboarding");
}

/**
 * Where a signed-in account belongs: `/onboarding` while its essentials are
 * missing, the role's own page once they are saved.
 *
 * The decision itself lives in the pure `onboarding-destination` module so it
 * can be unit tested without a database; this helper only reads the rows.
 *
 * The role and the onboarding state are read from the database on the server, so
 * a candidate cannot choose to land in the employer area by editing a form.
 */
async function landingPathFor(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  userId: string,
): Promise<string> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) return "/";

  const facts: OnboardingFacts = {
    role: profile.role as UserRole,
    headline: null,
    location: null,
    jobTitle: null,
  };

  if (facts.role === "candidate") {
    const { data: candidate } = await supabase
      .from("candidate_profiles")
      .select("headline, location")
      .eq("profile_id", userId)
      .maybeSingle();
    facts.headline = candidate?.headline ?? null;
    facts.location = candidate?.location ?? null;
  }

  if (facts.role === "employer") {
    const { data: employer } = await supabase
      .from("employer_profiles")
      .select("job_title")
      .eq("profile_id", userId)
      .maybeSingle();
    facts.jobTitle = employer?.job_title ?? null;
  }

  return onboardingDestination(facts);
}

export async function signInAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? "/"));

  const fieldErrors: FieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  if (!password) fieldErrors.password = "Enter your password.";
  if (Object.keys(fieldErrors).length > 0) return invalid(fieldErrors);

  const supabase = await createServerSupabase();
  const { data: signIn, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { status: "error", message: messageFor(authErrorCode(error), error.message) };
  }

  // An explicit return path wins, so a deep link survives the sign-in. With no
  // path, send the account where its role belongs instead of the marketing page.
  if (next !== "/") redirect(next);
  redirect(signIn.user ? await landingPathFor(supabase, signIn.user.id) : "/");
}

/**
 * Google sign-up. Supabase builds the provider URL locally, so a provider that
 * has not been switched on in the project only fails once the browser reaches
 * Supabase, where the visitor would see a raw JSON error. Probe that same URL
 * first: a 4xx means the provider is unavailable, and the signup screen can say
 * so instead of dead-ending. When the provider is enabled the probe passes and
 * the browser continues to Google.
 *
 * The chosen role is carried on the callback URL; the callback applies it to
 * the new profile, because Supabase creates OAuth users as `candidate`.
 */
export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const role = parseSignupRole(formData.get("role")) ?? "candidate";
  const unavailable = `/signup?notice=google&role=${role}`;

  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${env.appUrl}/auth/callback?next=${encodeURIComponent("/onboarding")}&role=${role}`,
      skipBrowserRedirect: true,
    },
  });

  if (!data.url) redirect(unavailable);

  let reachable = true;
  try {
    const probe = await fetch(data.url, { redirect: "follow", cache: "no-store" });
    reachable = probe.ok;
  } catch {
    reachable = false;
  }

  if (!reachable) redirect(unavailable);
  redirect(data.url);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabase();
  // `scope: "local"` ends this browser's session only. The library default is
  // `global`, which revokes every session the user has: signing out on a phone
  // would sign them out on their laptop, and a second tab that signs out would
  // log out the first.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

/**
 * Always answers the same way, whether or not the address exists. Telling an
 * anonymous caller which emails are registered is an account-enumeration leak.
 */
export async function requestPasswordResetAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const emailError = validateEmail(email);
  if (emailError) return invalid({ email: emailError });

  const supabase = await createServerSupabase();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${env.appUrl}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });

  return {
    status: "notice",
    message:
      "If that address has an account, a reset link is on its way. The link expires in an hour.",
  };
}

/**
 * Re-send the confirmation email. Same reasoning as the reset request: the
 * answer does not reveal whether the address is registered.
 */
export async function resendVerificationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const emailError = validateEmail(email);
  if (emailError) return invalid({ email: emailError });

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${env.appUrl}/auth/callback?next=${encodeURIComponent("/onboarding")}`,
    },
  });

  if (error)
    return { status: "error", message: messageFor(authErrorCode(error), error.message) };

  return {
    status: "notice",
    message: "Sent. Check your inbox, including the spam folder.",
  };
}

/**
 * Reached only through the emailed link, which the callback route exchanges for
 * a short-lived session. Without that session there is nothing to update.
 */
export async function updatePasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  const passwordError = validatePassword(password);
  if (passwordError) return invalid({ password: passwordError });
  if (password !== confirm)
    return invalid({ confirm_password: "The two passwords do not match." });

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message: "That reset link is no longer valid. Request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error)
    return { status: "error", message: messageFor(authErrorCode(error), error.message) };

  redirect("/login?reset=1");
}
