/**
 * Candidate application statistics for the dashboard.
 *
 * Pure and provider-free: every number comes from the caller's own
 * `applications` rows, so a figure on the page is a real count, never an
 * estimate and never hardcoded. Unknown statuses are ignored, not guessed.
 */

export const APPLICATION_STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview",
  "offer",
  "hired",
  "rejected",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  submitted: "Applied",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

export type ApplicationStatRow = { status: string };

export type ApplicationDistributionEntry = {
  status: ApplicationStatus;
  label: string;
  count: number;
};

export type ApplicationStats = {
  /** Applications in a known status. */
  total: number;
  interviews: number;
  offers: number;
  rejected: number;
  /** Non-zero statuses in the canonical order the database enum declares. */
  distribution: ApplicationDistributionEntry[];
};

const KNOWN = APPLICATION_STATUSES as readonly string[];

export function computeApplicationStats(rows: ApplicationStatRow[]): ApplicationStats {
  const byStatus = new Map<ApplicationStatus, number>();
  for (const row of rows) {
    const status = row.status as ApplicationStatus;
    if (!KNOWN.includes(status)) continue;
    byStatus.set(status, (byStatus.get(status) ?? 0) + 1);
  }

  const count = (status: ApplicationStatus) => byStatus.get(status) ?? 0;

  const distribution = APPLICATION_STATUSES.map((status) => ({
    status,
    label: APPLICATION_STATUS_LABELS[status],
    count: count(status),
  })).filter((entry) => entry.count > 0);

  return {
    total: distribution.reduce((sum, entry) => sum + entry.count, 0),
    interviews: count("interview"),
    offers: count("offer") + count("hired"),
    rejected: count("rejected"),
    distribution,
  };
}
