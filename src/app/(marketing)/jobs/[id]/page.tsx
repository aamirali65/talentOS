import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  MapPin,
} from "lucide-react";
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
  description: string | null;
  size: string | null;
  location: string | null;
  website: string | null;
  verification_status: string;
};

type SkillEmbed = { name: string } | { name: string }[] | null;
type SkillRow = { is_required: boolean; skills: SkillEmbed };

function companyInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "T"
  );
}

function skillName(embed: SkillEmbed): string | null {
  if (Array.isArray(embed)) return embed[0]?.name ?? null;
  return embed?.name ?? null;
}

function DescriptionBlocks({ text }: { text: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return <p className="mt-4 text-base text-ink-secondary">No description provided.</p>;
  }

  return (
    <div className="mt-4 flex flex-col gap-5 text-base leading-relaxed text-ink-secondary">
      {blocks.map((block, index) => {
        const lines = block
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);

        if (lines.length > 0 && lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index} className="flex flex-col gap-2">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex} className="flex gap-2.5">
                  <span
                    aria-hidden
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-line-strong"
                  />
                  <span>{line.slice(2)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (lines.length === 1 && /^[^.!?]+:$/.test(lines[0])) {
          return (
            <h3 key={index} className="text-base font-semibold text-ink">
              {lines[0]}
            </h3>
          );
        }

        return (
          <p key={index} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}

function SectionHeading({
  folio,
  id,
  title,
}: {
  folio: string;
  id: string;
  title: string;
}) {
  return (
    <>
      <p className="font-mono text-xs text-ink-muted">{folio}</p>
      <h2 id={id} className="mt-1 text-xl font-semibold tracking-tight text-ink">
        {title}
      </h2>
    </>
  );
}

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

  const [{ data: companyData }, { data: skillData }] = await Promise.all([
    supabase
      .from("companies")
      .select("id, name, description, size, location, website, verification_status")
      .eq("id", job.company_id)
      .maybeSingle(),
    supabase.from("job_skills").select("is_required, skills(name)").eq("job_id", job.id),
  ]);
  const company = (companyData as CompanyDetail | null) ?? null;

  const skills = ((skillData ?? []) as SkillRow[])
    .map((row) => ({ name: skillName(row.skills), required: row.is_required }))
    .filter((row): row is { name: string; required: boolean } => Boolean(row.name))
    .sort(
      (a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name),
    );
  const requiredSkills = skills.filter((skill) => skill.required);
  const preferredSkills = skills.filter((skill) => !skill.required);

  const session = await getSessionProfile();
  const isCandidate = session?.role === "candidate";
  const applied = isCandidate ? await readMyApplication(job.id) : null;
  const resumes = isCandidate && !applied ? await listMyResumes() : [];
  const saved = isCandidate ? await isJobSaved(job.id) : false;

  const salary = formatSalary(job.salary_min, job.salary_max, job.salary_currency);
  const companyName = company?.name ?? "Company not stated";
  const facts = [
    { label: "Salary", value: salary ?? "Not stated" },
    { label: "Work arrangement", value: ARRANGEMENT_LABEL[job.work_arrangement] },
    { label: "Employment type", value: EMPLOYMENT_LABEL[job.employment_type] },
    { label: "Experience level", value: job.experience_level ?? "Not specified" },
  ];

  return (
    <>
      <PublicHeader />

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl px-6 py-8 sm:px-8 sm:py-12"
      >
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-ink-secondary transition-colors duration-150 ease-standard hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ArrowLeft aria-hidden className="size-4" />
          All jobs
        </Link>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <div className="flex min-w-0 flex-col gap-8">
            <header className={`${CARD} overflow-hidden`}>
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div
                      aria-hidden
                      className="grid size-14 shrink-0 place-items-center rounded-lg border border-line bg-sunken font-mono text-sm font-semibold text-ink"
                    >
                      {companyInitials(companyName)}
                    </div>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink-secondary">
                        <span>{companyName}</span>
                        {company?.verification_status === "verified" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-positive/10 px-2 py-0.5 text-xs font-semibold text-positive">
                            <CheckCircle2 aria-hidden className="size-3" />
                            Verified
                          </span>
                        ) : null}
                      </p>
                      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        {job.title}
                      </h1>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-secondary">
                        <MapPin aria-hidden className="size-4 shrink-0 text-ink-muted" />
                        <span>{job.location ?? "Location not stated"}</span>
                      </p>
                    </div>
                  </div>

                  {job.published_at ? (
                    <p className="shrink-0 font-mono text-xs text-ink-muted">
                      Posted {DATE.format(new Date(job.published_at))}
                    </p>
                  ) : null}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
                {facts.map((fact) => (
                  <div key={fact.label} className="bg-surface px-5 py-4">
                    <dt className="text-xs font-medium text-ink-muted">{fact.label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-ink">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </header>

            <section
              className="border-l-2 border-line pl-4 sm:pl-5"
              aria-labelledby="about-title"
            >
              <SectionHeading folio="01" id="about-title" title="About the role" />
              <DescriptionBlocks text={job.description} />
            </section>

            {skills.length > 0 ? (
              <section
                className="border-l-2 border-line pl-4 sm:pl-5"
                aria-labelledby="skills-title"
              >
                <SectionHeading folio="02" id="skills-title" title="Skills" />
                <div className="mt-4 flex flex-col gap-4">
                  {requiredSkills.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-ink-secondary">Required</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {requiredSkills.map((skill) => (
                          <li
                            key={skill.name}
                            className="rounded-full border border-line bg-sunken px-3 py-1 text-sm font-medium text-ink"
                          >
                            {skill.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {preferredSkills.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-ink-secondary">Preferred</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {preferredSkills.map((skill) => (
                          <li
                            key={skill.name}
                            className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink-secondary"
                          >
                            {skill.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {company ? (
              <section
                className="border-l-2 border-line pl-4 sm:pl-5"
                aria-labelledby="company-title"
              >
                <SectionHeading
                  folio={skills.length > 0 ? "03" : "02"}
                  id="company-title"
                  title={`About ${company.name}`}
                />
                <div className="mt-4 rounded-lg border border-line bg-surface p-5 shadow-raised sm:p-6">
                  <div className="flex items-start gap-4">
                    <div
                      aria-hidden
                      className="grid size-12 shrink-0 place-items-center rounded-lg border border-line bg-sunken font-mono text-sm font-semibold text-ink"
                    >
                      {companyInitials(company.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-ink">
                          {company.name}
                        </h3>
                        {company.verification_status === "verified" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-positive/10 px-2 py-0.5 text-xs font-semibold text-positive">
                            <CheckCircle2 aria-hidden className="size-3" />
                            Verified
                          </span>
                        ) : null}
                      </div>
                      {company.description ? (
                        <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-secondary">
                          {company.description}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-ink-secondary">
                          This employer has not added a company description yet.
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
                        {company.location ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin aria-hidden className="size-4 text-ink-muted" />
                            {company.location}
                          </span>
                        ) : null}
                        {company.size ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 aria-hidden className="size-4 text-ink-muted" />
                            {company.size}
                          </span>
                        ) : null}
                        {company.website ? (
                          <a
                            href={company.website}
                            rel="nofollow noopener noreferrer"
                            target="_blank"
                            className="inline-flex items-center gap-1.5 rounded font-medium text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            <ExternalLink aria-hidden className="size-4 text-ink-muted" />
                            {company.website
                              .replace(/^https?:\/\//, "")
                              .replace(/\/$/, "")}
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
            {isCandidate ? <SaveJobButton jobId={job.id} saved={saved} /> : null}

            <div className={`${CARD} p-5 sm:p-6`}>
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-md bg-brand-soft text-brand">
                  <Briefcase aria-hidden className="size-4" />
                </span>
                <div>
                  <p className="font-mono text-xs text-ink-muted">Application</p>
                  <h2 className="text-lg font-semibold tracking-tight text-ink">
                    Apply for this role
                  </h2>
                </div>
              </div>
              <p className="mt-3 text-sm text-ink-secondary">
                Your profile is shared with {company?.name ?? "the company"} only when you
                send this application.
              </p>

              <div className="mt-5">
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
                    <p className="mt-1 text-xs text-ink-muted">
                      You will return to this job after signing in.
                    </p>
                  </div>
                ) : applied ? (
                  <div className="rounded-md border border-line bg-sunken p-4">
                    <p className="text-sm font-semibold text-ink">
                      Applied {DATE.format(new Date(applied.submitted_at))}
                    </p>
                    <p className="mt-1 text-sm text-ink-secondary">
                      Status: {APPLICATION_STATUS[applied.status] ?? applied.status}
                    </p>
                    <Link
                      href="/dashboard"
                      className="mt-3 inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      View in your dashboard
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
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
