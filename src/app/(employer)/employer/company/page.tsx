import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CompanyForm } from "@/features/employer/company/components/company-form";
import type { CompanyValues } from "@/features/employer/company/validation";
import { getSessionProfile } from "@/lib/auth/session-profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Company profile — TalentOS",
  description: "The company details candidates read on your jobs.",
};

// A blocking route: the page is the signed-in employer's own row.
export const instant = false;

type CompanyRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website: string | null;
  size: string | null;
  location: string | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
};

const VERIFICATION_LABEL: Record<CompanyRow["verification_status"], string> = {
  unverified: "Not verified",
  pending: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
};

const VERIFICATION_TONE: Record<CompanyRow["verification_status"], string> = {
  unverified: "text-ink-secondary",
  pending: "text-warning",
  verified: "text-positive",
  rejected: "text-negative",
};

export default async function CompanyPage() {
  await connection();

  // A page can render in parallel with the layout guard, so check the role here
  // too instead of relying on the layout to have redirected already.
  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/");

  const supabase = await createServerSupabase();
  const { data: employer, error } = await supabase
    .from("employer_profiles")
    .select(
      "companies(id, name, slug, description, website, size, location, verification_status)",
    )
    .eq("profile_id", session.userId)
    .maybeSingle();

  if (error) throw new Error("Could not load your company.");

  // employer_profiles has a select-own policy, so this is the caller's company
  // or none at all. The signup trigger leaves company_id null until one exists.
  // PostgREST types a joined row as an array without generated database types;
  // accept either shape so the page works with both.
  const joined = employer?.companies as unknown as CompanyRow | CompanyRow[] | null;
  const company = Array.isArray(joined) ? (joined[0] ?? null) : joined;

  const defaults: CompanyValues = {
    name: company?.name ?? "",
    description: company?.description ?? null,
    website: company?.website ?? null,
    size: company?.size ?? null,
    location: company?.location ?? null,
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-8 py-12">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Company profile</h1>
        <p className="text-base text-ink-secondary">
          The details candidates read on jobs published by your company.
        </p>
      </header>

      {company ? (
        <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
          <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-line pb-4">
            <span className="text-sm text-ink-secondary">Verification</span>
            <span
              className={`inline-flex h-5 items-center rounded-full bg-sunken px-2 text-xs font-medium ${VERIFICATION_TONE[company.verification_status]}`}
            >
              {VERIFICATION_LABEL[company.verification_status]}
            </span>
          </div>
          <CompanyForm defaults={defaults} />
        </div>
      ) : (
        <p className="text-sm text-ink-secondary">
          No company is linked to your account yet. Company setup is not available here.
        </p>
      )}
    </div>
  );
}
