import { firstValue, listHref } from "@/lib/list-params";

/**
 * Pure URL parsing for the employer's applications list (task 4.1). The page is
 * driven by the query string so a filtered view can be linked to directly.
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

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export const TERMINAL_STATUSES: readonly ApplicationStatus[] = [
  "hired",
  "rejected",
  "withdrawn",
];

export type ApplicationListParams = {
  status: ApplicationStatus | "all";
  page: number;
};

export type RawApplicationListParams = {
  status?: string | string[];
  page?: string | string[];
};

export function parseApplicationListParams(
  raw: RawApplicationListParams,
): ApplicationListParams {
  const status = firstValue(raw.status);
  const page = Number.parseInt(firstValue(raw.page), 10);
  return {
    status: (APPLICATION_STATUSES as readonly string[]).includes(status)
      ? (status as ApplicationStatus)
      : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function applicationsHref(
  jobId: string,
  params: Partial<ApplicationListParams>,
): string {
  return listHref(`/employer/jobs/${jobId}/applications`, {
    filter: {
      name: "status",
      value: params.status && params.status !== "all" ? params.status : null,
    },
    page: params.page,
  });
}
