import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { connection } from "next/server";
import { ProfileForm } from "@/features/candidate/profile/components/profile-form";
import type {
  ProfileValues,
  WorkArrangement,
} from "@/features/candidate/profile/validation";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Profile — TalentOS",
  description:
    "Your candidate profile: personal details, headline, summary and preferences.",
};

// A blocking route: the page is the user's own row, so there is nothing to
// prerender. Documented opt-out, paired with `connection()` below.
export const instant = false;

export default async function ProfilePage() {
  // Session-dependent page: declare the read so Next does not try to prerender
  // a signed-out shell for it.
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile");

  const [{ data: profile }, { data: candidate }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, phone, role")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("candidate_profiles")
      .select(
        "headline, summary, location, country, years_experience, preferred_work_arrangement, expected_salary_min, expected_salary_max, salary_currency",
      )
      .eq("profile_id", user.id)
      .maybeSingle(),
  ]);

  // Pages and layouts render in parallel, so this page can run before the
  // layout redirects a non-candidate away. Decide by role rather than throwing.
  if (!profile) throw new Error("Could not load your profile.");
  if (profile.role !== "candidate") redirect("/");

  // A candidate always has this row: the signup trigger creates it. A missing
  // row means something is broken, not something the user can fix with a form.
  if (!candidate) throw new Error("Could not load your profile.");

  const defaults: ProfileValues = {
    fullName: profile.full_name ?? "",
    phone: profile.phone ?? null,
    headline: candidate.headline ?? null,
    summary: candidate.summary ?? null,
    location: candidate.location ?? null,
    country: candidate.country ?? null,
    // numeric columns can arrive as a string from PostgREST; normalise here so
    // the form and the validator only ever see a number or null.
    yearsExperience:
      candidate.years_experience === null ? null : Number(candidate.years_experience),
    workArrangement:
      (candidate.preferred_work_arrangement as WorkArrangement | null) ?? null,
    salaryMin: candidate.expected_salary_min ?? null,
    salaryMax: candidate.expected_salary_max ?? null,
    currency: (candidate.salary_currency ?? "USD").trim(),
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Profile</h1>
        <p className="text-base text-ink-secondary">
          What an employer sees, and what we use to match you to roles.
        </p>
      </header>

      <nav
        aria-label="Profile sections"
        className="mb-8 overflow-hidden rounded-lg border border-line bg-surface shadow-raised"
      >
        <Link
          href="/profile/experience"
          className="flex items-center justify-between gap-4 px-4 py-3 text-base text-ink transition-colors duration-150 ease-standard hover:bg-sunken"
        >
          <span>Work experience</span>
          <ArrowRight aria-hidden className="size-4 text-ink-muted" />
        </Link>
      </nav>

      <ProfileForm defaults={defaults} email={profile.email ?? user.email ?? ""} />
    </div>
  );
}
