import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { FormMessage } from "@/features/auth/components/form-message";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNextPath } from "@/features/auth/validation";

export const metadata: Metadata = {
  title: "Sign in â€” TalentOS",
  description: "Sign in to your TalentOS account.",
};

// Blocking routes: the documented opt-out from static-shell validation for pages
// whose content is the request itself. Paired with connection() above.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; error?: string }>;
}) {
  // The notice above the form comes from the query string. Marking the route as
  // request-time keeps Next from prerendering a shell with the wrong state.
  await connection();
  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <AuthCard
      title="Sign in"
      description="Use the email address you signed up with."
      footer={
        <>
          New to TalentOS?{" "}
          <Link
            href="/signup"
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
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
    </AuthCard>
  );
}
