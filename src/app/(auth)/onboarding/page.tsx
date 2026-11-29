import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";
import { FormMessage } from "@/features/auth/components/form-message";
import {
  OnboardingForm,
  type OnboardingDefaults,
} from "@/features/auth/components/onboarding-form";
import { signOutAction } from "@/features/auth/actions";
import { createServerSupabase } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

export const metadata: Metadata = {
  title: "Finish setting up â€” TalentOS",
  description: "Complete your TalentOS profile.",
};

const ROLE_COPY: Record<UserRole, { title: string; description: string }> = {
  candidate: {
    title: "Finish your profile",
    description:
      "A headline and a location make your profile findable. Both can change later.",
  },
  employer: {
    title: "Finish setting up",
    description: "Tell us what you do so your workspace is labelled correctly.",
  },
  admin: {
    title: "Finish setting up",
    description: "Confirm your name. Your admin tools are not blocked by this step.",
  },
};

// Blocking routes: the documented opt-out from static-shell validation for pages
// whose content is the request itself. Paired with connection() above.
export const instant = false;

export default async function OnboardingPage() {
  // The whole page is built from the signed-in user's row. Declaring that
  // explicitly stops Next trying to prerender a shell for it.
  await connection();
  const supabase = await createServerSupabase();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    // Server-side only. If this fires, the session cookie was present but the
    // token could not be validated; log why instead of silently bouncing.
    console.error("[onboarding] session lookup failed", userError.name, userError.status);
  }

  if (!user) redirect("/login?next=%2Fonboarding");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    // The signup trigger always creates this row; if it is missing, say so
    // instead of rendering a form that cannot save.
    return (
      <AuthCard
        title="Profile missing"
        description="Your account exists but its profile row does not. This is a bug, not something you can fix here."
      >
        <form action={signOutAction}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </AuthCard>
    );
  }

  const role = profile.role as UserRole;
  const copy = ROLE_COPY[role];

  if (profile.is_suspended) {
    return (
      <AuthCard title="Account suspended" description="">
        <div className="flex flex-col gap-4">
          <FormMessage tone="error">
            This account is suspended, so it cannot be changed. Contact support if you
            think this is a mistake.
          </FormMessage>
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </div>
      </AuthCard>
    );
  }

  const defaults: OnboardingDefaults = {
    fullName: profile.full_name ?? "",
    headline: "",
    location: "",
    discoverable: true,
    jobTitle: "",
  };

  if (role === "candidate") {
    const { data: candidate } = await supabase
      .from("candidate_profiles")
      .select("headline, location, is_discoverable")
      .eq("profile_id", user.id)
      .maybeSingle();

    defaults.headline = candidate?.headline ?? "";
    defaults.location = candidate?.location ?? "";
    defaults.discoverable = candidate?.is_discoverable ?? true;
  }

  if (role === "employer") {
    const { data: employer } = await supabase
      .from("employer_profiles")
      .select("job_title")
      .eq("profile_id", user.id)
      .maybeSingle();

    defaults.jobTitle = employer?.job_title ?? "";
  }

  return (
    <AuthCard title={copy.title} description={copy.description}>
      <OnboardingForm role={role} defaults={defaults} />
    </AuthCard>
  );
}
