import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { JobSkillsForm } from "@/features/employer/jobs/components/job-skills-form";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Job skills — TalentOS",
  description: "Required and preferred skills for one of your jobs.",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function JobSkillsPage({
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

  const [
    { data: catalogue, error: catalogueError },
    { data: current, error: currentError },
  ] = await Promise.all([
    supabase
      .from("skills")
      .select("id, name, category")
      .order("name", { ascending: true }),
    supabase.from("job_skills").select("skill_id, is_required").eq("job_id", id),
  ]);
  if (catalogueError) throw new Error("Could not load the skills catalogue.");
  if (currentError) throw new Error("Could not load the job's skills.");

  const initial: Record<string, "required" | "preferred"> = {};
  for (const row of current ?? []) {
    initial[row.skill_id as string] = row.is_required ? "required" : "preferred";
  }

  const skills = (catalogue ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    category: (row.category as string | null) ?? null,
  }));

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Job skills</h1>
        <p className="text-base text-ink-secondary">
          Required and preferred skills for {job.title}.
        </p>
        <Link
          href={`/employer/jobs/${id}/edit`}
          className="w-fit rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Back to the job
        </Link>
      </header>

      <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
        <JobSkillsForm jobId={id} skills={skills} initial={initial} />
      </div>
    </div>
  );
}
