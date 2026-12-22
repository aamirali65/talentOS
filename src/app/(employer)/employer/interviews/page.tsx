import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  InterviewCancelButton,
  InterviewRescheduleForm,
} from "@/features/employer/interviews/components/interview-forms";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Interviews — TalentOS",
  description: "Interviews for applications to your jobs.",
};

export const instant = false;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

const MODE_LABEL: Record<string, string> = {
  video: "Video",
  phone: "Phone",
  onsite: "On site",
};

export default async function InterviewsPage() {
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
  const { data: applications } = jobIds.length
    ? await supabase
        .from("applications")
        .select("id, job_id, candidate_profile_id")
        .in("job_id", jobIds)
    : { data: [] as Array<{ id: string; job_id: string; candidate_profile_id: string }> };
  const applicationIds = (applications ?? []).map((row) => row.id);

  const { data: interviews, error } = applicationIds.length
    ? await supabase
        .from("interviews")
        .select(
          "id, application_id, scheduled_at, duration_minutes, mode, status, location, meeting_url",
        )
        .in("application_id", applicationIds)
        .order("scheduled_at", { ascending: true })
    : {
        data: [] as Array<{
          id: string;
          application_id: string;
          scheduled_at: string;
          duration_minutes: number;
          mode: string;
          status: string;
          location: string | null;
          meeting_url: string | null;
        }>,
        error: null,
      };

  if (error) throw new Error("Could not load interviews.");

  const applicationById = new Map((applications ?? []).map((row) => [row.id, row]));
  const jobTitle = new Map((jobs ?? []).map((job) => [job.id, job.title]));
  const rows = interviews ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Interviews</h1>
        <p className="text-base text-ink-secondary">
          Conversations with candidates who applied to your jobs.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            <p className="text-sm text-ink-secondary">
              No interviews scheduled yet. Open an application to schedule one.
            </p>
            <Link
              href="/employer/jobs"
              className="mt-3 inline-block rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Go to jobs
            </Link>
          </div>
        ) : (
          rows.map((row) => {
            const application = applicationById.get(row.application_id);
            const job = application ? jobTitle.get(application.job_id) : null;
            return (
              <div
                key={row.id}
                className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-raised sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {job ?? "Job"} · {MODE_LABEL[row.mode] ?? row.mode}
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-ink-secondary">
                    {DATE.format(new Date(row.scheduled_at))} · {row.duration_minutes}{" "}
                    minutes
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Candidate {application?.candidate_profile_id.slice(0, 8)} ·{" "}
                    {row.status}
                  </p>
                  {application ? (
                    <Link
                      href={`/employer/jobs/${application.job_id}/applications/${row.application_id}`}
                      className="mt-2 inline-block rounded text-xs font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Open application
                    </Link>
                  ) : null}
                </div>
                {row.status === "scheduled" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <InterviewRescheduleForm interviewId={row.id} />
                    <InterviewCancelButton interviewId={row.id} />
                  </div>
                ) : (
                  <p className="text-sm text-ink-secondary">
                    This interview is {row.status.replace("_", " ")}.
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
