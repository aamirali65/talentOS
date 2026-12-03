import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { signOutAction } from "@/features/auth/actions";
import { AccountForm } from "@/features/candidate/settings/components/account-form";
import { PasswordForm } from "@/features/candidate/settings/components/password-form";
import { Button } from "@/components/ui/button";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Settings — TalentOS",
  description: "Your account details, password and session.",
};

// The page is the caller's own account, so there is nothing to prerender.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";

export default async function SettingsPage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fsettings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  // Pages and layouts render in parallel, so this page can run before the
  // layout redirects a non-candidate away. Decide by role rather than throwing.
  if (!profile) throw new Error("Could not load your account.");
  if (profile.role !== "candidate") redirect("/");

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Settings</h1>
        <p className="text-base text-ink-secondary">
          Your account details, password and session.
        </p>
      </header>

      <div className="flex flex-col gap-6">
        <section aria-labelledby="account-heading" className={CARD}>
          <h2 id="account-heading" className="text-lg font-semibold text-ink">
            Account details
          </h2>
          <p className="mt-1 mb-4 text-sm text-ink-secondary">
            The name on your account and the email you sign in with.
          </p>
          <AccountForm
            fullName={profile.full_name ?? ""}
            email={profile.email ?? user.email ?? ""}
          />
        </section>

        <section aria-labelledby="password-heading" className={CARD}>
          <h2 id="password-heading" className="text-lg font-semibold text-ink">
            Password
          </h2>
          <p className="mt-1 mb-4 text-sm text-ink-secondary">
            Choose a new password. You will stay signed in on this device.
          </p>
          <PasswordForm />
        </section>

        <section aria-labelledby="session-heading" className={CARD}>
          <h2 id="session-heading" className="text-lg font-semibold text-ink">
            Session
          </h2>
          <p className="mt-1 mb-4 text-sm text-ink-secondary">
            Signing out ends the session in this browser only.
          </p>
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
