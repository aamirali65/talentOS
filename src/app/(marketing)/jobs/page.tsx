import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { PublicHeader } from "@/components/shared/public-header";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ARRANGEMENT_LABEL,
  EMPLOYMENT_LABEL,
  JOBS_PAGE_SIZE,
  discoveryHref,
  formatSalary,
  paginationPages,
  parseDiscoveryParams,
  type ArrangementFilter,
  type EmploymentType,
  type WorkArrangement,
} from "@/lib/jobs/discovery";
import { pageCount, pageRange, searchTerm } from "@/lib/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Jobs — TalentOS",
  description: "Open roles on TalentOS, with the company and the salary stated.",
};

// Request-time: the rows are the database's, filtered by the URL.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

const ARRANGEMENT_OPTIONS: Array<{ value: ArrangementFilter; label: string }> = [
  { value: "all", label: "Any arrangement" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On site" },
];

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

type JobRow = {
  id: string;
  title: string;
  location: string | null;
  work_arrangement: WorkArrangement;
  employment_type: EmploymentType;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  published_at: string | null;
  company_id: string;
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    location?: string | string[];
    arrangement?: string | string[];
    page?: string | string[];
  }>;
}) {
  await connection();

  const params = parseDiscoveryParams(await searchParams);
  const supabase = await createServerSupabase();
  const { from, to } = pageRange(params.page, JOBS_PAGE_SIZE);
  const term = searchTerm(params.q);
  const locationTerm = searchTerm(params.location);

  let query = supabase
    .from("jobs")
    .select(
      "id, title, location, work_arrangement, employment_type, salary_min, salary_max, salary_currency, published_at, company_id",
      { count: "exact" },
    )
    // Both clauses repeat the read policy rather than trusting it blindly: a
    // listing page must never show a draft or a removed job even if a policy
    // changes underneath it.
    .eq("status", "published")
    .in("moderation_status", ["approved", "pending"]);

  if (term) query = query.ilike("title", `%${term}%`);
  if (locationTerm) query = query.ilike("location", `%${locationTerm}%`);
  if (params.arrangement !== "all")
    query = query.eq("work_arrangement", params.arrangement);

  const {
    data: jobs,
    count,
    error,
  } = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  const pages = pageCount(total, JOBS_PAGE_SIZE);
  const filtered = Boolean(term) || Boolean(locationTerm) || params.arrangement !== "all";
  const rows = (jobs ?? []) as JobRow[];

  const companyIds = [...new Set(rows.map((row) => row.company_id))];
  const { data: companies } =
    companyIds.length > 0
      ? await supabase
          .from("companies")
          .select("id, name, verification_status")
          .in("id", companyIds)
      : { data: [] as Array<{ id: string; name: string; verification_status: string }> };

  const companyById = new Map((companies ?? []).map((row) => [row.id, row]));

  return (
    <>
      <PublicHeader />

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-14"
      >
        <header className="mb-6 flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Jobs</h1>
          <p className="text-base text-ink-secondary">
            Every open role on TalentOS, newest first.
          </p>
        </header>

        <form
          method="get"
          action="/jobs"
          className="mb-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
        >
          <div className="relative min-w-0 flex-1 sm:min-w-48">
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
              placeholder="Job title or keyword"
              maxLength={80}
              className="pl-9"
            />
          </div>

          <div className="relative min-w-0 flex-1 sm:min-w-44">
            <label htmlFor="location" className="sr-only">
              Filter by location
            </label>
            <MapPin
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            />
            <Input
              id="location"
              name="location"
              type="search"
              defaultValue={params.location}
              placeholder="City, country or Remote"
              maxLength={80}
              className="pl-9"
            />
          </div>

          <div className="flex gap-2">
            <div className="w-40 shrink-0">
              <label htmlFor="arrangement" className="sr-only">
                Filter by work arrangement
              </label>
              <Select
                id="arrangement"
                name="arrangement"
                defaultValue={params.arrangement}
              >
                {ARRANGEMENT_OPTIONS.map((option) => (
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

        <p className="mb-4 text-sm text-ink-secondary" role="status">
          {error
            ? "Could not load jobs."
            : filtered
              ? `${total} ${total === 1 ? "role" : "roles"} match`
              : `${total} open ${total === 1 ? "role" : "roles"}`}
          {filtered && !error ? (
            <>
              {" · "}
              <Link
                href="/jobs"
                className="font-medium text-ink underline-offset-2 hover:underline"
              >
                Clear filters
              </Link>
            </>
          ) : null}
        </p>

        {error ? (
          <p className={`${CARD} px-5 py-8 text-sm text-ink-secondary`}>
            The job board could not be read. Try again in a moment.
          </p>
        ) : rows.length === 0 ? (
          <p className={`${CARD} px-5 py-8 text-sm text-ink-secondary`}>
            {filtered ? "No jobs match these filters." : "No open roles yet."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((job) => {
              const company = companyById.get(job.company_id);
              const salary = formatSalary(
                job.salary_min,
                job.salary_max,
                job.salary_currency,
              );

              return (
                <li key={job.id} className={`${CARD} p-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold tracking-tight text-ink">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="rounded transition-colors duration-150 ease-standard hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {job.title}
                        </Link>
                      </h2>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-secondary">
                        <span className="truncate font-medium">
                          {company?.name ?? "Company not stated"}
                        </span>
                        {company?.verification_status === "verified" ? (
                          <span className="rounded-full bg-positive/10 px-1.5 py-0.5 text-[11px] font-semibold text-positive">
                            Verified
                          </span>
                        ) : null}
                        <span aria-hidden>·</span>
                        <span className="truncate">
                          {job.location ?? "Location not stated"}
                        </span>
                      </p>
                    </div>

                    <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                      {ARRANGEMENT_LABEL[job.work_arrangement]}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                    <span>{EMPLOYMENT_LABEL[job.employment_type]}</span>
                    {salary ? <span>{salary}</span> : null}
                    {job.published_at ? (
                      <span>Posted {DATE.format(new Date(job.published_at))}</span>
                    ) : null}
                  </div>

                  <div className="mt-4">
                    <Link
                      href={`/jobs/${job.id}`}
                      className="inline-flex items-center gap-1 rounded text-sm font-medium text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      View role
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {pages > 1 && !error ? (
          <nav
            aria-label="Pagination"
            className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-ink-secondary">
              Page {params.page} of {pages}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {params.page > 1 ? (
                <Link
                  href={discoveryHref({ ...params, page: params.page - 1 })}
                  rel="prev"
                  className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Previous
                </Link>
              ) : null}
              {paginationPages(params.page, pages).map((entry, index) =>
                entry === "gap" ? (
                  <span
                    key={`gap-${index}`}
                    aria-hidden
                    className="inline-flex h-9 w-6 items-center justify-center text-sm text-ink-muted"
                  >
                    ...
                  </span>
                ) : (
                  <Link
                    key={entry}
                    href={discoveryHref({ ...params, page: entry })}
                    aria-current={entry === params.page ? "page" : undefined}
                    className={
                      entry === params.page
                        ? "inline-flex h-9 min-w-9 items-center justify-center rounded-md bg-brand px-2.5 text-sm font-semibold text-white"
                        : "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    }
                  >
                    {entry}
                  </Link>
                ),
              )}
              {params.page < pages ? (
                <Link
                  href={discoveryHref({ ...params, page: params.page + 1 })}
                  rel="next"
                  className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Next
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </main>
    </>
  );
}
