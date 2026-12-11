import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createJobAction } from "@/features/employer/jobs/actions";
import { JobForm } from "@/features/employer/jobs/components/job-form";
import type { JobValues } from "@/features/employer/jobs/validation";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "New job — TalentOS",
  description: "Draft a job for your company.",
};

export const instant = false;

const EMPTY: JobValues = {
  title: "",
  description: "",
  location: null,
  workArrangement: "onsite",
  employmentType: "full_time",
  experienceLevel: null,
  minExperienceYears: null,
  salaryMin: null,
  salaryMax: null,
  currency: "USD",
};

export default async function NewJobPage() {
  await connection();

  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: employer, error } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", session.userId)
    .maybeSingle();

  if (error) throw new Error("Could not load your company.");

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">New job</h1>
        <p className="text-base text-ink-secondary">
          Draft a role for your company. It stays a draft until you publish it.
        </p>
      </header>

      {employer?.company_id ? (
        <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
          <JobForm action={createJobAction} defaults={EMPTY} submitLabel="Create job" />
        </div>
      ) : (
        <p className="text-sm text-ink-secondary">
          No company is linked to your account yet. A job needs a company first.
        </p>
      )}
    </div>
  );
}
