import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { ExperienceEntryItem } from "@/features/candidate/experience/components/experience-entry";
import { ExperienceForm } from "@/features/candidate/experience/components/experience-form";
import type { ExperienceEntry } from "@/features/candidate/experience/types";
import type { EmploymentType } from "@/features/candidate/experience/validation";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Work experience — TalentOS",
  description: "The roles on your candidate profile, and what you did in each.",
};

// The page is the user's own rows, so there is nothing to prerender.
export const instant = false;

type Row = {
  id: string;
  company_name: string;
  job_title: string;
  employment_type: EmploymentType | null;
  location: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
};

export default async function ExperiencePage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile%2Fexperience");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  // Pages and layouts render in parallel, so this page can run before the
  // layout redirects a non-candidate away. Decide by role rather than throwing.
  if (!profile) throw new Error("Could not load your profile.");
  if (profile.role !== "candidate") redirect("/");

  const { data: candidate } = await supabase
    .from("candidate_profiles")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!candidate) throw new Error("Could not load your profile.");

  const { data } = await supabase
    .from("work_experience")
    .select(
      "id, company_name, job_title, employment_type, location, start_date, end_date, is_current, description",
    )
    .eq("candidate_profile_id", candidate.id)
    .order("is_current", { ascending: false })
    .order("start_date", { ascending: false });

  const entries: ExperienceEntry[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    companyName: row.company_name,
    jobTitle: row.job_title,
    employmentType: row.employment_type,
    location: row.location,
    startDate: row.start_date,
    endDate: row.end_date,
    isCurrent: row.is_current,
    description: row.description,
  }));

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-3">
        <Link
          href="/profile"
          className="flex w-fit items-center gap-1.5 text-sm text-ink-secondary underline-offset-4 hover:text-ink hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Profile
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            Work experience
          </h1>
          <p className="text-base text-ink-secondary">
            Your roles, most recent first. Employers read this on your profile.
          </p>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="mb-6 text-base text-ink-secondary">
          No roles yet. The most recent one is the first thing an employer reads.
        </p>
      ) : (
        <div className="mb-8 flex flex-col gap-4">
          {entries.map((entry) => (
            <ExperienceEntryItem key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      <details className="rounded-lg border border-line bg-surface">
        <summary className="px-4 py-3 text-base font-semibold text-brand">
          Add a role
        </summary>
        <div className="border-t border-line p-4 sm:p-6">
          <ExperienceForm instance="new" />
        </div>
      </details>
    </div>
  );
}
