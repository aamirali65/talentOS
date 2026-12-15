import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CRITERION_WEIGHTS } from "@/lib/matching/score";
import { CV_MIME_TYPES, MAX_CV_BYTES } from "@/features/candidate/cv/limits";
import {
  formatBytes,
  groupDigits,
  mimeLabel,
  weightRows,
} from "@/features/admin/platform";
import { SIGNUP_ROLES } from "@/features/auth/validation";

export const metadata: Metadata = {
  title: "Settings — TalentOS",
  description: "The rules this deployment enforces, and where each one is set.",
};

// Request-time: the page renders inside the guarded admin shell, which reads
// the caller's session on every request.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface p-5 shadow-raised";
const ROW = "flex items-baseline justify-between gap-4 py-2 text-sm";

function Section({
  id,
  title,
  description,
  source,
  children,
  className = "",
}: {
  id: string;
  title: string;
  description: string;
  source: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${CARD} ${className}`} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-lg font-semibold text-ink">
        {title}
      </h2>
      <p className="mt-1 text-sm text-ink-secondary">{description}</p>
      {children}
      <p className="mt-4 text-xs leading-relaxed text-ink-secondary">Set in {source}.</p>
    </section>
  );
}

export default async function AdminSettingsPage() {
  await connection();
  const weights = weightRows(CRITERION_WEIGHTS);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Settings</h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          There are no switches in this build. Everything below is a rule the platform
          enforces today, with the code or database object that enforces it; changing one
          takes a release, not a toggle. Deployment configuration and key presence are on{" "}
          <Link
            href="/admin/health"
            className="rounded font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            System health
          </Link>
          .
        </p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Section
          id="matching"
          title="Matching"
          description="Roles are ranked by a deterministic score. No AI provider is consulted, and no protected attribute is an input: not age, gender, ethnicity, religion or disability."
          source="src/lib/matching/score.ts"
          className="lg:col-span-2"
        >
          <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
            {weights.map((row) => (
              <div
                key={row.criterion}
                className="flex items-baseline justify-between gap-4 border-b border-line py-2 text-sm"
              >
                <dt className="text-ink-secondary">{row.label}</dt>
                <dd className="font-mono tabular-nums text-ink">{row.percent}%</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-ink-secondary">
            A criterion the job does not state is dropped and the remaining weights are
            renormalised, so a score is comparable within one job. Over-qualification is
            never penalised, and a remote role ignores location.
          </p>
        </Section>

        <Section
          id="cv"
          title="CV intake"
          description="What a candidate can upload, and where the file goes."
          source="src/features/candidate/cv/limits.ts"
        >
          <dl className="mt-3 divide-y divide-line border-t border-line">
            <div className={ROW}>
              <dt className="text-ink-secondary">Size cap</dt>
              <dd className="text-right text-ink">
                {formatBytes(MAX_CV_BYTES)}{" "}
                <span className="font-mono tabular-nums text-ink-secondary">
                  ({groupDigits(MAX_CV_BYTES)} bytes)
                </span>
              </dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Accepted types</dt>
              <dd className="text-right text-ink">
                {CV_MIME_TYPES.map(mimeLabel).join(", ")}
              </dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Text layer</dt>
              <dd className="text-right text-ink">Required — no OCR</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Visibility</dt>
              <dd className="text-right text-ink">Owner and administrators</dd>
            </div>
          </dl>
        </Section>

        <Section
          id="applications"
          title="Applications"
          description="Applying is deliberately one-way for the candidate."
          source="supabase/migrations/20261129000001_initial_schema.sql, 20261129000002_rls_policies.sql"
        >
          <dl className="mt-3 divide-y divide-line border-t border-line">
            <div className={ROW}>
              <dt className="text-ink-secondary">Consent</dt>
              <dd className="text-right text-ink">Required by a check constraint</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Duplicates</dt>
              <dd className="text-right text-ink">One per job per candidate</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Candidate edits</dt>
              <dd className="text-right text-ink">Withdrawal only</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Withdrawal</dt>
              <dd className="text-right text-ink">Kept in history</dd>
            </div>
          </dl>
        </Section>

        <Section
          id="accounts"
          title="Accounts"
          description="How an account is created, what it may become, and what suspension does."
          source="src/features/auth/validation.ts, supabase/migrations/20261129000002_rls_policies.sql"
        >
          <dl className="mt-3 divide-y divide-line border-t border-line">
            <div className={ROW}>
              <dt className="text-ink-secondary">Email</dt>
              <dd className="text-right text-ink">At most 254 characters</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Password</dt>
              <dd className="text-right text-ink">8 to 72 characters</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Signup roles</dt>
              <dd className="text-right text-ink">
                {SIGNUP_ROLES.map(
                  (role) => `${role[0].toUpperCase()}${role.slice(1)}`,
                ).join(" or ")}
              </dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Administrators</dt>
              <dd className="text-right text-ink">Granted by an admin, never yourself</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Suspension</dt>
              <dd className="text-right text-ink">Reads stay, writes refused</dd>
            </div>
          </dl>
        </Section>

        <Section
          id="notifications"
          title="Notifications"
          description="The inbox reads and marks rows read; it never creates them."
          source="supabase/migrations/20261129000002_rls_policies.sql"
        >
          <dl className="mt-3 divide-y divide-line border-t border-line">
            <div className={ROW}>
              <dt className="text-ink-secondary">Recipients</dt>
              <dd className="text-right text-ink">Read their own rows</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Marking read</dt>
              <dd className="text-right text-ink">Own rows only</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Creating</dt>
              <dd className="text-right text-ink">Database triggers, not the app</dd>
            </div>
          </dl>
        </Section>

        <Section
          id="elsewhere"
          title="Configuration kept outside the app"
          description="These are dashboard or deployment settings, not code, and none are read from this page."
          source="the Supabase and Vercel dashboards"
        >
          <dl className="mt-3 divide-y divide-line border-t border-line">
            <div className={ROW}>
              <dt className="text-ink-secondary">Auth rules</dt>
              <dd className="text-right text-ink">
                Supabase: confirmation, sessions, MFA
              </dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Environment</dt>
              <dd className="text-right text-ink">Vercel: keys, app URL</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">Email delivery</dt>
              <dd className="text-right text-ink">Supabase project settings</dd>
            </div>
            <div className={ROW}>
              <dt className="text-ink-secondary">What is present now</dt>
              <dd className="text-right text-ink">Shown on System health</dd>
            </div>
          </dl>
        </Section>
      </div>
    </div>
  );
}
