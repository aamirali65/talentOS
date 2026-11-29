import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Set a new password — TalentOS",
  description: "Choose a new password for your TalentOS account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Set a new password"
      description="This link is single use and expires in an hour."
      footer={
        <>
          Need a new link?{" "}
          <Link
            href="/forgot-password"
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Request another
          </Link>
        </>
      }
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
