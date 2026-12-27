import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { PublicHeader } from "@/components/shared/public-header";
import { ApplyForm } from "@/features/candidate/applications/components/apply-form";
import {
  listMyResumes,
  readMyApplication,
} from "@/features/candidate/applications/queries";
import { SaveJobButton } from "@/features/candidate/saved-jobs/components/save-job-button";
import { isJobSaved } from "@/features/candidate/saved-jobs/queries";
import { ReportJobForm } from "@/features/reports/components/report-job-form";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { ARRANGEMENT_LABEL, EMPLOYMENT_LABEL, formatSalary } from "@/lib/jobs/discovery";
import { createServerSupabase } from "@/lib/supabase/server";
import type { EmploymentType, WorkArrangement } from "@/lib/jobs/discovery";

export const metadata: Metadata = {
  title: "Job — TalentOS",
  description: "A role on TalentOS, with the company and the salary stated.",
};

// Request-time: the job and the caller's own application are read per request.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const APPLICATION_STATUS: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

type JobDetail = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  work_arrangement: WorkArrangement;
  employment_type: EmploymentType;
  experience_level: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  published_at: string | null;
  company_id: string;
};

type CompanyDetail = {
  id: string;
  name: string;
  location: string | null;
  website: string | null;
  verification_status: string;
};

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createServerSupabase();
  const { data: jobData } = await supabase
    .from("jobs")
    .select(
      "id, title, description, location, work_arrangement, employment_type, experience_level, salary_min, salary_max, salary_currency, published_at, company_id",
    )
    .eq("id", id)
    .eq("status", "published")
    .in("moderation_status", ["approved", "pending"])
    .maybeSingle();

  if (!jobData) notFound();
  const job = jobData as JobDetail;

  const { data: companyData } = await supabase
    .from("companies")
    .select("id, name, location, website, verification_status")
    .eq("id", job.company_id)
    .maybeSingle();
  const company = (companyData as CompanyDetail | null) ?? null;

  const session = await getSessionProfile();
  const isCandidate = session?.role === "candidate";
  const applied = isCandidate ? await readMyApplication(job.id) : null;
  const resumes = isCandidate && !applied ? await listMyResumes() : [];
  const saved = isCandidate ? await isJobSaved(job.id) : false;

  const salary = formatSalary(job.salary_min, job.salary_max, job.salary_currency);

  return (
    <>
      <PublicHeader />

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-14"
      >
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1 rounded text-sm font-medium text-ink-secondary transition-colors duration-150 ease-standard hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ArrowLeft aria-hidden className="size-4" />
          All jobs
        </Link>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <article className="min-w-0">
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-semibold tracking-tight text-ink">
                {job.title}
              </h1>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-ink-secondary">
                <span className="font-medium">
                  {company?.name ?? "Company not stated"}
                </span>
                {company?.verification_status === "verified" ? (
                  <span className="rounded-full bg-positive/10 px-2 py-0.5 text-xs font-semibold text-positive">
                    Verified
                  </span>
                ) : null}
                <span aria-hidden>·</span>
                <span>{job.location ?? "Location not stated"}</span>
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                  {ARRANGEMENT_LABEL[job.work_arrangement]}
                </span>
                <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                  {EMPLOYMENT_LABEL[job.employment_type]}
                </span>
                {job.experience_level ? (
                  <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                    {job.experience_level}
                  </span>
                ) : null}
                {salary ? (
                  <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
                    {salary}
                  </span>
                ) : null}
              </div>
            </header>

            <section className="mt-8" aria-labelledby="about-title">
              <h2 id="about-title" className="text-lg font-semibold text-ink">
                About the role
              </h2>
              <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-ink-secondary">
                {job.description}
              </p>
            </section>

            {company && (company.location || company.website) ? (
              <section className="mt-8" aria-labelledby="company-title">
                <h2 id="company-title" className="text-lg font-semibold text-ink">
                  About {company.name}
                </h2>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-secondary">
                  {company.location ? <span>{company.location}</span> : null}
                  {company.website ? (
                    <a
                      href={company.website}
                      rel="nofollow noopener noreferrer"
                      target="_blank"
                      className="rounded font-medium text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {company.website}
                    </a>
                  ) : null}
                </p>
              </section>
            ) : null}

            {job.published_at ? (
              <p className="mt-8 text-sm text-ink-muted">
                Posted {DATE.format(new Date(job.published_at))}
              </p>
            ) : null}
          </article>

          <aside>
            {isCandidate ? (
              <div className="mb-3">
                <SaveJobButton jobId={job.id} saved={saved} />
              </div>
            ) : null}

            <div className={`${CARD} p-5`}>
              <h2 className="text-base font-semibold text-ink">Apply for this role</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Your profile is shared with {company?.name ?? "the company"} only when you
                send this application.
              </p>

              <div className="mt-4">
                {!session ? (
                  <div className="flex flex-col gap-2">
                    <Link
                      href={`/login?next=${encodeURIComponent(`/jobs/${job.id}`)}`}
                      className="inline-flex h-10 w-full items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Sign in to apply
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex h-10 w-full items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Create an account
                    </Link>
                  </div>
                ) : applied ? (
                  <div className="rounded-md border border-line bg-sunken px-3 py-2.5">
                    <p className="text-sm font-medium text-ink">
                      Applied {DATE.format(new Date(applied.submitted_at))}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-secondary">
                      Status: {APPLICATION_STATUS[applied.status] ?? applied.status}
                    </p>
                  </div>
                ) : isCandidate ? (
                  <ApplyForm
                    jobId={job.id}
                    companyName={company?.name ?? "this company"}
                    resumes={resumes}
                  />
                ) : (
                  <p className="text-sm text-ink-secondary">
                    You are signed in as an {session.role}. Applications are sent from a
                    candidate account.
                  </p>
                )}
              </div>
            </div>

            {session ? <ReportJobForm jobId={job.id} /> : null}
          </aside>
        </div>
      </main>
    </>
  );
}
