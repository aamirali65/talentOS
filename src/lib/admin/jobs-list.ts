import { firstValue, listHref, normaliseQuery } from "./list-params";

/**
 * The Job moderation section of the admin panel: the moderation-status filter
 * and the URL that carries it. `moderation_status` is the admin axis; a job's
 * own `status` (draft, published, closed, archived) belongs to the employer and
 * is shown but not filtered here.
 */

export type JobStatus = "draft" | "published" | "closed" | "archived";
export type ModerationStatus = "pending" | "approved" | "flagged" | "removed";
export type ModerationFilter = ModerationStatus | "all";

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  archived: "Archived",
};

export const MODERATION_LABEL: Record<ModerationStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  flagged: "Flagged",
  removed: "Removed",
};

export type JobListParams = {
  q: string;
  moderation: ModerationFilter;
  page: number;
};

export type RawJobListParams = {
  q?: string | string[];
  moderation?: string | string[];
  page?: string | string[];
};

const MODERATION: ModerationStatus[] = ["pending", "approved", "flagged", "removed"];

export function parseJobListParams(raw: RawJobListParams): JobListParams {
  const moderation = firstValue(raw.moderation);
  const page = Number.parseInt(firstValue(raw.page), 10);

  return {
    q: normaliseQuery(firstValue(raw.q)),
    moderation: (MODERATION as string[]).includes(moderation)
      ? (moderation as ModerationStatus)
      : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function jobsHref(params: Partial<JobListParams>): string {
  return listHref("/admin/jobs", {
    q: params.q,
    filter: {
      name: "moderation",
      value: params.moderation && params.moderation !== "all" ? params.moderation : null,
    },
    page: params.page,
  });
}
