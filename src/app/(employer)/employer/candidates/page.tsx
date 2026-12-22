import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  candidatesHref,
  parseCandidateSearchParams,
} from "@/features/employer/discovery/search";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { ARRANGEMENT_LABEL, type WorkArrangement } from "@/lib/jobs/discovery";
import { LIST_PAGE_SIZE, pageCount, pageRange } from "@/lib/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Candidates — TalentOS",
  description: "Discoverable candidates you can search and review.",
};

export const instant = false;

export default async function CandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    arrangement?: string | string[];
    years?: string | string[];
    page?: string | string[];
  }>;
}) {
  await connection();

  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const filters = parseCandidateSearchParams(await searchParams);
  const supabase = await createServerSupabase();

  // The view itself carries the discoverability and role rule; no direct read
  // of candidate_profiles is used here.
  let query = supabase
    .from("candidate_directory")
    .select(
      "candidate_profile_id, headline, location, country, years_experience, preferred_work_arrangement, updated_at",
      { count: "exact" },
    );
  if (filters.q) {
    query = query.or(`headline.ilike.%${filters.q}%,location.ilike.%${filters.q}%`);
  }
  if (filters.arrangement !== "all") {
    query = query.eq("preferred_work_arrangement", filters.arrangement);
  }
  if (filters.minYears !== null) {
    query = query.gte("years_experience", filters.minYears);
  }

  const { from, to } = pageRange(filters.page, LIST_PAGE_SIZE);
  const {
    data: candidates,
    count,
    error,
  } = await query.order("candidate_profile_id", { ascending: true }).range(from, to);

  if (error) throw new Error("Could not load candidates.");

  const rows = candidates ?? [];
  const total = count ?? 0;
  const pages = pageCount(total, LIST_PAGE_SIZE);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Candidates</h1>
        <p className="text-base text-ink-secondary">
          People who have made their profile discoverable.
        </p>
      </header>

      <form
        method="get"
        action="/employer/candidates"
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <label htmlFor="q" className="sr-only">
          Search headline or location
        </label>
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Search headline or location"
          maxLength={80}
          className="sm:w-64"
        />
        <label htmlFor="arrangement" className="sr-only">
          Filter by work arrangement
        </label>
        <Select
          id="arrangement"
          name="arrangement"
          defaultValue={filters.arrangement}
          className="sm:w-44"
        >
          <option value="all">All arrangements</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">On site</option>
        </Select>
        <label htmlFor="years" className="sr-only">
          Minimum years of experience
        </label>
        <Input
          id="years"
          name="years"
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          placeholder="Years"
          defaultValue={filters.minYears ?? ""}
          className="sm:w-24"
        />
        <Button type="submit" variant="outline" className="w-fit">
          Filter
        </Button>
      </form>

      <p className="mb-2 text-sm text-ink-secondary" role="status">
        {total} {total === 1 ? "candidate" : "candidates"}
      </p>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        {rows.length === 0 ? (
          <p className="px-5 py-8 text-sm text-ink-secondary">
            No discoverable candidates match these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full text-left text-sm">
              <caption className="sr-only">Discoverable candidates</caption>
              <thead className="bg-sunken text-xs font-medium text-ink-secondary">
                <tr>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Candidate
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Headline
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Location
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Arrangement
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Experience
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.candidate_profile_id}
                    className="h-11 border-t border-line"
                  >
                    <td className="px-5 font-mono text-xs text-ink">
                      <Link
                        href={`/employer/candidates/${row.candidate_profile_id}`}
                        aria-label={`View candidate ${row.candidate_profile_id.slice(0, 8)}`}
                        className="rounded text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {row.candidate_profile_id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="max-w-72 px-5 text-ink-secondary">
                      <span className="block truncate">
                        {row.headline ?? "No headline"}
                      </span>
                    </td>
                    <td className="px-5 text-ink-secondary">
                      {[row.location, row.country].filter(Boolean).join(", ") ||
                        "Not stated"}
                    </td>
                    <td className="px-5 text-ink-secondary">
                      {row.preferred_work_arrangement
                        ? ARRANGEMENT_LABEL[
                            row.preferred_work_arrangement as WorkArrangement
                          ]
                        : "No preference"}
                    </td>
                    <td className="px-5 text-right font-mono text-xs tabular-nums text-ink-secondary">
                      {row.years_experience === null
                        ? "—"
                        : `${Number(row.years_experience)} years`}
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
          aria-label="Candidate pages"
          className="mt-6 flex items-center gap-4 text-sm"
        >
          {filters.page > 1 ? (
            <Link
              href={candidatesHref({ ...filters, page: filters.page - 1 })}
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
              href={candidatesHref({ ...filters, page: filters.page + 1 })}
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
