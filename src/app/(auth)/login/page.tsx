import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNextPath } from "@/features/auth/validation";

export const metadata: Metadata = {
  title: "Sign in — TalentOS",
  description: "Sign in to your TalentOS account.",
};

// Blocking routes: the documented opt-out from static-shell validation for pages
// whose content is the request itself. Paired with connection() above.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    reset?: string;
    error?: string;
    notice?: string;
  }>;
}) {
  // The notices come from the query string. Marking the route as request-time
  // keeps Next from prerendering a shell with the wrong state.
  await connection();
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const googleUnavailable = params.notice === "google";

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/"
        className="flex w-fit items-center gap-1.5 text-sm text-ink-secondary underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to home
      </Link>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <header className="flex flex-col items-center gap-3 text-center">
            <span className="text-lg font-semibold text-ink">TalentOS</span>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold text-ink">Sign in to TalentOS</h1>
              <p className="text-sm text-ink-secondary">
                Use Google or the email address you signed up with.
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-4">
            {googleUnavailable ? (
              <FormMessage tone="notice">
                Google sign-in is not switched on yet. Use your email and password below.
              </FormMessage>
            ) : null}

            <GoogleSignInButton next={next} />

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-line" />
              <span className="text-xs font-medium text-ink-muted">or</span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <div className="flex flex-col gap-4">
              {params.reset === "1" ? (
                <FormMessage tone="notice">
                  Your password was changed. Sign in with the new one.
                </FormMessage>
              ) : null}
              {params.error === "link" ? (
                <FormMessage tone="error">
                  That link is invalid or has expired. Request a new one.
                </FormMessage>
              ) : null}
              <LoginForm next={next} />
            </div>
          </div>
        </div>

        <div className="border-t border-line bg-sunken px-6 py-4 text-center text-sm text-ink-secondary">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="rounded-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
