import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { ProjectEntryItem } from "@/features/candidate/projects/components/project-entry";
import { ProjectForm } from "@/features/candidate/projects/components/project-form";
import type { ProjectEntry } from "@/features/candidate/projects/types";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Projects — TalentOS",
  description: "The work you built, shown on your candidate profile.",
};

// The page is the user's own rows, so there is nothing to prerender.
export const instant = false;

type Row = {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  start_date: string | null;
  end_date: string | null;
};

export default async function ProjectsPage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile%2Fprojects");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  // Pages and layouts render in parallel, so this page can run before the
  // layout redirects a non-candidate away. Decide by role rather than throwing.
  if (!profile) throw new Error("Could not load your profile.");
  if (profile.role !== "candidate") redirect("/");

  const { data: candidate } = await supabase
    .from("candidate_profiles")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!candidate) throw new Error("Could not load your profile.");

  const { data } = await supabase
    .from("projects")
    .select("id, name, description, url, start_date, end_date")
    .eq("candidate_profile_id", candidate.id)
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const entries: ProjectEntry[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    url: row.url,
    startDate: row.start_date,
    endDate: row.end_date,
  }));

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-3">
        <Link
          href="/profile"
          className="flex w-fit items-center gap-1.5 text-sm text-ink-secondary underline-offset-4 hover:text-ink hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Profile
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Projects</h1>
          <p className="text-base text-ink-secondary">
            Work you built that a CV line cannot show, most recent first.
          </p>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="mb-6 text-base text-ink-secondary">
          Nothing here yet. Add a project you would want an employer to open.
        </p>
      ) : (
        <div className="mb-8 flex flex-col gap-4">
          {entries.map((entry) => (
            <ProjectEntryItem key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      <details className="rounded-lg border border-line bg-surface">
        <summary className="px-4 py-3 text-base font-semibold text-brand">
          Add a project
        </summary>
        <div className="border-t border-line p-4 sm:p-6">
          <ProjectForm instance="new" />
        </div>
      </details>
    </div>
  );
}
