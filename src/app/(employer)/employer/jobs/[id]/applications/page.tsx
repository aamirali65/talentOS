import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  applicationsHref,
  parseApplicationListParams,
  STATUS_LABEL,
  type ApplicationStatus,
} from "@/features/employer/applications/list";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { LIST_PAGE_SIZE, pageCount, pageRange } from "@/lib/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Applications — TalentOS",
  description: "Applications to one of your jobs.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const STATUS_TONE: Record<ApplicationStatus, string> = {
  submitted: "text-ink-secondary",
  under_review: "text-warning",
  shortlisted: "text-brand",
  interview: "text-brand",
  offer: "text-positive",
  hired: "text-positive",
  rejected: "text-negative",
  withdrawn: "text-ink-muted",
};

export default async function ApplicationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string | string[]; page?: string | string[] }>;
}) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const filters = parseApplicationListParams(await searchParams);

  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: employer, error: companyError } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", session.userId)
    .maybeSingle();
  if (companyError) throw new Error("Could not load your company.");

  const companyId = employer?.company_id ?? null;
  const { data: job, error: jobError } = companyId
    ? await supabase
        .from("jobs")
        .select("id, title")
        .eq("id", id)
        .eq("company_id", companyId)
        .maybeSingle()
    : { data: null, error: null };
  if (jobError) throw new Error("Could not load the job.");
  if (!job) notFound();

  let query = supabase
    .from("applications")
    .select("id, candidate_profile_id, status, submitted_at, cover_letter", {
      count: "exact",
    })
    .eq("job_id", id);
  if (filters.status !== "all") query = query.eq("status", filters.status);
  const { from, to } = pageRange(filters.page, LIST_PAGE_SIZE);
  const {
    data: applications,
    count,
    error,
  } = await query
    .order("submitted_at", { ascending: false })
    .order("id", { ascending: true })
    .range(from, to);

  if (error) throw new Error("Could not load applications.");

  const rows = applications ?? [];
  const total = count ?? 0;
  const pages = pageCount(total, LIST_PAGE_SIZE);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Applications</h1>
        <p className="text-base text-ink-secondary">
          Candidates who applied to {job.title}.
        </p>
        <Link
          href={`/employer/jobs/${id}/edit`}
          className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Back to the job
        </Link>
      </header>

      <form
        method="get"
        action={`/employer/jobs/${id}/applications`}
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <label htmlFor="status" className="sr-only">
          Filter by status
        </label>
        <Select
          id="status"
          name="status"
          defaultValue={filters.status}
          className="sm:w-56"
        >
          <option value="all">All statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under review</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="offer">Offer</option>
          <option value="hired">Hired</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
        </Select>
        <Button type="submit" variant="outline" className="w-fit">
          Filter
        </Button>
      </form>

      <p className="mb-2 text-sm text-ink-secondary" role="status">
        {total} {total === 1 ? "application" : "applications"}
      </p>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        {rows.length === 0 ? (
          <p className="px-5 py-8 text-sm text-ink-secondary">
            No applications match this view yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full text-left text-sm">
              <caption className="sr-only">Applications, newest first</caption>
              <thead className="bg-sunken text-xs font-medium text-ink-secondary">
                <tr>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Candidate
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Status
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Cover letter
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="h-11 border-t border-line">
                    <td className="px-5 font-mono text-xs text-ink">
                      <Link
                        href={`/employer/jobs/${id}/applications/${row.id}`}
                        aria-label={`View application from ${row.candidate_profile_id.slice(0, 8)}`}
                        className="rounded text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {row.candidate_profile_id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-5">
                      <span
                        className={`inline-flex h-5 items-center rounded-full bg-sunken px-2 text-xs font-medium ${STATUS_TONE[row.status as ApplicationStatus]}`}
                      >
                        {STATUS_LABEL[row.status as ApplicationStatus]}
                      </span>
                    </td>
                    <td className="max-w-80 px-5 text-ink-secondary">
                      <span className="block truncate">
                        {row.cover_letter?.trim() || "No cover letter"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {DATE.format(new Date(row.submitted_at))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 ? (
        <nav
          aria-label="Application pages"
          className="mt-6 flex items-center gap-4 text-sm"
        >
          {filters.page > 1 ? (
            <Link
              href={applicationsHref(id, {
                status: filters.status,
                page: filters.page - 1,
              })}
              className="rounded font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Previous
            </Link>
          ) : null}
          <span className="font-mono tabular-nums text-ink-secondary">
            {filters.page} of {pages}
          </span>
          {filters.page < pages ? (
            <Link
              href={applicationsHref(id, {
                status: filters.status,
                page: filters.page + 1,
              })}
              className="rounded font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
