import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ApplicationRow,
  NoApplications,
  type ApplicationRowView,
} from "@/features/candidate/applications/components/application-row";
import { getCandidateSession } from "@/features/candidate/session";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Applications — TalentOS",
  description: "The jobs you applied to and where each application stands.",
};

// The page is the caller's own rows, so there is nothing to prerender.
export const instant = false;

type CompanyName = { name: string };
type JobCarrier =
  | {
      id: string;
      title: string;
      company: CompanyName | CompanyName[] | null;
    }
  | { id: string; title: string; company: CompanyName | CompanyName[] | null }[]
  | null;

/** PostgREST embeds return arrays even for to-one relations, so accept either. */
function pickCompany(company: CompanyName | CompanyName[] | null): string | null {
  if (Array.isArray(company)) return company[0]?.name ?? null;
  return company?.name ?? null;
}

function pickJob(job: JobCarrier): {
  id: string;
  title: string;
  companyName: string | null;
} | null {
  if (Array.isArray(job)) {
    const first = job[0];
    if (!first) return null;
    return { id: first.id, title: first.title, companyName: pickCompany(first.company) };
  }
  if (!job) return null;
  return { id: job.id, title: job.title, companyName: pickCompany(job.company) };
}

export default async function ApplicationsPage() {
  await connection();

  const context = await getCandidateSession();
  if (!context) redirect("/login?next=%2Fapplications");
  const { candidateId } = context;

  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("applications")
    .select("id, status, submitted_at, job:jobs(id, title, company:companies(name))")
    .eq("candidate_profile_id", candidateId)
    .order("submitted_at", { ascending: false });

  const rows = (
    (data ?? []) as {
      id: string;
      status: string;
      submitted_at: string;
      job: JobCarrier;
    }[]
  ).map((row): ApplicationRowView => {
    const job = pickJob(row.job);
    return {
      id: row.id,
      jobId: job?.id ?? "",
      jobTitle: job?.title ?? "This job is no longer listed",
      companyName: job?.companyName ?? null,
      status: row.status,
      submittedAt: row.submitted_at,
    };
  });

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Applications</h1>
        <p className="text-base text-ink-secondary">
          The jobs you applied to, most recent first, with where each one stands.
        </p>
      </header>

      {rows.length === 0 ? (
        <NoApplications />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((row) => (
            <ApplicationRow key={row.id} application={row} />
          ))}
        </div>
      )}
    </div>
  );
}
