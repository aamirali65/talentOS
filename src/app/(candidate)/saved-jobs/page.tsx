import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { SavedJobRow } from "@/features/candidate/saved-jobs/components/saved-job-row";
import { listMySavedJobs } from "@/features/candidate/saved-jobs/queries";
import { pickSavedJob } from "@/features/candidate/saved-jobs/rows";
import { getCandidateSession } from "@/features/candidate/session";

export const metadata: Metadata = {
  title: "Saved jobs — TalentOS",
  description: "The jobs you kept to look at again.",
};

// The page is the caller's own rows, so there is nothing to prerender.
export const instant = false;

export default async function SavedJobsPage() {
  await connection();

  const context = await getCandidateSession();
  if (!context) redirect("/login?next=%2Fsaved-jobs");

  const rows = await listMySavedJobs();

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Saved jobs</h1>
        <p className="text-base text-ink-secondary">
          The jobs you kept, most recently saved first.
        </p>
      </header>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface p-6 text-center shadow-raised">
          <p className="text-base text-ink-secondary">You have not saved any jobs yet.</p>
          <Link
            href="/jobs"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Browse open jobs
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((row) => (
            <SavedJobRow
              key={row.job_id}
              jobId={row.job_id}
              job={pickSavedJob(row.job)}
              savedAt={row.created_at}
            />
          ))}
        </div>
      )}
    </div>
  );
}
