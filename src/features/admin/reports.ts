import { firstValue, listHref } from "@/lib/admin/list-params";
import { REPORT_STATUSES, type ReportStatus } from "@/features/reports/report";

/**
 * The Reports queue's URL: the review-status filter and the page. The statuses
 * themselves live in `@/features/reports/report` because the vocabulary is
 * shared with the report form.
 */

export type ReportStatusFilter = ReportStatus | "all";

export type ReportListParams = {
  status: ReportStatusFilter;
  page: number;
};

export type RawReportListParams = {
  status?: string | string[];
  page?: string | string[];
};

export function parseReportListParams(raw: RawReportListParams): ReportListParams {
  const status = firstValue(raw.status);
  const page = Number.parseInt(firstValue(raw.page), 10);

  return {
    status: (REPORT_STATUSES as readonly string[]).includes(status)
      ? (status as ReportStatus)
      : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function reportsHref(params: Partial<ReportListParams>): string {
  return listHref("/admin/reports", {
    filter: {
      name: "status",
      value: params.status && params.status !== "all" ? params.status : null,
    },
    page: params.page,
  });
}

/**
 * The moves an administrator may make from each state. Closing a report is
 * reversible on purpose: a mistaken decision has to be undoable, and the
 * database clears the resolution stamp when a report reopens.
 */
export const REPORT_STATUS_MOVES: Record<ReportStatus, readonly ReportStatus[]> = {
  open: ["reviewing", "resolved", "dismissed"],
  reviewing: ["resolved", "dismissed"],
  resolved: ["open"],
  dismissed: ["open"],
};

/** The button that makes each move, in a reviewer's words. */
export const REPORT_MOVE_LABEL: Record<ReportStatus, string> = {
  open: "Reopen",
  reviewing: "Start review",
  resolved: "Resolve",
  dismissed: "Dismiss",
};

export type ReportMove = { status: ReportStatus; label: string };

/**
 * The controls to render for a stored status. An unknown value renders none:
 * the queue shows the raw value and refuses to guess a transition.
 */
export function reportMoves(status: string): ReportMove[] {
  const moves = REPORT_STATUS_MOVES[status as ReportStatus];
  if (!moves) return [];
  return moves.map((next) => ({ status: next, label: REPORT_MOVE_LABEL[next] }));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ParseReportStatusResult =
  { ok: true; id: string; status: ReportStatus } | { ok: false; message: string };

/** Validate a status change before it reaches the database. */
export function parseReportStatusIntent(raw: {
  id?: unknown;
  status?: unknown;
}): ParseReportStatusResult {
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  if (!UUID.test(id)) {
    return { ok: false, message: "That report could not be identified." };
  }

  const status = typeof raw.status === "string" ? raw.status : "";
  if (!(REPORT_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, message: "Choose a review status." };
  }

  return { ok: true, id, status: status as ReportStatus };
}

/** What the reviewer is told after the database accepts the change. */
export function reportStatusNotice(status: ReportStatus): string {
  switch (status) {
    case "open":
      return "Report reopened. It is back in the queue.";
    case "reviewing":
      return "Report marked as being reviewed.";
    case "resolved":
      return "Report resolved. The decision was written to the audit log.";
    case "dismissed":
      return "Report dismissed. The decision was written to the audit log.";
  }
}

/** The label a button announces, e.g. "Resolve report: Spam on Job: Chef". */
export function reportControlLabel(reason: string, subject: string): string {
  return `${reason} on ${subject}`;
}
