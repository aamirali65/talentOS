import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ModerationForm } from "@/features/admin/components/moderation-form";
import {
  JOB_STATUS_LABEL,
  MODERATION_LABEL,
  jobsHref,
  parseJobListParams,
  type JobStatus,
  type ModerationStatus,
} from "@/lib/admin/jobs-list";
import { pageCount, pageRange, searchTerm } from "@/lib/admin/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Job moderation — TalentOS",
  description: "Every job on the platform and where it stands in moderation.",
};

// Request-time: the rows are the database's, filtered by the URL.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

const MODERATION_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "all", label: "All moderation" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "flagged", label: "Flagged" },
  { value: "removed", label: "Removed" },
];

/** Colour carries the state as well as the word, never the colour alone. */
const MODERATION_DOT: Record<ModerationStatus, string> = {
  pending: "bg-brand",
  approved: "bg-positive",
  flagged: "bg-warning",
  removed: "bg-negative",
};

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

type JobRow = {
  id: string;
  title: string;
  status: JobStatus;
  moderation_status: ModerationStatus;
  company_id: string;
  published_at: string | null;
  created_at: string;
};

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    moderation?: string | string[];
    page?: string | string[];
  }>;
}) {
  await connection();

  const params = parseJobListParams(await searchParams);
  const supabase = await createServerSupabase();
  const { from, to } = pageRange(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("jobs")
    .select(
      "id, title, status, moderation_status, company_id, published_at, created_at",
      { count: "exact" },
    );

  if (term) query = query.ilike("title", `%${term}%`);
  if (params.moderation !== "all")
    query = query.eq("moderation_status", params.moderation);

  const {
    data: jobs,
    count,
    error,
  } = await query
    .order("created_at", { ascending: false })
    // A stable tiebreaker: jobs created together must not shuffle between pages.
    .order("id", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  const pages = pageCount(total);
  const filtered = Boolean(term) || params.moderation !== "all";
  const rows = (jobs ?? []) as JobRow[];

  const companyIds = [...new Set(rows.map((row) => row.company_id))];
  const { data: companies } =
    companyIds.length > 0
      ? await supabase.from("companies").select("id, name").in("id", companyIds)
      : { data: [] as Array<{ id: string; name: string }> };

  const companyName = new Map((companies ?? []).map((row) => [row.id, row.name]));

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Job moderation</h1>
        <p className="text-base text-ink-secondary">
          Every job on TalentOS and where it stands in moderation.
        </p>
      </header>

      <form
        method="get"
        action="/admin/jobs"
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">
            Search jobs by title
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={params.q}
            placeholder="Search by job title"
            maxLength={80}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <div className="w-44 shrink-0">
            <label htmlFor="moderation" className="sr-only">
              Filter by moderation status
            </label>
            <Select id="moderation" name="moderation" defaultValue={params.moderation}>
              {MODERATION_OPTIONS.map((option) => (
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
        </div>
      </form>

      <p className="mb-2 text-sm text-ink-secondary" role="status">
        {error
          ? "Could not load jobs."
          : filtered
            ? `${total} ${total === 1 ? "job" : "jobs"} match`
            : `${total} ${total === 1 ? "job" : "jobs"}`}
        {filtered && !error ? (
          <>
            {" · "}
            <Link
              href="/admin/jobs"
              className="font-medium text-ink underline-offset-2 hover:underline"
            >
              Clear filters
            </Link>
          </>
        ) : null}
      </p>

      <div className={`${CARD} overflow-hidden`}>
        {error ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            The job list could not be read. Try again in a moment.
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            {filtered ? "No jobs match these filters." : "No jobs yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full border-collapse text-left">
              <caption className="sr-only">Jobs, newest first</caption>
              <thead>
                <tr className="border-b border-line">
                  <th
                    scope="col"
                    className="w-full px-4 py-2.5 text-sm font-medium text-ink-secondary"
                  >
                    Job
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Company
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Moderation
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-right text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Published
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-right text-sm font-medium text-ink-secondary"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((job) => {
                  const company = companyName.get(job.company_id) ?? "—";
                  const moderation = job.moderation_status;

                  return (
                    <tr key={job.id}>
                      <td className="w-full max-w-0 px-4 py-3">
                        <span className="block truncate text-sm font-medium text-ink">
                          {job.title}
                        </span>
                        <span className="block truncate text-sm text-ink-muted sm:hidden">
                          {company}
                        </span>
                        {/* On a phone the three hidden columns fold into this one. */}
                        <span className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary sm:hidden">
                          <span
                            aria-hidden
                            className={`size-1.5 shrink-0 rounded-full ${MODERATION_DOT[moderation]}`}
                          />
                          <span className="truncate">
                            {MODERATION_LABEL[moderation]} ·{" "}
                            {JOB_STATUS_LABEL[job.status]}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-sm whitespace-nowrap text-ink-secondary sm:table-cell">
                        {company}
                      </td>
                      <td className="hidden px-4 py-3 text-sm whitespace-nowrap text-ink-secondary sm:table-cell">
                        {JOB_STATUS_LABEL[job.status]}
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap sm:table-cell">
                        <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
                          <span
                            aria-hidden
                            className={`size-1.5 rounded-full ${MODERATION_DOT[moderation]}`}
                          />
                          {MODERATION_LABEL[moderation]}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-right text-sm whitespace-nowrap text-ink-muted tabular-nums sm:table-cell">
                        {job.published_at ? DATE.format(new Date(job.published_at)) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right align-top sm:align-middle">
                        <ModerationForm
                          jobId={job.id}
                          title={job.title}
                          moderation={moderation}
                        />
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
                href={jobsHref({ ...params, page: params.page - 1 })}
                rel="prev"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Previous
              </Link>
            ) : null}
            {params.page < pages ? (
              <Link
                href={jobsHref({ ...params, page: params.page + 1 })}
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
