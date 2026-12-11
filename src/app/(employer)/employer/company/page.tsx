import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CompanyForm } from "@/features/employer/company/components/company-form";
import { VerificationCard } from "@/features/employer/company/components/verification-card";
import {
  firstRow,
  type EmployerVerificationStatus,
} from "@/features/employer/company/verification";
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
  verification_status: EmployerVerificationStatus;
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
  const company = firstRow(joined);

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
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Company profile
        </h1>
        <p className="text-base text-ink-secondary">
          The details candidates read on jobs published by your company.
        </p>
      </header>

      {company ? (
        <>
          <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
            <CompanyForm defaults={defaults} />
          </div>

          <section
            className="mt-8 flex flex-col gap-4"
            aria-labelledby="verification-title"
          >
            <div className="flex flex-col gap-1">
              <h2 id="verification-title" className="text-lg font-semibold text-ink">
                Verification
              </h2>
              <p className="text-sm text-ink-secondary">
                How your company earns a verified badge.
              </p>
            </div>
            <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
              <VerificationCard status={company.verification_status} />
            </div>
          </section>
        </>
      ) : (
        <p className="text-sm text-ink-secondary">
          No company is linked to your account yet. Company setup is not available here.
        </p>
      )}
    </div>
  );
}
