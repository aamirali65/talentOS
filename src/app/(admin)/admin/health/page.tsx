import type { Metadata } from "next";
import { connection } from "next/server";
import { ALGORITHM_VERSION } from "@/lib/matching/score";
import { env } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "System health — TalentOS",
  description: "Live configuration and queue figures for the platform.",
};

// Request-time: every figure is a live count and every check runs per request.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";
const ROW = "flex items-baseline justify-between gap-4 py-2.5 text-sm";

/** The Supabase project host, never the key: safe to print on an admin page. */
function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "not a valid URL";
  }
}

type Figure = { label: string; value: number | null };

type CountResult = { count: number | null; error: unknown };

function valueOf(result: CountResult): number | null {
  return result.error ? null : (result.count ?? 0);
}

function Pill({ tone, children }: { tone: "ok" | "warn" | "unknown"; children: string }) {
  const classes =
    tone === "ok"
      ? "bg-positive/10 text-positive"
      : tone === "warn"
        ? "bg-negative/10 text-negative"
        : "bg-sunken text-ink-secondary";

  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${classes}`}
    >
      {children}
    </span>
  );
}

export default async function AdminHealthPage() {
  await connection();
  const supabase = await createServerSupabase();

  const since = new Date(new Date().getTime() - 24 * 60 * 60 * 1000).toISOString();

  const [profiles, suspended, openReports, pendingCompanies, pendingJobs, auditRecent] =
    await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_suspended", true),
      supabase
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
      supabase
        .from("companies")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "pending"),
      supabase
        .from("jobs")
        .select("id", { count: "exact", head: true })
        .eq("moderation_status", "pending"),
      supabase
        .from("audit_logs")
        .select("id", { count: "exact", head: true })
        .gte("created_at", since),
    ]);

  const figures: Figure[] = [
    { label: "Accounts", value: valueOf(profiles) },
    { label: "Suspended accounts", value: valueOf(suspended) },
    { label: "Companies awaiting verification", value: valueOf(pendingCompanies) },
    { label: "Jobs awaiting moderation", value: valueOf(pendingJobs) },
    { label: "Open reports", value: valueOf(openReports) },
    { label: "Audit records, last 24 hours", value: valueOf(auditRecent) },
  ];

  const unreachable = figures.filter((figure) => figure.value === null);
  const databaseTone = unreachable.length === 0 ? "ok" : "warn";

  const aiConfigured = Boolean(
    env.aiProvider && env.aiProvider !== "none" && env.aiApiKey,
  );
  const serviceRoleConfigured = Boolean(env.supabaseServiceRoleKey);
  const databaseUrlConfigured = Boolean(env.databaseUrl);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">System health</h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          What this deployment is actually running on, and the queues that need a human.
          Every figure is a live count; nothing here is a stored snapshot.
        </p>
      </header>

      <section className={`${CARD} mb-5`} aria-labelledby="database-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="database-title" className="text-lg font-semibold text-ink">
            Database
          </h2>
          <Pill tone={databaseTone}>
            {databaseTone === "ok" ? "Reachable" : "Some reads failed"}
          </Pill>
        </div>

        <p className="mt-1 text-sm text-ink-secondary">{hostOf(env.supabaseUrl)}</p>

        <dl className="mt-3 divide-y divide-line border-t border-line">
          {figures.map((figure) => (
            <div key={figure.label} className={ROW}>
              <dt className="text-ink-secondary">{figure.label}</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {figure.value === null ? "Unavailable" : figure.value}
              </dd>
            </div>
          ))}
        </dl>

        {unreachable.length > 0 ? (
          <p className="mt-3 text-sm text-negative">
            {unreachable.length === 1
              ? "One figure could not be read. The database answered some queries and refused or dropped others."
              : `${unreachable.length} figures could not be read. The database answered some queries and refused or dropped others.`}{" "}
            Reload to try again.
          </p>
        ) : null}
      </section>

      <section className={`${CARD} mb-5`} aria-labelledby="config-title">
        <h2 id="config-title" className="text-lg font-semibold text-ink">
          Configuration
        </h2>

        <dl className="mt-3 divide-y divide-line border-t border-line">
          <div className={ROW}>
            <dt className="text-ink-secondary">Application URL</dt>
            <dd className="min-w-0 truncate font-mono text-xs text-ink">{env.appUrl}</dd>
          </div>
          <div className={ROW}>
            <dt className="text-ink-secondary">AI provider</dt>
            <dd className="flex items-center gap-2 font-semibold text-ink">
              {env.aiProvider}
              <Pill tone={aiConfigured ? "ok" : "unknown"}>
                {aiConfigured ? "key present" : "no key"}
              </Pill>
            </dd>
          </div>
          <div className={ROW}>
            <dt className="text-ink-secondary">AI model</dt>
            <dd className="font-mono text-xs text-ink">
              {env.aiModel || "provider default"}
            </dd>
          </div>
          <div className={ROW}>
            <dt className="text-ink-secondary">Service role key</dt>
            <dd>
              <Pill tone={serviceRoleConfigured ? "ok" : "unknown"}>
                {serviceRoleConfigured ? "present" : "not set"}
              </Pill>
            </dd>
          </div>
          <div className={ROW}>
            <dt className="text-ink-secondary">Database URL</dt>
            <dd>
              <Pill tone={databaseUrlConfigured ? "ok" : "unknown"}>
                {databaseUrlConfigured ? "present" : "not set"}
              </Pill>
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-sm text-ink-secondary">
          These two also decide what{" "}
          <code className="font-mono text-xs">/api/health</code> reports. That probe is
          public, so it answers only “ready” or “degraded”; which variable is missing is
          printed here and in the server log, not on the wire.
        </p>

        <p className="mt-3 text-sm text-ink-secondary">
          When the AI provider is unavailable, every feature falls back to the
          deterministic path; a missing key is a degraded capability, not an outage.
        </p>
      </section>

      <section className={CARD} aria-labelledby="matching-title">
        <h2 id="matching-title" className="text-lg font-semibold text-ink">
          Matching
        </h2>

        <dl className="mt-3 divide-y divide-line border-t border-line">
          <div className={ROW}>
            <dt className="text-ink-secondary">Algorithm</dt>
            <dd className="font-mono text-xs text-ink">{ALGORITHM_VERSION}</dd>
          </div>
          <div className={ROW}>
            <dt className="text-ink-secondary">Provider</dt>
            <dd className="font-semibold text-ink">Deterministic</dd>
          </div>
        </dl>

        <p className="mt-3 text-sm text-ink-secondary">
          Scores come from the published weights, computed per request; no AI provider is
          consulted for a match, so the ranking cannot fail when one is down.
        </p>
      </section>
    </div>
  );
}
