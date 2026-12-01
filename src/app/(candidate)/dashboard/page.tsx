import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, CheckCircle2, FileText, Upload } from "lucide-react";
import { getLatestCvAnalysis } from "@/features/candidate/cv/queries";
import { getCandidateSession } from "@/features/candidate/session";

export const metadata: Metadata = {
  title: "Dashboard — TalentOS",
  description: "Your profile, CV and next steps.",
};

// Request-time: the whole page is the caller's own rows.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";

export default async function CandidateDashboardPage() {
  await connection();

  const context = await getCandidateSession();
  if (!context) redirect("/login?next=%2Fdashboard");
  const { supabase, candidateId, userId } = context;

  const [
    { data: profile },
    { data: candidate },
    { count: roleCount },
    { count: educationCount },
  ] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", userId).maybeSingle(),
    supabase
      .from("candidate_profiles")
      .select("headline, summary, location, profile_completion")
      .eq("id", candidateId)
      .maybeSingle(),
    supabase
      .from("work_experience")
      .select("id", { count: "exact", head: true })
      .eq("candidate_profile_id", candidateId),
    supabase
      .from("education")
      .select("id", { count: "exact", head: true })
      .eq("candidate_profile_id", candidateId),
  ]);

  const cv = await getLatestCvAnalysis();
  const completion = Math.min(
    100,
    Math.max(0, Number(candidate?.profile_completion ?? 0)),
  );
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] ?? "there";

  const missing: Array<{ label: string; href: string }> = [];
  if (!candidate?.headline)
    missing.push({ label: "Add a professional headline", href: "/profile" });
  if (!candidate?.summary)
    missing.push({ label: "Write a short summary", href: "/profile" });
  if (!roleCount)
    missing.push({ label: "Add your work experience", href: "/profile/experience" });
  if (!educationCount)
    missing.push({ label: "Add your education", href: "/profile/education" });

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

      <div className="grid gap-5 lg:grid-cols-3">
        <section className={`${CARD} lg:col-span-2`} aria-labelledby="completion-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="completion-title" className="text-lg font-semibold text-ink">
                Profile completion
              </h2>
              <p className="text-sm text-ink-secondary">
                Complete profiles give employers the full picture.
              </p>
            </div>
            <p className="text-3xl font-semibold tabular-nums text-ink">{completion}%</p>
          </div>

          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-sunken"
            role="progressbar"
            aria-label="Profile completion"
            aria-valuenow={completion}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${completion}%` }}
            />
          </div>

          {missing.length > 0 ? (
            <ul className="mt-5 divide-y divide-line overflow-hidden rounded-md border border-line">
              {missing.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm text-ink transition-colors duration-150 ease-standard hover:bg-sunken"
                  >
                    {item.label}
                    <ArrowRight aria-hidden className="size-4 text-ink-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 flex items-center gap-2 text-sm text-ink-secondary">
              <CheckCircle2 aria-hidden className="size-4 text-positive" />
              Every core section is filled in.
            </p>
          )}

          <Link
            href="/profile"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover"
          >
            Complete profile
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </section>

        <section className={CARD} aria-labelledby="cv-title">
          <h2 id="cv-title" className="text-lg font-semibold text-ink">
            CV
          </h2>

          {cv ? (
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
                className="inline-flex h-9 w-fit items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken"
              >
                View CV
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              <p className="text-sm font-medium text-ink">Your CV is missing</p>
              <p className="text-sm text-ink-secondary">
                Upload your resume to help TalentOS understand your experience, skills and
                education.
              </p>
              <div className="flex flex-col gap-2">
                <Link
                  href="/profile/cv"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-brand px-3 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover"
                >
                  <Upload aria-hidden className="size-4" />
                  Upload CV
                </Link>
                <Link
                  href="/profile"
                  className="inline-flex h-9 items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken"
                >
                  Complete profile manually
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>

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
