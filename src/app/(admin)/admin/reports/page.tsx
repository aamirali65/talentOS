import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Select } from "@/components/ui/select";
import {
  parseReportListParams,
  reportControlLabel,
  reportMoves,
  reportsHref,
} from "@/features/admin/reports";
import { ReportStatusForm } from "@/features/admin/components/report-status-form";
import {
  REPORT_ENTITY_LABEL,
  REPORT_STATUSES,
  REPORT_STATUS_LABEL,
  reasonLabel,
  statusLabel,
} from "@/features/reports/report";
import { pageCount, pageRange } from "@/lib/admin/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Reports — TalentOS",
  description: "Reports sent by signed-in visitors about jobs on the platform.",
};

// Request-time: the rows are the database's, filtered by the URL.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

const STATUSES: Array<{ value: string; label: string }> = [
  { value: "all", label: "All statuses" },
  ...REPORT_STATUSES.map((status) => ({
    value: status,
    label: REPORT_STATUS_LABEL[status],
  })),
];

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

const STATUS_TONE: Record<string, string> = {
  open: "bg-negative/10 text-negative",
  reviewing: "bg-brand-soft text-ink",
  resolved: "bg-positive/10 text-positive",
  dismissed: "bg-sunken text-ink-secondary",
};

type PersonCarrier =
  | { full_name: string | null; email: string | null }
  | { full_name: string | null; email: string | null }[]
  | null;

type ReportRow = {
  id: string;
  reporter_id: string | null;
  entity_type: string;
  entity_id: string;
  reason: string;
  details: string | null;
  status: string;
  resolved_at: string | null;
  created_at: string;
  reporter: PersonCarrier;
};

function person(carrier: PersonCarrier): { name: string; email: string | null } {
  const row = Array.isArray(carrier) ? (carrier[0] ?? null) : carrier;
  if (!row) return { name: "Deleted account", email: null };
  return { name: row.full_name?.trim() || "Unnamed account", email: row.email };
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; page?: string | string[] }>;
}) {
  await connection();

  const params = parseReportListParams(await searchParams);
  const supabase = await createServerSupabase();
  const { from, to } = pageRange(params.page);

  let query = supabase.from("reports").select(
    // The relationship is named: `reports` points at `profiles` twice
    // (`reporter_id` and the `resolved_by` stamp this feature now writes), so
    // a bare `profiles(...)` embed is ambiguous and PostgREST answers
    // PGRST201 instead of rows.
    "id, reporter_id, entity_type, entity_id, reason, details, status, resolved_at, created_at, reporter:profiles!reports_reporter_id_fkey(full_name, email)",
    { count: "exact" },
  );

  if (params.status !== "all") query = query.eq("status", params.status);

  const {
    data: entries,
    count,
    error,
  } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  const pages = pageCount(total);
  const filtered = params.status !== "all";
  const rows = (entries ?? []) as ReportRow[];

  // The entity is polymorphic, so the job titles are read in one follow-up
  // query rather than a join. Only ids on this page are asked for.
  const jobIds = rows
    .filter((row) => row.entity_type === "job")
    .map((row) => row.entity_id);
  const jobTitles = new Map<string, string>();

  if (jobIds.length > 0) {
    const { data: jobs } = await supabase
      .from("jobs")
      .select("id, title")
      .in("id", jobIds);
    for (const job of (jobs ?? []) as Array<{ id: string; title: string }>) {
      jobTitles.set(job.id, job.title);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Reports</h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          Reports sent by signed-in visitors about jobs on the platform. An administrator
          can start a review, resolve or dismiss a report, and reopen a closed one. The
          database stamps who closed it and the audit log records every change. Times are
          UTC.
        </p>
      </header>

      <form
        method="get"
        action="/admin/reports"
        className="mb-5 flex flex-wrap items-end gap-2"
      >
        <div className="w-48 shrink-0">
          <label htmlFor="status" className="sr-only">
            Filter by review status
          </label>
          <Select id="status" name="status" defaultValue={params.status}>
            {STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <button
          type="submit"
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Filter
        </button>
      </form>

      <p className="mb-2 text-sm text-ink-secondary" role="status">
        {error
          ? "Could not load reports."
          : `${total} ${total === 1 ? "report" : "reports"}${filtered ? " match" : ""}`}
        {filtered && !error ? (
          <>
            {" · "}
            <Link
              href="/admin/reports"
              className="font-medium text-ink underline-offset-2 hover:underline"
            >
              Clear filter
            </Link>
          </>
        ) : null}
      </p>

      <div className={`${CARD} overflow-hidden`}>
        {error ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            Reports could not be read. Try again in a moment.
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            {filtered
              ? "No reports have this status."
              : "No reports yet. They arrive when a signed-in visitor reports a job."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full border-collapse text-left">
              <caption className="sr-only">Reports, newest first</caption>
              <thead>
                <tr className="border-b border-line">
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-sm font-medium text-ink-secondary"
                  >
                    Report
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Reporter
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-sm font-medium text-ink-secondary"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-right text-sm font-medium text-ink-secondary md:table-cell"
                  >
                    When (UTC)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => {
                  const reporter = person(row.reporter);
                  const entityKind =
                    REPORT_ENTITY_LABEL[row.entity_type] ?? row.entity_type;
                  const title =
                    row.entity_type === "job"
                      ? (jobTitles.get(row.entity_id) ?? null)
                      : null;

                  return (
                    <tr key={row.id} className="align-top">
                      <td className="px-4 py-3">
                        <span className="block text-sm font-semibold text-ink">
                          {reasonLabel(row.reason)}
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-secondary">
                          {entityKind}
                          {title ? `: ${title}` : ` ${row.entity_id.slice(0, 8)}`}
                        </span>
                        {row.details ? (
                          <span className="mt-1 block max-w-xl text-sm whitespace-pre-line text-ink-secondary">
                            {row.details}
                          </span>
                        ) : null}
                        <span className="mt-1 block text-xs text-ink-muted sm:hidden">
                          {reporter.name}
                          {reporter.email ? ` · ${reporter.email}` : ""}
                          {" · "}
                          {DATE.format(new Date(row.created_at))}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <span className="block max-w-48 truncate text-sm text-ink">
                          {reporter.name}
                        </span>
                        {reporter.email ? (
                          <span className="block max-w-48 truncate text-xs text-ink-muted">
                            {reporter.email}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                            STATUS_TONE[row.status] ?? "bg-sunken text-ink-secondary"
                          }`}
                        >
                          {statusLabel(row.status)}
                        </span>
                        {row.resolved_at ? (
                          <span className="mt-1 block text-xs text-ink-muted">
                            {DATE.format(new Date(row.resolved_at))}
                          </span>
                        ) : null}
                        <ReportStatusForm
                          reportId={row.id}
                          subject={reportControlLabel(
                            reasonLabel(row.reason),
                            title ? `${entityKind}: ${title}` : entityKind,
                          )}
                          moves={reportMoves(row.status)}
                        />
                      </td>
                      <td className="hidden px-4 py-3 text-right text-sm whitespace-nowrap text-ink-muted tabular-nums md:table-cell">
                        {DATE.format(new Date(row.created_at))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 && !error ? (
        <nav
          aria-label="Pagination"
          className="mt-4 flex items-center justify-between gap-3"
        >
          <p className="text-sm text-ink-secondary">
            Page {params.page} of {pages}
          </p>
          <div className="flex gap-2">
            {params.page > 1 ? (
              <Link
                href={reportsHref({ ...params, page: params.page - 1 })}
                rel="prev"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Previous
              </Link>
            ) : null}
            {params.page < pages ? (
              <Link
                href={reportsHref({ ...params, page: params.page + 1 })}
                rel="next"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
