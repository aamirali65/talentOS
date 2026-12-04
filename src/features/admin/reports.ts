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
