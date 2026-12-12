import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SaveCandidateForm } from "@/features/employer/discovery/components/save-candidate-form";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Saved candidates — TalentOS",
  description: "Candidates you have kept for later review.",
};

export const instant = false;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function SavedCandidatesPage() {
  await connection();

  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: employer, error: companyError } = await supabase
    .from("employer_profiles")
    .select("id")
    .eq("profile_id", session.userId)
    .maybeSingle();
  if (companyError) throw new Error("Could not load your employer profile.");

  const employerProfileId = employer?.id ?? null;
  const { data: saved, error } = employerProfileId
    ? await supabase
        .from("saved_candidates")
        .select("candidate_profile_id, created_at")
        .eq("employer_profile_id", employerProfileId)
        .order("created_at", { ascending: false })
    : {
        data: [] as Array<{ candidate_profile_id: string; created_at: string }>,
        error: null,
      };
  if (error) throw new Error("Could not load your saved candidates.");

  const ids = (saved ?? []).map((row) => row.candidate_profile_id);
  const { data: visible } = ids.length
    ? await supabase
        .from("candidate_directory")
        .select("candidate_profile_id, headline, location")
        .in("candidate_profile_id", ids)
    : {
        data: [] as Array<{
          candidate_profile_id: string;
          headline: string | null;
          location: string | null;
        }>,
      };
  const byId = new Map((visible ?? []).map((row) => [row.candidate_profile_id, row]));

  const rows = (saved ?? []).filter((row) => byId.has(row.candidate_profile_id));

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Saved candidates
        </h1>
        <p className="text-base text-ink-secondary">
          People you have kept for later review, while they remain discoverable.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            <p className="text-sm text-ink-secondary">
              No saved candidates yet. Save someone from their profile to find them here.
            </p>
            <Link
              href="/employer/candidates"
              className="mt-3 inline-block rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Browse candidates
            </Link>
          </div>
        ) : (
          rows.map((row) => {
            const candidate = byId.get(row.candidate_profile_id);
            return (
              <div
                key={row.candidate_profile_id}
                className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-raised sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    href={`/employer/candidates/${row.candidate_profile_id}`}
                    className="rounded text-sm font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {candidate?.headline?.trim() || row.candidate_profile_id.slice(0, 8)}
                  </Link>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    Saved {DATE.format(new Date(row.created_at))}
                  </p>
                </div>
                <SaveCandidateForm candidateId={row.candidate_profile_id} saved />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
