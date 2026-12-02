import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Check, FileText } from "lucide-react";
import { MissingCvCard } from "@/features/candidate/cv/components/missing-cv-card";
import { getLatestCvAnalysis } from "@/features/candidate/cv/queries";
import { getCandidateSession } from "@/features/candidate/session";
import { computeCompletion } from "@/features/candidate/profile/completion";
import { readCompletionInput } from "@/features/candidate/profile/completion-query";
import {
  computeApplicationStats,
  type ApplicationStatRow,
  type ApplicationStatus,
} from "@/features/candidate/applications/stats";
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

export default async function CandidateDashboardPage() {
  await connection();

  const context = await getCandidateSession();
  if (!context) redirect("/login?next=%2Fdashboard");
  const { candidateId, userId } = context;

  const supabase = await createServerSupabase();
  const [{ data: profile }, input, { data: applications }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    readCompletionInput(supabase, { userId, candidateId }),
    supabase
      .from("applications")
      .select("status")
      .eq("candidate_profile_id", candidateId),
  ]);

  const completion = computeCompletion(input);
  const stats = computeApplicationStats((applications ?? []) as ApplicationStatRow[]);
  const cv = await getLatestCvAnalysis();
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] ?? "there";
  const remaining = completion.sections.filter(
    (section) => !section.optional && !section.done,
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Welcome back, {firstName}
        </h1>
        <p className="text-base text-ink-secondary">
          Your profile and CV, and the next things worth doing.
        </p>
      </header>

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
          <ul className="mt-2 flex flex-col">
            {completion.sections.map((section) => (
              <li
                key={section.key}
                className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm text-ink">
                  {section.done ? (
                    <Check aria-hidden className="size-4 shrink-0 text-positive" />
                  ) : (
                    <span
                      aria-hidden
                      className="size-4 shrink-0 rounded-full border border-line-strong"
                    />
                  )}
                  <span className="truncate">{section.label}</span>
                  {section.optional ? (
                    <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                      Optional
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                  {section.earned} / {section.weight}
                </span>
              </li>
            ))}
          </ul>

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
          </>
        )}
      </section>

      <section className={`${CARD} mt-5`} aria-labelledby="jobs-title">
        <h2 id="jobs-title" className="text-lg font-semibold text-ink">
          Recommended jobs
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
          Job matching arrives with the job catalogue. When employers post roles, the
          matches that fit your profile will appear here with the reason behind each one.
        </p>
      </section>
    </div>
  );
}
