import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getTalentMatches } from "@/features/employer/matching/queries";
import { providerNotice } from "@/features/employer/matching/presentation";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { env } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Talent matches — TalentOS",
  description: "Discoverable candidates ranked against one of your jobs.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MatchesPage({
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

  const { matches, skillsAvailable } = await getTalentMatches(id, companyId);
  const notice = matches.length
    ? providerNotice(env.aiProvider, matches[0].result.provider)
    : providerNotice(env.aiProvider, "deterministic");

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Talent matches</h1>
        <p className="text-base text-ink-secondary">
          Discoverable candidates ranked against {job.title}.
        </p>
        <Link
          href={`/employer/jobs/${id}/edit`}
          className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Back to the job
        </Link>
      </header>

      <p className="mb-2 text-sm text-ink-secondary" role="status">
        {notice}
      </p>
      {!skillsAvailable ? (
        <p className="mb-2 text-sm text-ink-secondary">
          Candidate skill data is not available here, so these scores use experience,
          location and work arrangement only.
        </p>
      ) : null}
      <p className="mb-5 text-sm text-ink-muted">
        A score is a suggestion for ordering, not a judgement of a person. It never
        rejects anyone.
      </p>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-raised">
        {matches.length === 0 ? (
          <p className="px-5 py-8 text-sm text-ink-secondary">
            No discoverable candidates are available to rank for this job.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full text-left text-sm">
              <caption className="sr-only">
                Candidate matches, highest score first
              </caption>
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
                    Experience
                  </th>
                  <th scope="col" className="h-9 px-5 text-right font-medium">
                    Score
                  </th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <tr
                    key={match.result.candidateId}
                    className="h-11 border-t border-line"
                  >
                    <td className="px-5 font-mono text-xs text-ink">
                      <Link
                        href={`/employer/jobs/${id}/matches/${match.result.candidateId}`}
                        aria-label={`Explain the match for ${match.result.candidateId.slice(0, 8)}`}
                        className="rounded text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {match.result.candidateId.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="max-w-72 px-5 text-ink-secondary">
                      <span className="block truncate">
                        {match.headline ?? "No headline"}
                      </span>
                    </td>
                    <td className="px-5 text-ink-secondary">
                      {match.location ?? "Not stated"}
                    </td>
                    <td className="px-5 font-mono text-xs tabular-nums text-ink-secondary">
                      {match.yearsExperience === null
                        ? "—"
                        : `${match.yearsExperience} years`}
                    </td>
                    <td className="px-5 text-right font-mono text-sm tabular-nums font-semibold text-ink">
                      {match.result.score}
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
