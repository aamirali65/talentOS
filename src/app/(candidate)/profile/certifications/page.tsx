import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { CertificationEntryItem } from "@/features/candidate/certifications/components/certification-entry";
import { CertificationForm } from "@/features/candidate/certifications/components/certification-form";
import type { CertificationEntry } from "@/features/candidate/certifications/types";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Certifications — TalentOS",
  description: "The certificates you hold, shown on your candidate profile.",
};

// The page is the user's own rows, so there is nothing to prerender.
export const instant = false;

type Row = {
  id: string;
  name: string;
  issuer: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  credential_url: string | null;
};

export default async function CertificationsPage() {
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile%2Fcertifications");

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
    .from("certifications")
    .select("id, name, issuer, issue_date, expiry_date, credential_url")
    .eq("candidate_profile_id", candidate.id)
    .order("issue_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const entries: CertificationEntry[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    name: row.name,
    issuer: row.issuer,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date,
    credentialUrl: row.credential_url,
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
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            Certifications
          </h1>
          <p className="text-base text-ink-secondary">
            Certificates you earned, most recently issued first.
          </p>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="mb-6 text-base text-ink-secondary">
          Nothing here yet. Add a certificate an employer can check.
        </p>
      ) : (
        <div className="mb-8 flex flex-col gap-4">
          {entries.map((entry) => (
            <CertificationEntryItem key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      <details className="rounded-lg border border-line bg-surface">
        <summary className="px-4 py-3 text-base font-semibold text-brand">
          Add a certification
        </summary>
        <div className="border-t border-line p-4 sm:p-6">
          <CertificationForm instance="new" />
        </div>
      </details>
    </div>
  );
}
