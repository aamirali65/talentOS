import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, FileText } from "lucide-react";
import { MissingCvCard } from "@/features/candidate/cv/components/missing-cv-card";
import { getLatestCvAnalysis } from "@/features/candidate/cv/queries";
import { getCandidateSession } from "@/features/candidate/session";
import { computeCompletion } from "@/features/candidate/profile/completion";
import { CompletionSectionList } from "@/features/candidate/profile/components/completion-list";
import { readCompletionInput } from "@/features/candidate/profile/completion-query";
import { listMyApplicationsWithJobs } from "@/features/candidate/applications/queries";
import {
  APPLICATION_STATUS_LABELS,
  computeApplicationStats,
  type ApplicationStatus,
} from "@/features/candidate/applications/stats";
import { formatDayMonthYear } from "@/lib/dates";
import { getCandidateRecommendations } from "@/features/candidate/recommendations/queries";
import { topReasons } from "@/features/candidate/recommendations/ranking";
import {
  ARRANGEMENT_LABEL,
  EMPLOYMENT_LABEL,
  formatSalary,
  type EmploymentType,
  type WorkArrangement,
} from "@/lib/jobs/discovery";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard — TalentOS",
  description: "Your profile, CV and next steps.",
};

// Request-time: the whole page is the caller's own rows.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";

/** The segment colour for one application status on the distribution bar. */
function statusBarColor(status: ApplicationStatus): string {
  switch (status) {
    case "interview":
      return "bg-brand";
    case "offer":
    case "hired":
      return "bg-positive";
    case "rejected":
      return "bg-negative";
    default:
      return "bg-line-strong";
  }
}

export default async function CandidateDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ applied?: string | string[] }>;
}) {
  await connection();

  const params = await searchParams;
  const appliedId = Array.isArray(params.applied) ? params.applied[0] : params.applied;

  const context = await getCandidateSession();
  if (!context) redirect("/login?next=%2Fdashboard");
  const { candidateId, userId } = context;

  const supabase = await createServerSupabase();
  const [{ data: profile }, input, applications] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    readCompletionInput(supabase, { userId, candidateId }),
    listMyApplicationsWithJobs(),
  ]);

  const completion = computeCompletion(input);
  const stats = computeApplicationStats(applications);
  const applied = appliedId
    ? applications.find((application) => application.jobId === appliedId)
    : undefined;
  const recentApplications = applications.slice(0, 5);
  const cv = await getLatestCvAnalysis();
  const recommendations = await getCandidateRecommendations(candidateId);
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] ?? "there";
  const remaining = completion.sections.filter(
    (section) => !section.optional && !section.done,
  );

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Welcome back, {firstName}
        </h1>
        <p className="text-base text-ink-secondary">
          Your profile and CV, and the next things worth doing.
        </p>
      </header>

      {applied ? (
        <section
          role="status"
          aria-labelledby="application-sent-title"
          className="mb-5 rounded-lg border border-line bg-brand-soft p-5 shadow-raised"
        >
          <h2 id="application-sent-title" className="text-base font-semibold text-ink">
            Application sent
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Your application for{" "}
            <span className="font-medium text-ink">{applied.jobTitle}</span>
            {applied.companyName ? ` at ${applied.companyName}` : ""} was sent. It is
            highlighted in your applications below.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link
              href={`/jobs/${applied.jobId}`}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-brand px-3 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              View job details
              <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link
              href="/applications"
              className="rounded text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Track all applications
            </Link>
          </div>
        </section>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <section
          className={`${CARD} ${cv ? "lg:col-span-2" : "lg:col-span-3"}`}
          aria-labelledby="completion-title"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="completion-title" className="text-lg font-semibold text-ink">
                Profile completion
              </h2>
              <p className="text-sm text-ink-secondary">
                Counted from the fields you have filled in, not an estimate.
              </p>
            </div>
            <p className="text-3xl font-semibold tabular-nums text-ink">
              {completion.score}%
            </p>
          </div>

          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-sunken"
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

          {completion.complete ? (
            <p className="mt-4 text-sm text-ink-secondary">
              Every required section is filled in.{" "}
              {completion.score < 100
                ? "Projects and certifications are optional extras."
                : "Nothing is missing."}
            </p>
          ) : null}

          {completion.nextStep ? (
            <Link
              href={completion.nextStep.href}
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {completion.nextStep.hint}
              <ArrowRight aria-hidden className="size-4 shrink-0" />
            </Link>
          ) : (
            <Link
              href="/profile"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Review your profile
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}

          {remaining.length > 0 ? (
            <p className="mt-3 text-xs text-ink-muted">
              {remaining.length} required{" "}
              {remaining.length === 1 ? "section" : "sections"} still open.
            </p>
          ) : null}
        </section>

        {cv ? (
          <section className={CARD} aria-labelledby="cv-title">
            <h2 id="cv-title" className="text-lg font-semibold text-ink">
              CV
            </h2>

            <div className="mt-3 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-sunken text-ink-secondary">
                  <FileText aria-hidden className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{cv.fileName}</p>
                  <p className="text-xs text-ink-muted">
                    {cv.status === "applied"
                      ? "Added to your profile"
                      : cv.status === "reviewed"
                        ? "Reviewed"
                        : cv.status === "failed"
                          ? "Analysis failed"
                          : "Analysis pending"}
                  </p>
                </div>
              </div>
              <Link
                href="/profile/cv"
                className="inline-flex h-9 w-fit items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {cv.status === "failed" ? "Try again" : "View CV"}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </section>
        ) : null}
      </div>

      {cv ? null : (
        <div className="mt-5">
          <MissingCvCard userId={userId} />
        </div>
      )}

      <section className={`${CARD} mt-5`} aria-labelledby="applications-title">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="applications-title" className="text-lg font-semibold text-ink">
              Your applications
            </h2>
            <p className="text-sm text-ink-secondary">
              Counted from the applications you have sent, not an estimate.
            </p>
          </div>
          {stats.total > 0 ? (
            <Link
              href="/applications"
              className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand hover:underline"
            >
              View applications
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          ) : null}
        </div>

        {stats.total === 0 ? (
          <div className="mt-4">
            <p className="text-sm text-ink-secondary">
              You have not applied to any jobs yet.
            </p>
            <Link
              href="/jobs"
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Browse open jobs
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-3 gap-4">
              {[
                { label: "Applied", value: stats.total },
                { label: "Interviews", value: stats.interviews },
                { label: "Not selected", value: stats.rejected },
              ].map((box) => (
                <div
                  key={box.label}
                  className="rounded-lg border border-line bg-surface p-4"
                >
                  <p className="text-xs font-medium text-ink-muted">{box.label}</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums text-ink">
                    {box.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <div
                className="flex h-2 w-full overflow-hidden rounded-full bg-sunken"
                role="img"
                aria-label="Share of applications by status"
              >
                {stats.distribution.map((entry) => (
                  <span
                    key={entry.status}
                    className={statusBarColor(entry.status)}
                    style={{ width: `${(entry.count / stats.total) * 100}%` }}
                  />
                ))}
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                {stats.distribution.map((entry) => (
                  <li
                    key={entry.status}
                    className="flex items-center gap-1.5 text-xs text-ink-secondary"
                  >
                    <span
                      aria-hidden
                      className={`size-2 rounded-full ${statusBarColor(entry.status)}`}
                    />
                    {entry.label} · {entry.count}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">Recent applications</h3>
                {applications.length > recentApplications.length ? (
                  <Link
                    href="/applications"
                    className="rounded text-xs font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    All {applications.length} applications
                  </Link>
                ) : null}
              </div>
              <ul className="mt-1 divide-y divide-line">
                {recentApplications.map((application) => {
                  const meta = [
                    application.companyName,
                    application.location,
                    ARRANGEMENT_LABEL[application.workArrangement as WorkArrangement],
                    EMPLOYMENT_LABEL[application.employmentType as EmploymentType] ??
                      application.employmentType,
                    formatSalary(
                      application.salaryMin,
                      application.salaryMax,
                      application.salaryCurrency,
                    ),
                  ].filter((part): part is string => Boolean(part && part.trim()));
                  const isNew = application.jobId === appliedId;

                  return (
                    <li
                      key={application.id}
                      className={isNew ? "rounded-md bg-brand-soft/60 px-3" : undefined}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 py-3">
                        <div className="min-w-0">
                          <Link
                            href={`/jobs/${application.jobId}`}
                            className="rounded text-sm font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            {application.jobTitle}
                          </Link>
                          {meta.length > 0 ? (
                            <p className="mt-0.5 text-xs text-ink-secondary">
                              {meta.join(" · ")}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-ink-muted">
                            Applied {formatDayMonthYear(application.submittedAt)}
                          </p>
                        </div>
                        <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                          {APPLICATION_STATUS_LABELS[
                            application.status as ApplicationStatus
                          ] ?? application.status}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </section>

      <section className={`${CARD} mt-5`} aria-labelledby="jobs-title">
        <div className="flex flex-col gap-1">
          <h2 id="jobs-title" className="text-lg font-semibold text-ink">
            Recommended jobs
          </h2>
          <p className="text-sm text-ink-secondary">
            Ranked against the skills, experience and preferences on your profile. The
            score changes the order, never whether you can apply.
          </p>
        </div>

        {recommendations.matches.length > 0 ? (
          <ul className="mt-2 divide-y divide-line">
            {recommendations.matches.map((entry) => {
              const salary = formatSalary(
                entry.job.salaryMin,
                entry.job.salaryMax,
                entry.job.salaryCurrency,
              );
              const meta = [
                entry.job.companyName,
                entry.job.location,
                ARRANGEMENT_LABEL[entry.job.workArrangement as WorkArrangement],
                EMPLOYMENT_LABEL[entry.job.employmentType as EmploymentType] ??
                  entry.job.employmentType,
                salary,
              ].filter((part): part is string => Boolean(part && part.trim()));

              return (
                <li
                  key={entry.job.id}
                  className="flex flex-col gap-3 py-4 first:pt-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/jobs/${entry.job.id}`}
                      className="text-base font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {entry.job.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-ink-secondary">
                      {meta.join(" · ")}
                    </p>
                    <ul className="mt-2 flex flex-col gap-1">
                      {topReasons(entry.result, 2).map((reason) => (
                        <li
                          key={reason.criterion}
                          className="text-xs leading-relaxed text-ink-secondary"
                        >
                          {reason.explanation}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex shrink-0 items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0">
                    <p className="text-2xl font-semibold tabular-nums text-ink">
                      {entry.result.score}%
                    </p>
                    <p className="text-xs text-ink-muted">match</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : !recommendations.hasSkills ? (
          <div className="mt-4 rounded-md border border-line bg-sunken/60 px-4 py-4">
            <p className="text-sm text-ink-secondary">
              Add a few skills to your profile and open roles can be ranked against it.
            </p>
            <Link
              href="/profile/skills"
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Add skills
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-4 rounded-md border border-line bg-sunken/60 px-4 py-4">
            <p className="text-sm text-ink-secondary">
              There are no open roles to rank yet. New jobs appear here as soon as an
              employer publishes one.
            </p>
            <Link
              href="/jobs"
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Browse all jobs
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
