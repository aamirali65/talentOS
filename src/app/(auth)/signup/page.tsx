import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignUpForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = {
  title: "Create account — TalentOS",
  description: "Create a TalentOS account as a candidate or an employer.",
};

// The notice and preselected role arrive in the query string, so this screen is
// rendered per request rather than as a static shell.
export const instant = false;

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; role?: string }>;
}) {
  await connection();
  const params = await searchParams;

  const initialRole =
    params.role === "candidate" || params.role === "employer" ? params.role : null;
  const notice = params.notice === "google" ? "google" : undefined;

  return (
    <AuthCard
      title="Create account"
      description="One account. Your role decides what you see."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm notice={notice} initialRole={initialRole} />
    </AuthCard>
  );
}
