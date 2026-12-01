import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { VerificationForm } from "@/features/admin/components/verification-form";
import {
  VERIFICATION_LABEL,
  companiesHref,
  parseCompanyListParams,
  type VerificationStatus,
} from "@/lib/admin/companies-list";
import { pageCount, pageRange, searchTerm } from "@/lib/admin/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Companies — TalentOS",
  description: "Every company on the platform and where it stands on verification.",
};

// Request-time: the rows are the database's, filtered by the URL.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "unverified", label: "Unverified" },
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

/** Colour carries the state as well as the word, never the colour alone. */
const STATUS_DOT: Record<VerificationStatus, string> = {
  unverified: "bg-ink-muted",
  pending: "bg-brand",
  verified: "bg-positive",
  rejected: "bg-negative",
};

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

type CompanyRow = {
  id: string;
  name: string;
  slug: string;
  verification_status: VerificationStatus;
  created_at: string;
  created_by: string | null;
  industry_id: string | null;
};

export default async function AdminCompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; status?: string; page?: string }>;
}) {
  await connection();

  const params = parseCompanyListParams(await searchParams);
  const supabase = await createServerSupabase();
  const { from, to } = pageRange(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("companies")
    .select("id, name, slug, verification_status, created_at, created_by, industry_id", {
      count: "exact",
    });

  if (term) query = query.ilike("name", `%${term}%`);
  if (params.status !== "all") query = query.eq("verification_status", params.status);

  const {
    data: companies,
    count,
    error,
  } = await query
    .order("created_at", { ascending: false })
    // A stable tiebreaker: fixtures and real signups can share a timestamp, and
    // without one a row can appear twice or not at all across pages.
    .order("id", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  const pages = pageCount(total);
  const filtered = Boolean(term) || params.status !== "all";
  const rows = (companies ?? []) as CompanyRow[];

  const industryIds = [...new Set(rows.map((row) => row.industry_id).filter(Boolean))];
  const ownerIds = [...new Set(rows.map((row) => row.created_by).filter(Boolean))];

  const [{ data: industries }, { data: owners }] = await Promise.all([
    industryIds.length > 0
      ? supabase.from("industries").select("id, name").in("id", industryIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
    ownerIds.length > 0
      ? supabase.from("profiles").select("id, full_name, email").in("id", ownerIds)
      : Promise.resolve({
          data: [] as Array<{
            id: string;
            full_name: string | null;
            email: string | null;
          }>,
        }),
  ]);

  const industryName = new Map((industries ?? []).map((row) => [row.id, row.name]));
  const ownerName = new Map(
    (owners ?? []).map((row) => [
      row.id,
      row.full_name?.trim() || row.email || "Unknown",
    ]),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Companies</h1>
        <p className="text-base text-ink-secondary">
          Every company on TalentOS and where it stands on verification.
        </p>
      </header>

      <form
        method="get"
        action="/admin/companies"
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">
            Search companies by name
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
            placeholder="Search by company name"
            maxLength={80}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <div className="w-44 shrink-0">
            <label htmlFor="status" className="sr-only">
              Filter by verification status
            </label>
            <Select id="status" name="status" defaultValue={params.status}>
              {STATUS_OPTIONS.map((option) => (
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
          ? "Could not load companies."
          : filtered
            ? `${total} ${total === 1 ? "company" : "companies"} match`
            : `${total} ${total === 1 ? "company" : "companies"}`}
        {filtered && !error ? (
          <>
            {" · "}
            <Link
              href="/admin/companies"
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
            The company list could not be read. Try again in a moment.
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            {filtered ? "No companies match these filters." : "No companies yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full border-collapse text-left">
              <caption className="sr-only">Companies, newest first</caption>
              <thead>
                <tr className="border-b border-line">
                  <th
                    scope="col"
                    className="w-full px-4 py-2.5 text-sm font-medium text-ink-secondary"
                  >
                    Company
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Owner
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Industry
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-right text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Added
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
                {rows.map((company) => {
                  const industry = company.industry_id
                    ? industryName.get(company.industry_id)
                    : null;
                  const owner = company.created_by
                    ? ownerName.get(company.created_by)
                    : null;
                  const status = company.verification_status;

                  return (
                    <tr key={company.id}>
                      <td className="w-full max-w-0 px-4 py-3">
                        <span className="block truncate text-sm font-medium text-ink">
                          {company.name}
                        </span>
                        <span className="block truncate text-sm text-ink-muted">
                          {company.slug}
                        </span>
                        {/* On a phone the two hidden columns fold into this one. */}
                        <span className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary sm:hidden">
                          <span
                            aria-hidden
                            className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[status]}`}
                          />
                          <span className="truncate">
                            {VERIFICATION_LABEL[status]}
                            {industry ? ` · ${industry}` : ""}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-sm whitespace-nowrap text-ink-secondary sm:table-cell">
                        {owner ?? "—"}
                      </td>
                      <td className="hidden px-4 py-3 text-sm whitespace-nowrap text-ink-secondary sm:table-cell">
                        {industry ?? "—"}
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap sm:table-cell">
                        <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
                          <span
                            aria-hidden
                            className={`size-1.5 rounded-full ${STATUS_DOT[status]}`}
                          />
                          {VERIFICATION_LABEL[status]}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-right text-sm whitespace-nowrap text-ink-muted tabular-nums sm:table-cell">
                        {DATE.format(new Date(company.created_at))}
                      </td>
                      <td className="px-4 py-3 text-right align-middle">
                        <VerificationForm
                          companyId={company.id}
                          name={company.name}
                          status={status}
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
                href={companiesHref({ ...params, page: params.page - 1 })}
                rel="prev"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Previous
              </Link>
            ) : null}
            {params.page < pages ? (
              <Link
                href={companiesHref({ ...params, page: params.page + 1 })}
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
