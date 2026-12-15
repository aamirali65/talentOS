import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getMatchForCandidate } from "@/features/employer/matching/queries";
import {
  CRITERION_LABEL,
  providerNotice,
} from "@/features/employer/matching/presentation";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { env } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Match explanation — TalentOS",
  description: "How a candidate's match score was produced.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export default async function MatchExplanationPage({
  params,
}: {
  params: Promise<{ id: string; candidateId: string }>;
}) {
  await connection();
  const { id, candidateId } = await params;
  if (!UUID.test(id) || !UUID.test(candidateId)) notFound();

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

  const found = await getMatchForCandidate(id, companyId, candidateId);
  if (!found) notFound();
  const { match, skillsAvailable } = found;
  const result = match.result;

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Match explanation
        </h1>
        <p className="text-base text-ink-secondary">
          How {candidateId.slice(0, 8)} was scored against {job.title}.
        </p>
        <Link
          href={`/employer/jobs/${id}/matches`}
          className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Back to talent matches
        </Link>
      </header>

      <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
        <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="text-sm text-ink-secondary">Suggested match</p>
            <p className="mt-1 text-sm text-ink-muted">
              A suggestion for ordering, not a judgement of a person.
            </p>
          </div>
          <p className="font-mono text-3xl font-semibold tabular-nums text-ink">
            {result.score}
          </p>
        </div>

        <p className="mt-4 text-sm text-ink-secondary" role="status">
          {providerNotice(env.aiProvider, result.provider)}
        </p>
        {!skillsAvailable ? (
          <p className="mt-2 text-sm text-ink-secondary">
            Candidate skill data is not available here, so skill criteria are excluded
            from the score.
          </p>
        ) : null}

        <dl className="mt-6 flex flex-col divide-y divide-line">
          {result.breakdown.map((entry) => (
            <div key={entry.criterion} className="flex flex-col gap-1 py-4 first:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-sm font-medium text-ink">
                  {CRITERION_LABEL[entry.criterion]}
                </dt>
                <dd className="font-mono text-xs tabular-nums text-ink-secondary">
                  {Math.round(entry.weight * 100)}% of score ·{" "}
                  {Math.round(entry.contribution * 100)} points
                </dd>
              </div>
              <p className="text-sm text-ink-secondary">{entry.explanation}</p>
            </div>
          ))}
        </dl>

        <p className="mt-4 border-t border-line pt-4 font-mono text-xs text-ink-muted">
          {result.algorithmVersion} · {DATE.format(new Date(result.computedAt))} ·{" "}
          {result.provider}
        </p>
      </div>
    </div>
  );
}
