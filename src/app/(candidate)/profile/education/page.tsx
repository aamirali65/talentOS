import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { EducationEntryItem } from "@/features/candidate/education/components/education-entry";
import { EducationForm } from "@/features/candidate/education/components/education-form";
import type { EducationEntry } from "@/features/candidate/education/types";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Education — TalentOS",
  description: "The schools, degrees and results on your candidate profile.",
};

// The page is the user's own rows, so there is nothing to prerender.
export const instant = false;

type Row = {
  id: string;
  institution: string;
  degree: string | null;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  grade: string | null;
  description: string | null;
};

export default async function EducationPage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile%2Feducation");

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
    .from("education")
    .select(
      "id, institution, degree, field_of_study, start_date, end_date, grade, description",
    )
    .eq("candidate_profile_id", candidate.id)
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("end_date", { ascending: false, nullsFirst: false });

  const entries: EducationEntry[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    institution: row.institution,
    degree: row.degree,
    fieldOfStudy: row.field_of_study,
    startDate: row.start_date,
    endDate: row.end_date,
    grade: row.grade,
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
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Education</h1>
          <p className="text-base text-ink-secondary">
            Schools, degrees and results, most recent first.
          </p>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="mb-6 text-base text-ink-secondary">
          Nothing here yet. Add the qualification you would want an employer to see.
        </p>
      ) : (
        <div className="mb-8 flex flex-col gap-4">
          {entries.map((entry) => (
            <EducationEntryItem key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      <details className="rounded-lg border border-line bg-surface">
        <summary className="px-4 py-3 text-base font-semibold text-brand">
          Add education
        </summary>
        <div className="border-t border-line p-4 sm:p-6">
          <EducationForm instance="new" />
        </div>
      </details>
    </div>
  );
}
