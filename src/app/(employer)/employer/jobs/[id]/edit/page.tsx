import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { updateJobAction } from "@/features/employer/jobs/actions";
import { JobForm } from "@/features/employer/jobs/components/job-form";
import { JobStatusControl } from "@/features/employer/jobs/components/job-status-control";
import { normaliseAmount } from "@/features/employer/jobs/list";
import type { JobStatus } from "@/features/employer/jobs/status";
import type { JobValues } from "@/features/employer/jobs/validation";
import type { EmploymentType, WorkArrangement } from "@/lib/jobs/discovery";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Edit job — TalentOS",
  description: "Edit a draft or published job for your company.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: employer, error: companyError } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", session.userId)
    .maybeSingle();
  if (companyError) throw new Error("Could not load your company.");

  const companyId = employer?.company_id ?? null;
  const { data: job, error } = companyId
    ? await supabase
        .from("jobs")
        .select(
          "id, title, description, location, work_arrangement, employment_type, experience_level, min_experience_years, salary_min, salary_max, salary_currency, status",
        )
        .eq("id", id)
        .eq("company_id", companyId)
        .maybeSingle()
    : { data: null, error: null };

  if (error) throw new Error("Could not load the job.");
  if (!job) notFound();

  const defaults: JobValues = {
    title: job.title,
    description: job.description,
    location: job.location ?? null,
    workArrangement: job.work_arrangement as WorkArrangement,
    employmentType: job.employment_type as EmploymentType,
    experienceLevel: job.experience_level ?? null,
    minExperienceYears:
      job.min_experience_years === null ? null : Number(job.min_experience_years),
    salaryMin: normaliseAmount(job.salary_min ?? null),
    salaryMax: normaliseAmount(job.salary_max ?? null),
    currency: (job.salary_currency ?? "USD").trim(),
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Edit job</h1>
        <p className="text-base text-ink-secondary">
          Changes to a published job are visible to candidates who see it.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            href={`/employer/jobs/${id}/skills`}
            className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Required and preferred skills
          </Link>
          <Link
            href={`/employer/jobs/${id}/applications`}
            className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Applications
          </Link>
          <Link
            href={`/employer/jobs/${id}/matches`}
            className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Talent matches
          </Link>
        </div>
      </header>

      <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
        <JobForm
          action={updateJobAction}
          defaults={defaults}
          jobId={id}
          submitLabel="Save job"
        />
      </div>

      <section className="mt-8 flex flex-col gap-4" aria-labelledby="status-title">
        <div className="flex flex-col gap-1">
          <h2 id="status-title" className="text-lg font-semibold text-ink">
            Status
          </h2>
          <p className="text-sm text-ink-secondary">
            Moving a job here takes effect immediately. Publishing makes it public.
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
          <JobStatusControl jobId={id} status={job.status as JobStatus} />
        </div>
      </section>
    </div>
  );
}
