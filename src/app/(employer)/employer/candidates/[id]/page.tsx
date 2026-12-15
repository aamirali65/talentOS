import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { SaveCandidateForm } from "@/features/employer/discovery/components/save-candidate-form";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { ARRANGEMENT_LABEL, type WorkArrangement } from "@/lib/jobs/discovery";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Candidate profile — TalentOS",
  description: "The fields a candidate has made discoverable.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function CandidateProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: candidate, error } = await supabase
    .from("candidate_directory")
    .select(
      "candidate_profile_id, headline, summary, location, country, years_experience, preferred_work_arrangement, profile_completion, updated_at",
    )
    .eq("candidate_profile_id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load the candidate.");

  const { data: employer } = await supabase
    .from("employer_profiles")
    .select("id")
    .eq("profile_id", session.userId)
    .maybeSingle();
  const { data: savedRow } = employer?.id
    ? await supabase
        .from("saved_candidates")
        .select("candidate_profile_id")
        .eq("employer_profile_id", employer.id)
        .eq("candidate_profile_id", id)
        .maybeSingle()
    : { data: null };

  // The view only returns discoverable, active candidates. A missing row is a
  // visibility decision, not a missing record to be fetched another way.
  if (!candidate) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Candidate profile
        </h1>
        <p className="text-base text-ink-secondary">
          The details this candidate has chosen to make discoverable.
        </p>
        <Link
          href="/employer/candidates"
          className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Back to candidates
        </Link>
      </header>

      <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
        <dl className="grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-sm text-ink-secondary">Headline</dt>
            <dd className="mt-1 text-base text-ink">
              {candidate.headline ?? "Not provided"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-secondary">Location</dt>
            <dd className="mt-1 text-sm text-ink">
              {[candidate.location, candidate.country].filter(Boolean).join(", ") ||
                "Not provided"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-secondary">Experience</dt>
            <dd className="mt-1 font-mono text-xs tabular-nums text-ink">
              {candidate.years_experience === null
                ? "Not provided"
                : `${Number(candidate.years_experience)} years`}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-secondary">Work arrangement</dt>
            <dd className="mt-1 text-sm text-ink">
              {candidate.preferred_work_arrangement
                ? ARRANGEMENT_LABEL[
                    candidate.preferred_work_arrangement as WorkArrangement
                  ]
                : "No preference"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-secondary">Profile completeness</dt>
            <dd className="mt-1 font-mono text-xs tabular-nums text-ink">
              {candidate.profile_completion}%
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-ink-secondary">Summary</dt>
            <dd className="mt-2 whitespace-pre-wrap text-sm text-ink-secondary">
              {candidate.summary?.trim() || "No summary was provided."}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs text-ink-muted">
            Updated {DATE.format(new Date(candidate.updated_at))}
          </p>
          <SaveCandidateForm candidateId={id} saved={Boolean(savedRow)} />
        </div>
      </div>

      <p className="mt-4 text-sm text-ink-muted">
        Contact details are shown only after a candidate applies to one of your jobs.
      </p>
    </div>
  );
}
