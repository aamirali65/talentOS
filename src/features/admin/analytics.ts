/**
 * Platform analytics (task 6.5): the figures an admin needs to tell a story
 * about the platform, all of them computed from rows the database actually
 * returned. Nothing here is a stored snapshot or a hardcoded statistic; the
 * module only shapes and labels data the queries fetched this request.
 */

export const TREND_MONTHS = 6;

export type RawProfileSignup = {
  role: string;
  created_at: string;
};

export type RawApplication = {
  id: string;
  job_id: string;
  status: string;
  submitted_at: string;
};

export type RawJobRow = {
  id: string;
  title: string;
  company_id: string;
  status: string;
  moderation_status: string;
};

function isPublicJob(job: RawJobRow): boolean {
  return (
    job.status === "published" && ["approved", "pending"].includes(job.moderation_status)
  );
}

export type RawCompanyRow = {
  id: string;
  name: string;
};

/**
 * The application funnel in stage order, terminal statuses last. The order is
 * the order a healthy application moves through; the page presents each count
 * as "in this state now", not as stage volume.
 */
export const APPLICATION_STAGES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview",
  "offer",
  "hired",
  "rejected",
  "withdrawn",
] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

const STAGE_LABEL: Record<ApplicationStage, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "In interview",
  offer: "Offer sent",
  hired: "Hired",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

/**
 * Counts per funnel stage. A stage with zero applications still appears, so
 * the admin sees the whole funnel, not just the states that happen to have
 * data. An unknown stored value (a future enum member) is not dropped: it is
 * appended after the known stages, labelled honestly.
 */
export function applicationStageCounts(rows: RawApplication[]): {
  stage: string;
  label: string;
  count: number;
}[] {
  const known = new Map<string, number>();
  for (const stage of APPLICATION_STAGES) known.set(stage, 0);
  const unknown = new Map<string, number>();

  for (const row of rows) {
    if (known.has(row.status)) known.set(row.status, known.get(row.status)! + 1);
    else unknown.set(row.status, (unknown.get(row.status) ?? 0) + 1);
  }

  const out: { stage: string; label: string; count: number }[] = APPLICATION_STAGES.map(
    (stage) => ({
      stage,
      label: STAGE_LABEL[stage],
      count: known.get(stage) ?? 0,
    }),
  );
  for (const [stage, count] of unknown) {
    out.push({ stage, label: stage.replace(/_/g, " "), count });
  }
  return out;
}

/** "Jan 2026" for a month bucket; stable across timezones via the UTC date. */
export function monthLabel(monthStart: Date): string {
  return monthStart.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * The trailing N month buckets ending with the current month, each with the
 * signups recorded in it by role. Buckets with no signups keep a zero total so
 * the trend never silently drops a month.
 */
export function signupTrend(
  rows: RawProfileSignup[],
  now: Date,
  months = TREND_MONTHS,
): { label: string; total: number; byRole: Record<string, number> }[] {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1),
  );

  const buckets: {
    key: string;
    label: string;
    total: number;
    byRole: Record<string, number>;
  }[] = [];
  for (let i = 0; i < months; i += 1) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1) + i, 1),
    );
    buckets.push({
      key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
      label: monthLabel(d),
      total: 0,
      byRole: {},
    });
  }

  for (const row of rows) {
    const t = new Date(row.created_at).getTime();
    if (Number.isNaN(t) || t < start.getTime()) continue;
    const d = new Date(row.created_at);
    const bucket = buckets.find(
      (b) =>
        b.key === `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
    );
    if (!bucket) continue;
    bucket.total += 1;
    bucket.byRole[row.role] = (bucket.byRole[row.role] ?? 0) + 1;
  }

  return buckets.map(({ label, total, byRole }) => ({ label, total, byRole }));
}

/**
 * The busiest employers: companies ranked by how many jobs they carry, with
 * how many of those are currently published. Ties keep stable order (count
 * first, then company name) so the list does not shuffle on a reload of the
 * same data.
 */
export function topEmployers(
  companies: RawCompanyRow[],
  jobs: RawJobRow[],
  limit = 5,
): { company: string; jobs: number; published: number }[] {
  const byId = new Map(companies.map((c) => [c.id, c]));
  const counts = new Map<string, { jobs: number; published: number }>();

  for (const job of jobs) {
    const entry = counts.get(job.company_id) ?? { jobs: 0, published: 0 };
    entry.jobs += 1;
    if (isPublicJob(job)) entry.published += 1;
    counts.set(job.company_id, entry);
  }

  const rows = [...counts.entries()]
    .map(([id, entry]) => ({
      company: byId.get(id)?.name ?? "Unknown employer",
      jobs: entry.jobs,
      published: entry.published,
    }))
    .sort((a, b) => b.jobs - a.jobs || a.company.localeCompare(b.company));

  return rows.slice(0, limit);
}

/**
 * Which jobs are attracting applications: the jobs with the most
 * applications, with their company resolved from the same fetch. Jobs with no
 * applications do not appear; an empty result means the platform has none
 * yet, which the page states plainly rather than padding.
 */
export function topJobsByApplications(
  jobs: RawJobRow[],
  applications: RawApplication[],
  companies: RawCompanyRow[],
  limit = 5,
): { title: string; company: string; applications: number; open: boolean }[] {
  const companyById = new Map(companies.map((c) => [c.id, c.name]));
  const counts = new Map<string, number>();
  for (const app of applications) {
    counts.set(app.job_id, (counts.get(app.job_id) ?? 0) + 1);
  }

  return jobs
    .map((job) => ({
      title: job.title,
      company: companyById.get(job.company_id) ?? "Unknown employer",
      applications: counts.get(job.id) ?? 0,
      open: isPublicJob(job),
    }))
    .filter((row) => row.applications > 0)
    .sort((a, b) => b.applications - a.applications || a.title.localeCompare(b.title))
    .slice(0, limit);
}

/**
 * The moderation mix of the job board, as the admin reads it: how many jobs
 * are waiting on a decision, how many are live, and how many an employer has
 * closed or archived.
 */
export function jobBoardMix(jobs: RawJobRow[]): {
  pending: number;
  live: number;
  closedOrArchived: number;
} {
  let pending = 0;
  let live = 0;
  let closedOrArchived = 0;
  for (const job of jobs) {
    if (job.moderation_status === "pending") pending += 1;
    if (isPublicJob(job)) live += 1;
    if (job.status === "closed" || job.status === "archived") closedOrArchived += 1;
  }
  return { pending, live, closedOrArchived };
}
