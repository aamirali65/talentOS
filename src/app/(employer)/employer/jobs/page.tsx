import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import {
  normaliseAmount,
  STATUS_LABEL,
  STATUS_TONE,
  type EmployerJobRow,
} from "@/features/employer/jobs/list";
import {
  ARRANGEMENT_LABEL,
  EMPLOYMENT_LABEL,
  formatSalary,
  type EmploymentType,
} from "@/lib/jobs/discovery";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Jobs — TalentOS",
  description: "The jobs published by your company.",
};

// Request-time: every row belongs to the signed-in employer's company.
export const instant = false;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function EmployerJobsPage() {
  await connection();

  // A page can render in parallel with the layout guard, so check the role here.
  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: employer, error: lookupError } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", session.userId)
    .maybeSingle();

  if (lookupError) throw new Error("Could not load your company.");
  const companyId = employer?.company_id ?? null;

  // `jobs_read_public` also lets a signed-in employer see published jobs of
  // other companies. Filter by the caller's own company id — RLS alone does
  // not narrow the list to "your jobs".
  const { data: jobs, error } = companyId
    ? await supabase
        .from("jobs")
        .select(
          "id, title, status, work_arrangement, employment_type, location, salary_min, salary_max, salary_currency, created_at",
        )
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
    : { data: [] as EmployerJobRow[], error: null };

  const rows = (jobs ?? []) as EmployerJobRow[];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Jobs</h1>
          <p className="text-base text-ink-secondary">
            Every job your company has posted, newest first.
          </p>
        </div>
        <Button asChild className="w-fit">
          <Link href="/employer/jobs/new">New job</Link>
        </Button>
      </header>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        {error ? (
          <div className="flex flex-col gap-2 px-5 py-8">
            <p className="text-sm text-ink-secondary">
              The job list could not be read. This is usually temporary.
            </p>
            <Link
              href="/employer/jobs"
              className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Try again
            </Link>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col gap-4 px-5 py-8">
            <p className="text-sm text-ink-secondary">
              No jobs yet. Jobs you create for your company will appear here.
            </p>
            <Button asChild className="w-fit" variant="outline">
              <Link href="/employer/jobs/new">New job</Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full text-left text-sm">
              <caption className="sr-only">
                Your company&apos;s jobs, newest first
              </caption>
              <thead className="bg-sunken text-xs font-medium text-ink-secondary">
                <tr>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Job
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Status
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Location
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Salary
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Added
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const salary = formatSalary(
                    normaliseAmount(row.salary_min),
                    normaliseAmount(row.salary_max),
                    row.salary_currency,
                  );
                  return (
                    <tr key={row.id} className="h-11 border-t border-line">
                      <td className="px-5 font-medium text-ink">
                        <Link
                          href={`/employer/jobs/${row.id}/edit`}
                          aria-label={`Edit ${row.title}`}
                          className="block truncate rounded text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {row.title}
                        </Link>
                        <span className="block truncate text-xs text-ink-secondary">
                          {ARRANGEMENT_LABEL[row.work_arrangement]} ·{" "}
                          {EMPLOYMENT_LABEL[row.employment_type as EmploymentType]}
                        </span>
                      </td>
                      <td className="px-5">
                        <span
                          className={`inline-flex h-5 items-center rounded-full bg-sunken px-2 text-xs font-medium ${STATUS_TONE[row.status]}`}
                        >
                          {STATUS_LABEL[row.status]}
                        </span>
                      </td>
                      <td className="px-5 text-ink-secondary">{row.location ?? "—"}</td>
                      <td className="whitespace-nowrap px-5 text-right font-mono text-xs tabular-nums text-ink-secondary">
                        {salary ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 text-right font-mono text-xs tabular-nums text-ink-muted">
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
    </div>
  );
}
