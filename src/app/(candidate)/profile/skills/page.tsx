import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { SkillEntryItem } from "@/features/candidate/skills/components/skill-entry";
import { SkillForm } from "@/features/candidate/skills/components/skill-form";
import {
  groupEntries,
  normaliseSkillRows,
  type CandidateSkillRow,
  type CatalogueSkill,
} from "@/features/candidate/skills/rows";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Skills — TalentOS",
  description: "The skills you bring, and how well you know each one.",
};

// The page is the user's own rows, so there is nothing to prerender.
export const instant = false;

export default async function SkillsPage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile%2Fskills");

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

  const [{ data: rows }, { data: catalogue }] = await Promise.all([
    supabase
      .from("candidate_skills")
      .select(
        "id, skill_id, proficiency, years_experience, skill:skills(id, name, category)",
      )
      .eq("candidate_profile_id", candidate.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("skills")
      .select("id, name, category")
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const entries = normaliseSkillRows((rows ?? []) as CandidateSkillRow[]);
  const groups = groupEntries(entries);
  const skills = (catalogue ?? []) as CatalogueSkill[];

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
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Skills</h1>
          <p className="text-base text-ink-secondary">
            The skills you bring, grouped by area. Five or more completes this section.
          </p>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="mb-6 text-base text-ink-secondary">
          Nothing here yet. Add the skills you use at work.
        </p>
      ) : (
        <div className="mb-8 flex flex-col gap-6">
          {groups.map((group) => (
            <section key={group.category} aria-labelledby={`cat-${group.category}`}>
              <h2
                id={`cat-${group.category}`}
                className="mb-2 text-sm font-semibold text-ink-secondary"
              >
                {group.category}
              </h2>
              <div className="flex flex-col gap-3">
                {group.entries.map((entry) => (
                  <SkillEntryItem key={entry.id} entry={entry} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <details className="rounded-lg border border-line bg-surface">
        <summary className="px-4 py-3 text-base font-semibold text-brand">
          Add a skill
        </summary>
        <div className="border-t border-line p-4 sm:p-6">
          <SkillForm instance="new" catalogue={skills} />
        </div>
      </details>
    </div>
  );
}
