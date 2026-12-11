import type { Metadata } from "next";
import { connection } from "next/server";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { ARRANGEMENT_LABEL, type WorkArrangement } from "@/lib/jobs/discovery";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard — TalentOS",
  description: "The jobs and hiring activity for your company.",
};

// Request-time: every figure on this page comes from the signed-in employer's rows.
export const instant = false;

type JobRow = {
  id: string;
  title: string;
  status: "draft" | "published" | "closed" | "archived";
  work_arrangement: WorkArrangement;
  location: string | null;
  created_at: string;
};

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// Meaning comes from the word and a semantic text tone; the pill itself stays
// neutral, so no colour is used decoratively and no new token is invented.
const STATUS_TONE: Record<JobRow["status"], string> = {
  draft: "text-ink-secondary",
  published: "text-positive",
  closed: "text-warning",
  archived: "text-ink-muted",
};

export default async function EmployerDashboardPage() {
  await connection();

  const session = await getSessionProfile();
  const supabase = await createServerSupabase();

  // employer_profiles has a select-own policy, so this cannot read another
  // employer's company. Without a company there are no jobs to list.
  const { data: employerProfile, error: profileError } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", session?.userId ?? "")
    .maybeSingle();
  if (profileError) throw new Error("Could not load your company.");

  const companyId = employerProfile?.company_id ?? null;
  const { data: jobs, error: jobsError } = companyId
    ? await supabase
        .from("jobs")
        .select("id, title, status, work_arrangement, location, created_at")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
    : { data: [] as JobRow[], error: null };
  if (jobsError) throw new Error("Could not load your jobs.");

  const rows = (jobs ?? []) as JobRow[];
  const published = rows.filter((row) => row.status === "published").length;
  const drafts = rows.filter((row) => row.status === "draft").length;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Dashboard</h1>
        <p className="text-base text-ink-secondary">
          {session?.companyName
            ? `Jobs and hiring activity for ${session.companyName}.`
            : "Your jobs and hiring activity."}
        </p>
      </header>

      <section
        className="border-l-2 border-line pl-4"
        aria-labelledby="jobs-summary-title"
      >
        <p className="font-mono text-xs text-ink-muted">01</p>
        <h2 id="jobs-summary-title" className="mt-2 text-2xl font-semibold text-ink">
          Your jobs
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          <span className="font-mono tabular-nums text-ink">{rows.length}</span> total ·{" "}
          <span className="font-mono tabular-nums text-ink">{published}</span> published ·{" "}
          <span className="font-mono tabular-nums text-ink">{drafts}</span> drafts
        </p>

        <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
          {rows.length === 0 ? (
            <p className="px-5 py-8 text-sm text-ink-secondary">
              No jobs yet. Jobs you create for your company will appear here.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-sunken text-xs font-medium text-ink-secondary">
                <tr>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Job
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Status
                  </th>
                  <th scope="col" className="h-9 px-5 font-medium">
                    Arrangement
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Added
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="h-11 border-t border-line">
                    <td className="px-5 font-medium text-ink">
                      <span className="block truncate">{row.title}</span>
                      {row.location ? (
                        <span className="block truncate text-xs text-ink-muted">
                          {row.location}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5">
                      <span
                        className={`inline-flex h-5 items-center rounded-full bg-sunken px-2 text-xs font-medium ${STATUS_TONE[row.status]}`}
                      >
                        {row.status[0].toUpperCase() + row.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-5 text-ink-secondary">
                      {ARRANGEMENT_LABEL[row.work_arrangement]}
                    </td>
                    <td className="whitespace-nowrap px-5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {DATE.format(new Date(row.created_at))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
