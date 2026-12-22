import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  STATUS_LABEL,
  type ApplicationStatus,
} from "@/features/employer/applications/list";
import { SHORTLIST_STATUSES } from "@/features/employer/applications/shortlist";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Shortlist — TalentOS",
  description: "Candidates your company is actively considering.",
};

export const instant = false;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function ShortlistPage() {
  await connection();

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
  const { data: jobs, error: jobsError } = companyId
    ? await supabase.from("jobs").select("id, title").eq("company_id", companyId)
    : { data: [] as Array<{ id: string; title: string }>, error: null };
  if (jobsError) throw new Error("Could not load your jobs.");

  const jobIds = (jobs ?? []).map((job) => job.id);
  const { data: applications, error } = jobIds.length
    ? await supabase
        .from("applications")
        .select("id, job_id, candidate_profile_id, status, submitted_at, updated_at")
        .in("job_id", jobIds)
        .in("status", [...SHORTLIST_STATUSES])
        .order("updated_at", { ascending: false })
    : {
        data: [] as Array<{
          id: string;
          job_id: string;
          candidate_profile_id: string;
          status: string;
          submitted_at: string;
          updated_at: string;
        }>,
        error: null,
      };

  if (error) throw new Error("Could not load the shortlist.");

  const jobTitle = new Map((jobs ?? []).map((job) => [job.id, job.title]));
  const rows = applications ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Shortlist</h1>
        <p className="text-base text-ink-secondary">
          Candidates your company is actively considering, across your jobs.
        </p>
      </header>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        {rows.length === 0 ? (
          <p className="px-5 py-8 text-sm text-ink-secondary">
            No one is on the shortlist yet. Candidates appear here once they reach an
            interview stage.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full text-left text-sm">
              <caption className="sr-only">
                Shortlisted applications, most recently updated first
              </caption>
              <thead className="bg-sunken text-xs font-medium text-ink-secondary">
                <tr>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Job
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Candidate
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Stage
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="h-11 border-t border-line">
                    <td className="max-w-64 px-5">
                      <span className="block truncate text-ink">
                        {jobTitle.get(row.job_id) ?? "Job"}
                      </span>
                    </td>
                    <td className="px-5 font-mono text-xs text-ink">
                      <Link
                        href={`/employer/jobs/${row.job_id}/applications/${row.id}`}
                        aria-label={`View application from ${row.candidate_profile_id.slice(0, 8)}`}
                        className="rounded text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {row.candidate_profile_id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-5 text-ink-secondary">
                      {STATUS_LABEL[row.status as ApplicationStatus]}
                    </td>
                    <td className="whitespace-nowrap px-5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {DATE.format(new Date(row.updated_at))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
