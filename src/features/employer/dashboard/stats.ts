/**
 * Employer dashboard aggregates (task 7.2). Every figure is counted from rows
 * the caller is allowed to read; nothing is seeded or hardcoded. The pure
 * function keeps the counting rules testable without a database.
 */
export type DashboardCounts = {
  jobs: { total: number; published: number; drafts: number };
  applications: {
    total: number;
    shortlisted: number;
    interviewing: number;
    offers: number;
  };
  upcomingInterviews: number;
};

type JobStatus = "draft" | "published" | "closed" | "archived";
type ApplicationStatus =
  | "submitted"
  | "under_review"
  | "shortlisted"
  | "interview"
  | "offer"
  | "hired"
  | "rejected"
  | "withdrawn";

export function computeEmployerStats(input: {
  jobs: Array<{ status: JobStatus | string }>;
  applications: Array<{ status: ApplicationStatus | string }>;
  interviews: Array<{ status: string }>;
}): DashboardCounts {
  const count = <T extends { status: string }>(rows: T[], status: string): number =>
    rows.filter((row) => row.status === status).length;

  return {
    jobs: {
      total: input.jobs.length,
      published: count(input.jobs, "published"),
      drafts: count(input.jobs, "draft"),
    },
    applications: {
      total: input.applications.length,
      shortlisted: count(input.applications, "shortlisted"),
      interviewing: count(input.applications, "interview"),
      offers: count(input.applications, "offer"),
    },
    upcomingInterviews: count(input.interviews, "scheduled"),
  };
}
