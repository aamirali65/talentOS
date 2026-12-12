import type { Metadata } from "next";
import { connection } from "next/server";
import {
  applicationStageCounts,
  jobBoardMix,
  signupTrend,
  topEmployers,
  topJobsByApplications,
} from "@/features/admin/analytics";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Analytics — TalentOS",
  description: "Live aggregate figures: growth, applications, jobs and employers.",
};

// Request-time: every figure is computed from rows read on this request.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";
const ROW = "flex items-baseline justify-between gap-4 py-2 text-sm";

function Bar({ value, max }: { value: number; max: number }) {
  const width = max <= 0 ? "0%" : `${Math.round((value / max) * 100)}%`;
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-sunken">
      <div className="h-full rounded-full bg-ink" style={{ width }} aria-hidden />
    </div>
  );
}

async function readRows<T>(
  page: (
    start: number,
    end: number,
  ) => PromiseLike<{ data: T[] | null; count: number | null; error: unknown }>,
): Promise<T[] | null> {
  const rows: T[] = [];
  do {
    const { data, count, error } = await page(rows.length, rows.length + 499);
    if (error || !data || count === null) return null;
    rows.push(...data);
    if (rows.length === count) return rows;
    if (!data.length || rows.length > count) return null;
  } while (true);
}

export default async function AdminAnalyticsPage() {
  await connection();
  const supabase = await createServerSupabase();

  const now = new Date();
  const since = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1),
  ).toISOString();

  const [profilesData, applicationsData, jobsData, companiesData] = await Promise.all([
    readRows((start, end) =>
      supabase
        .from("profiles")
        .select("role, created_at", { count: "exact" })
        .gte("created_at", since)
        .order("id")
        .range(start, end),
    ),
    readRows((start, end) =>
      supabase
        .from("applications")
        .select("id, job_id, status, submitted_at", { count: "exact" })
        .order("id")
        .range(start, end),
    ),
    readRows((start, end) =>
      supabase
        .from("jobs")
        .select("id, title, company_id, status, moderation_status", { count: "exact" })
        .order("id")
        .range(start, end),
    ),
    readRows((start, end) =>
      supabase
        .from("companies")
        .select("id, name", { count: "exact" })
        .order("id")
        .range(start, end),
    ),
  ]);
  const anythingFailed =
    !profilesData || !applicationsData || !jobsData || !companiesData;
  const trend = signupTrend(profilesData ?? [], now);
  const stages = applicationStageCounts(applicationsData ?? []);
  const employers = topEmployers(companiesData ?? [], jobsData ?? []);
  const hotJobs = topJobsByApplications(
    jobsData ?? [],
    applicationsData ?? [],
    companiesData ?? [],
  );
  const mix = jobBoardMix(jobsData ?? []);

  const trendMax = Math.max(...trend.map((bucket) => bucket.total), 0);
  const stageMax = Math.max(...stages.map((stage) => stage.count), 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Analytics</h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          See how many people joined, where applications stand and which employers are
          posting jobs.
        </p>
      </header>

      {anythingFailed ? (
        <p className="mb-5 rounded-md border border-negative/40 bg-negative/10 px-4 py-3 text-sm text-negative">
          The full analytics report could not be loaded. Reload to try again.
        </p>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className={CARD} aria-labelledby="growth-title">
              <h2 id="growth-title" className="text-lg font-semibold text-ink">
                Signups, last 6 months
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">New accounts per month.</p>
              <ul className="mt-4 flex flex-col gap-2">
                {trend.map((bucket) => (
                  <li key={bucket.label} className="flex items-center gap-3">
                    <span className="w-16 shrink-0 text-xs text-ink-secondary">
                      {bucket.label}
                    </span>
                    <div className="flex-1">
                      <Bar value={bucket.total} max={trendMax} />
                    </div>
                    <span className="w-8 text-right text-sm font-semibold font-mono tabular-nums text-ink">
                      {bucket.total}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className={CARD} aria-labelledby="funnel-title">
              <h2 id="funnel-title" className="text-lg font-semibold text-ink">
                Application funnel
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Applications in each state now.
              </p>
              <ul className="mt-4 flex flex-col gap-2">
                {stages.map((stage) => (
                  <li key={stage.stage} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-xs text-ink-secondary">
                      {stage.label}
                    </span>
                    <div className="flex-1">
                      <Bar value={stage.count} max={stageMax} />
                    </div>
                    <span className="w-8 text-right text-sm font-semibold font-mono tabular-nums text-ink">
                      {stage.count}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className={CARD} aria-labelledby="board-title">
              <h2 id="board-title" className="text-lg font-semibold text-ink">
                Job board
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Where the posted roles stand.
              </p>
              <dl className="mt-3 divide-y divide-line border-t border-line">
                <div className={ROW}>
                  <dt className="text-ink-secondary">Awaiting moderation</dt>
                  <dd className="font-semibold font-mono tabular-nums text-ink">
                    {mix.pending}
                  </dd>
                </div>
                <div className={ROW}>
                  <dt className="text-ink-secondary">Live now</dt>
                  <dd className="font-semibold font-mono tabular-nums text-ink">
                    {mix.live}
                  </dd>
                </div>
                <div className={ROW}>
                  <dt className="text-ink-secondary">Closed or archived</dt>
                  <dd className="font-semibold font-mono tabular-nums text-ink">
                    {mix.closedOrArchived}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={CARD} aria-labelledby="employers-title">
              <h2 id="employers-title" className="text-lg font-semibold text-ink">
                Busiest employers
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">Ranked by jobs carried.</p>
              {employers.length > 0 ? (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {employers.map((employer) => (
                    <li
                      key={employer.company}
                      className="flex items-baseline justify-between gap-4 py-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-ink">
                        {employer.company}
                      </span>
                      <span className="shrink-0 font-mono tabular-nums text-ink-secondary">
                        {employer.jobs} {employer.jobs === 1 ? "job" : "jobs"} ·{" "}
                        {employer.published} live
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-secondary">No jobs posted yet.</p>
              )}
            </section>
          </div>

          {hotJobs.length > 0 ? (
            <section className={`${CARD} mt-5`} aria-labelledby="hot-jobs-title">
              <h2 id="hot-jobs-title" className="text-lg font-semibold text-ink">
                Most applied jobs
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Where applications are actually landing.
              </p>
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {hotJobs.map((job) => (
                  <li
                    key={job.title}
                    className="flex items-baseline justify-between gap-4 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate text-ink">
                      {job.title}
                      {!job.open ? " · no longer open" : ""}
                    </span>
                    <span className="min-w-0 break-words text-right font-mono tabular-nums text-ink-secondary">
                      {job.company} · {job.applications}{" "}
                      {job.applications === 1 ? "application" : "applications"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
