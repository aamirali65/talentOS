import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ApplicationStatusControl } from "@/features/employer/applications/components/application-status-control";
import { InterviewScheduleForm } from "@/features/employer/interviews/components/interview-forms";
import {
  STATUS_LABEL,
  type ApplicationStatus,
} from "@/features/employer/applications/list";
import { ARRANGEMENT_LABEL, type WorkArrangement } from "@/lib/jobs/discovery";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Applicant — TalentOS",
  description: "One application to one of your jobs.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function ApplicantPage({
  params,
}: {
  // The folder is [id], like every other job route in this group: Next refuses
  // two different slug names at the same level, and [jobId] next to
  // [id]/applications stopped next dev from booting at all.
  params: Promise<{ id: string; applicationId: string }>;
}) {
  await connection();
  const { id: jobId, applicationId } = await params;
  if (!UUID.test(jobId) || !UUID.test(applicationId)) notFound();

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
        .eq("id", jobId)
        .eq("company_id", companyId)
        .maybeSingle()
    : { data: null, error: null };
  if (jobError) throw new Error("Could not load the job.");
  if (!job) notFound();

  // RLS already limits applications to the caller's own jobs; the explicit job
  // filter keeps that rule visible in the query as well.
  const { data: application, error: applicationError } = await supabase
    .from("applications")
    .select(
      "id, candidate_profile_id, status, cover_letter, submitted_at, updated_at, resume_id",
    )
    .eq("id", applicationId)
    .eq("job_id", jobId)
    .maybeSingle();
  if (applicationError) throw new Error("Could not load the application.");
  if (!application) notFound();

  // The directory is the only general candidate profile an employer may read,
  // and it hides candidates who turned discoverability off. An applicant who
  // is not discoverable still has an application and contact details, but no
  // general profile here.
  const [{ data: directoryRow }, { data: contact, error: contactError }] =
    await Promise.all([
      supabase
        .from("candidate_directory")
        .select(
          "headline, summary, location, country, years_experience, preferred_work_arrangement, profile_completion",
        )
        .eq("candidate_profile_id", application.candidate_profile_id)
        .maybeSingle(),
      supabase.rpc("candidate_contact", {
        p_candidate_profile_id: application.candidate_profile_id,
      }),
    ]);
  if (contactError) throw new Error("Could not load contact details.");

  const contactRow = Array.isArray(contact) ? (contact[0] ?? null) : contact;
  const status = application.status as ApplicationStatus;

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Applicant</h1>
        <p className="text-base text-ink-secondary">An application to {job.title}.</p>
        <Link
          href={`/employer/jobs/${jobId}/applications`}
          className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Back to applications
        </Link>
      </header>

      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-4" aria-labelledby="application-title">
          <div className="flex flex-col gap-1">
            <h2 id="application-title" className="text-lg font-semibold text-ink">
              Application
            </h2>
            <p className="text-sm text-ink-secondary">What the candidate sent you.</p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-ink-secondary">Status</dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {STATUS_LABEL[status]}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-secondary">Submitted</dt>
                <dd className="mt-1 font-mono text-xs tabular-nums text-ink">
                  {DATE.format(new Date(application.submitted_at))}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-secondary">Email</dt>
                <dd className="mt-1 text-sm text-ink">
                  {contactRow?.email ?? "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-secondary">Phone</dt>
                <dd className="mt-1 text-sm text-ink">
                  {contactRow?.phone ?? "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-secondary">Resume</dt>
                <dd className="mt-1 text-sm text-ink">
                  {application.resume_id ? "Provided" : "Not provided"}
                </dd>
              </div>
            </dl>
            <div className="mt-6 border-t border-line pt-4">
              <h3 className="text-sm font-medium text-ink">Cover letter</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-ink-secondary">
                {application.cover_letter?.trim() || "No cover letter was included."}
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="pipeline-title">
          <div className="flex flex-col gap-1">
            <h2 id="pipeline-title" className="text-lg font-semibold text-ink">
              Pipeline
            </h2>
            <p className="text-sm text-ink-secondary">
              One step at a time. Final states cannot be changed.
            </p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            <ApplicationStatusControl
              jobId={jobId}
              applicationId={applicationId}
              status={status}
            />
          </div>
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="interview-title">
          <div className="flex flex-col gap-1">
            <h2 id="interview-title" className="text-lg font-semibold text-ink">
              Interview
            </h2>
            <p className="text-sm text-ink-secondary">
              Schedule a conversation with this candidate.
            </p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            <InterviewScheduleForm applicationId={applicationId} />
          </div>
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="profile-title">
          <div className="flex flex-col gap-1">
            <h2 id="profile-title" className="text-lg font-semibold text-ink">
              Profile
            </h2>
            <p className="text-sm text-ink-secondary">
              Only what a candidate has made discoverable.
            </p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            {directoryRow ? (
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm text-ink-secondary">Headline</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {directoryRow.headline ?? "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-secondary">Location</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {[directoryRow.location, directoryRow.country]
                      .filter(Boolean)
                      .join(", ") || "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-secondary">Experience</dt>
                  <dd className="mt-1 font-mono text-xs tabular-nums text-ink">
                    {directoryRow.years_experience === null
                      ? "Not provided"
                      : `${Number(directoryRow.years_experience)} years`}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-secondary">Work arrangement</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {directoryRow.preferred_work_arrangement
                      ? ARRANGEMENT_LABEL[
                          directoryRow.preferred_work_arrangement as WorkArrangement
                        ]
                      : "No preference"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sm text-ink-secondary">Summary</dt>
                  <dd className="mt-2 whitespace-pre-wrap text-sm text-ink-secondary">
                    {directoryRow.summary?.trim() || "No summary was provided."}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-ink-secondary">
                This candidate is not discoverable, so their general profile is hidden.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
