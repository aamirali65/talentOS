import type { Metadata } from "next";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { roleLabelFor } from "@/lib/auth/role-home";
import type { UserRole } from "@/types";

export const metadata: Metadata = {
  title: "Administration — TalentOS",
  description: "Platform overview: accounts, companies, jobs and applications.",
};

// Request-time: every figure is a live count.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";

export default async function AdminDashboardPage() {
  await connection();
  const supabase = await createServerSupabase();

  const results = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("candidate_profiles").select("id", { count: "exact", head: true }),
    supabase.from("employer_profiles").select("id", { count: "exact", head: true }),
    supabase.from("companies").select("id", { count: "exact", head: true }),
    supabase.from("jobs").select("id", { count: "exact", head: true }),
    supabase.from("applications").select("id", { count: "exact", head: true }),
  ]);

  const [users, candidates, employers, companies, jobs, applications] = results.map(
    (result) => result.count ?? 0,
  );

  const { data: recent } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false })
    .limit(6);

  const figures = [
    { label: "Users", value: users },
    { label: "Candidates", value: candidates },
    { label: "Employers", value: employers },
    { label: "Companies", value: companies },
    { label: "Jobs", value: jobs },
    { label: "Applications", value: applications },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Administration</h1>
        <p className="text-base text-ink-secondary">
          Live figures from the database. Nothing on this page is a placeholder.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.label} className={CARD}>
            <p className="text-xs font-medium tracking-wide text-ink-muted uppercase">
              {figure.label}
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-ink">
              {figure.value}
            </p>
          </div>
        ))}
      </div>

      <section className={`${CARD} mt-5`} aria-labelledby="recent-title">
        <h2 id="recent-title" className="text-lg font-semibold text-ink">
          Recent accounts
        </h2>

        {recent && recent.length > 0 ? (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-md border border-line">
            {recent.map((account) => (
              <li
                key={account.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">
                    {account.full_name ?? account.email ?? "Unnamed account"}
                  </span>
                  <span className="block truncate text-xs text-ink-muted">
                    {account.email}
                  </span>
                </span>
                <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-medium text-ink-secondary">
                  {roleLabelFor(account.role as UserRole)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-secondary">No accounts yet.</p>
        )}
      </section>

      <p className="mt-6 text-sm text-ink-muted">
        User management, company verification, job moderation, reports and audit logs are
        the next sections of this panel.
      </p>
    </div>
  );
}
