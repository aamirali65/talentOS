import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ProfileForm } from "@/features/candidate/profile/components/profile-form";
import { CompletionSectionList } from "@/features/candidate/profile/components/completion-list";
import { VisibilityCard } from "@/features/candidate/profile/components/visibility-card";
import type {
  ProfileValues,
  WorkArrangement,
} from "@/features/candidate/profile/validation";
import { computeCompletion } from "@/features/candidate/profile/completion";
import { readCompletionInput } from "@/features/candidate/profile/completion-query";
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
        "id, headline, summary, location, country, years_experience, preferred_work_arrangement, expected_salary_min, expected_salary_max, salary_currency, is_discoverable",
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

  const completion = computeCompletion(
    await readCompletionInput(supabase, { userId: user.id, candidateId: candidate.id }),
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Profile</h1>
        <p className="text-base text-ink-secondary">
          What an employer sees, and what we use to match you to roles.
        </p>
      </header>

      <section
        aria-labelledby="completion-heading"
        className="mb-6 rounded-lg border border-line bg-surface p-5 shadow-raised"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="completion-heading" className="text-sm font-semibold text-ink">
              Profile completion
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {completion.complete
                ? "Every required section is filled in."
                : completion.nextStep
                  ? `Next: ${completion.nextStep.hint.toLowerCase()}.`
                  : ""}
            </p>
          </div>
          <p className="text-2xl font-semibold tabular-nums text-ink">
            {completion.score}%
          </p>
        </div>

        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-sunken"
          role="progressbar"
          aria-label="Profile completion"
          aria-valuenow={completion.score}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-brand"
            style={{ width: `${completion.score}%` }}
          />
        </div>

        <p className="mt-6 text-sm font-medium text-ink">What is counted</p>
        <div className="mt-2">
          <CompletionSectionList sections={completion.sections} />
        </div>
      </section>

      <VisibilityCard discoverable={candidate.is_discoverable} />

      <ProfileForm defaults={defaults} email={profile.email ?? user.email ?? ""} />
    </div>
  );
}
