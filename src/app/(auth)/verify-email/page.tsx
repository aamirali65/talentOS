import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";

export const metadata: Metadata = {
  title: "Confirm your email — TalentOS",
  description: "Confirm your email address to finish creating your TalentOS account.",
};

// Reads the address from the query string so the copy can name it; request-time
// by nature, so it blocks rather than prerendering a placeholder.
export const instant = false;

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const params = await searchParams;
  const email = (params.email ?? "").trim();

  return (
    <AuthCard
      title="Confirm your email"
      description={
        email
          ? `We sent a confirmation link to ${email}. Open it to finish setting up your account.`
          : "We sent you a confirmation link. Open it to finish setting up your account."
      }
      footer={
        <>
          Wrong address?{" "}
          <Link
            href="/signup"
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Sign up again
          </Link>
        </>
      }
    >
      {email ? (
        <ResendVerificationForm email={email} />
      ) : (
        <p className="text-sm text-ink-secondary">
          The link expires in an hour. If it has expired, sign in and request a new one.
        </p>
      )}
    </AuthCard>
  );
}
