import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { CvManager } from "@/features/candidate/cv/components/cv-manager";
import { CvVersionList } from "@/features/candidate/cv/components/cv-version-list";
import { getCvVersions, getLatestCvAnalysis } from "@/features/candidate/cv/queries";
import { isAiConfigured } from "@/lib/ai/provider";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "CV — TalentOS",
  description: "Upload a CV and turn it into profile sections you review first.",
};

// Request-time: the page reads the caller's own CV rows.
export const instant = false;

export default async function CvPage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile%2Fcv");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) throw new Error("Could not load your account.");
  if (profile.role !== "candidate") redirect("/");

  const [analysis, versions] = await Promise.all([
    getLatestCvAnalysis(),
    getCvVersions(),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <Link
        href="/profile"
        className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm text-ink-secondary underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to profile
      </Link>

      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">CV</h1>
        <p className="text-base text-ink-secondary">
          Upload a CV and we read it into a draft. You choose what goes on your profile.
        </p>
      </header>

      <CvManager initial={analysis} aiEnabled={isAiConfigured()} />

      {versions.length > 0 ? (
        <div className="mt-8">
          <CvVersionList versions={versions} />
        </div>
      ) : null}
    </div>
  );
}
