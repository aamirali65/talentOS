import type { Metadata } from "next";
import { connection } from "next/server";
import {
  ReferenceSection,
  type ReferenceItem,
} from "@/features/admin/components/reference-section";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Catalogue — TalentOS",
  description: "The industries, job categories and skills the platform draws on.",
};

// Request-time: every row and usage figure is read per request.
export const instant = false;

type IndustryRow = { id: string; name: string; slug: string };
type SkillRow = { id: string; name: string; category: string | null };

function tally(ids: Array<string | null>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const id of ids) {
    if (!id) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

function addCounts(target: Map<string, number>, source: Map<string, number>): void {
  for (const [id, count] of source) {
    target.set(id, (target.get(id) ?? 0) + count);
  }
}

export default async function AdminCataloguePage() {
  await connection();
  const supabase = await createServerSupabase();

  const [
    industriesResult,
    categoriesResult,
    skillsResult,
    companiesResult,
    jobsResult,
    candidateSkillsResult,
    jobSkillsResult,
  ] = await Promise.all([
    supabase.from("industries").select("id, name, slug"),
    supabase.from("job_categories").select("id, name, slug"),
    supabase.from("skills").select("id, name, category"),
    // Only the foreign key is read: enough to count usage, nothing personal.
    supabase.from("companies").select("industry_id"),
    supabase.from("jobs").select("category_id"),
    supabase.from("candidate_skills").select("skill_id"),
    supabase.from("job_skills").select("skill_id"),
  ]);

  const industries = (industriesResult.data ?? []) as IndustryRow[];
  const categories = (categoriesResult.data ?? []) as IndustryRow[];
  const skills = (skillsResult.data ?? []) as SkillRow[];

  const industryUse = tally(
    ((companiesResult.data ?? []) as Array<{ industry_id: string | null }>).map(
      (row) => row.industry_id,
    ),
  );
  const categoryUse = tally(
    ((jobsResult.data ?? []) as Array<{ category_id: string | null }>).map(
      (row) => row.category_id,
    ),
  );
  const skillUse = new Map<string, number>();
  addCounts(
    skillUse,
    tally(
      ((candidateSkillsResult.data ?? []) as Array<{ skill_id: string }>).map(
        (row) => row.skill_id,
      ),
    ),
  );
  addCounts(
    skillUse,
    tally(
      ((jobSkillsResult.data ?? []) as Array<{ skill_id: string }>).map(
        (row) => row.skill_id,
      ),
    ),
  );

  const toItems = (rows: IndustryRow[], use: Map<string, number>): ReferenceItem[] =>
    [...rows]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        category: null,
        usedBy: use.get(row.id) ?? 0,
      }));

  const skillItems: ReferenceItem[] = [...skills]
    .sort(
      (a, b) =>
        (a.category ?? "").localeCompare(b.category ?? "") ||
        a.name.localeCompare(b.name),
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      slug: null,
      category: row.category,
      usedBy: skillUse.get(row.id) ?? 0,
    }));

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Catalogue</h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          The reference data jobs and profiles are built from. An entry that is already in
          use stays put until those references are removed, so a delete cannot silently
          strip a profile or a job.
        </p>
      </header>

      <div className="flex flex-col gap-5">
        <ReferenceSection
          kind="industry"
          title="Industries"
          description="Company industries. Add one here when a company cannot find the right match."
          items={toItems(industries, industryUse)}
          showSlug
          showCategory={false}
        />

        <ReferenceSection
          kind="job_category"
          title="Job categories"
          description="The category a job is posted under. Used by the job form and the public board."
          items={toItems(categories, categoryUse)}
          showSlug
          showCategory={false}
        />

        <ReferenceSection
          kind="skill"
          title="Skills"
          description="The skill catalogue candidates pick from. A category groups skills in the picker; it is optional."
          items={skillItems}
          showSlug={false}
          showCategory
        />
      </div>
    </div>
  );
}
