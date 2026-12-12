/** Matches `public.job_status` and API_CONTRACT.md section 2. */
export type JobStatus = "draft" | "published" | "closed" | "archived";

/**
 * Job status transitions, enforced in the Server Action (Ahmed Phase 3,
 * task 3.4). `jobs_update_owner` only checks company ownership — it does not
 * care which status is written — so the allowed moves live here and are
 * checked again before every update.
 *
 * `published_at` is stamped by the database's `jobs_stamp_published` trigger,
 * so this layer neither supplies nor clears it.
 *
 * The lifecycle is deliberately one-way: a draft may be published or
 * discarded, a published job may be closed or archived, and a closed job may
 * be archived. `archived` is terminal — a new role is a new job.
 */
export const ALLOWED_TRANSITIONS: Record<JobStatus, readonly JobStatus[]> = {
  draft: ["published", "archived"],
  published: ["closed", "archived"],
  closed: ["archived"],
  archived: [],
};

export const STATUS_LABEL: Record<JobStatus, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  archived: "Archived",
};

export const STATUS_ACTION_LABEL: Partial<Record<JobStatus, string>> = {
  published: "Publish",
  closed: "Close",
  archived: "Archive",
};

export function nextStatuses(status: JobStatus): readonly JobStatus[] {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

export function canTransition(from: JobStatus, to: JobStatus): boolean {
  return nextStatuses(from).includes(to);
}
