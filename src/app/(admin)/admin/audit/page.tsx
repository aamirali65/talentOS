import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  AUDIT_ACTION_LABEL,
  AUDIT_ENTITY_LABEL,
  AUDIT_UNKNOWN_ACTION,
  auditHref,
  describeAudit,
  parseAuditListParams,
  shortEntityId,
  type AuditEntityType,
} from "@/features/admin/audit";
import { pageCount, pageRange, searchTerm } from "@/lib/admin/list-params";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Audit logs — TalentOS",
  description: "Privileged actions the database recorded, newest first.",
};

// Request-time: the rows are the database's, filtered by the URL.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

const ENTITIES: Array<{ value: string; label: string }> = [
  { value: "all", label: "All records" },
  { value: "profile", label: "Accounts" },
  { value: "company", label: "Companies" },
  { value: "job", label: "Jobs" },
  { value: "application", label: "Applications" },
  { value: "report", label: "Reports" },
];

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

type ActorCarrier =
  | { full_name: string | null; email: string | null }
  | { full_name: string | null; email: string | null }[]
  | null;

type AuditRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: unknown;
  created_at: string;
  actor: ActorCarrier;
};

function pickActor(carrier: ActorCarrier): { name: string; email: string | null } {
  const row = Array.isArray(carrier) ? (carrier[0] ?? null) : carrier;
  if (!row) return { name: "System or deleted account", email: null };
  return { name: row.full_name?.trim() || "Unnamed account", email: row.email };
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    entity?: string | string[];
    page?: string | string[];
  }>;
}) {
  await connection();

  const params = parseAuditListParams(await searchParams);
  const supabase = await createServerSupabase();
  const { from, to } = pageRange(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("audit_logs")
    .select(
      "id, actor_id, action, entity_type, entity_id, metadata, created_at, actor:profiles(full_name, email)",
      { count: "exact" },
    );

  if (term) query = query.ilike("action", `%${term}%`);
  if (params.entity !== "all") query = query.eq("entity_type", params.entity);

  const {
    data: entries,
    count,
    error,
  } = await query
    .order("created_at", { ascending: false })
    // A stable tiebreaker so a timestamp shared by two rows cannot make one
    // appear twice or go missing across pages.
    .order("id", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  const pages = pageCount(total);
  const filtered = Boolean(term) || params.entity !== "all";
  const rows = (entries ?? []) as AuditRow[];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Audit logs</h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          Privileged changes written by the database itself: role and suspension changes,
          company verification and job moderation. Times are UTC.
        </p>
      </header>

      <form
        method="get"
        action="/admin/audit"
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">
            Search by action code
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={params.q}
            placeholder="Search by action, for example moderation"
            maxLength={80}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <div className="w-44 shrink-0">
            <label htmlFor="entity" className="sr-only">
              Filter by record type
            </label>
            <Select id="entity" name="entity" defaultValue={params.entity}>
              {ENTITIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <button
            type="submit"
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Filter
          </button>
        </div>
      </form>

      <p className="mb-2 text-sm text-ink-secondary" role="status">
        {error
          ? "Could not load the audit log."
          : filtered
            ? `${total} ${total === 1 ? "record" : "records"} match`
            : `${total} ${total === 1 ? "record" : "records"}`}
        {filtered && !error ? (
          <>
            {" · "}
            <Link
              href="/admin/audit"
              className="font-medium text-ink underline-offset-2 hover:underline"
            >
              Clear filters
            </Link>
          </>
        ) : null}
      </p>

      <div className={`${CARD} overflow-hidden`}>
        {error ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            The audit log could not be read. Try again in a moment.
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            {filtered
              ? "No records match these filters."
              : "No privileged action has been recorded yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full border-collapse text-left">
              <caption className="sr-only">Audit records, newest first</caption>
              <thead>
                <tr className="border-b border-line">
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-sm font-medium text-ink-secondary"
                  >
                    Action
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Actor
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary md:table-cell"
                  >
                    Record
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-right text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    When (UTC)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((entry) => {
                  const actor = pickActor(entry.actor);
                  const actionLabel =
                    AUDIT_ACTION_LABEL[entry.action] ?? AUDIT_UNKNOWN_ACTION;
                  const entityLabel =
                    AUDIT_ENTITY_LABEL[entry.entity_type as AuditEntityType] ??
                    entry.entity_type;
                  const entityId = shortEntityId(entry.entity_id);

                  return (
                    <tr key={entry.id} className="align-top">
                      <td className="px-4 py-3">
                        <span className="block text-sm font-medium text-ink">
                          {actionLabel}
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-secondary">
                          {describeAudit(entry.action, entry.metadata)}
                        </span>
                        <code className="mt-1 block font-mono text-[11px] text-ink-muted">
                          {entry.action}
                        </code>
                        {/* The details a wide table shows in their own columns. */}
                        <span className="mt-2 block text-xs text-ink-secondary sm:hidden">
                          {actor.name}
                          {actor.email ? ` · ${actor.email}` : ""}
                          {" · "}
                          {entityLabel}
                          {entityId ? ` ${entityId}` : ""}
                          {" · "}
                          {DATE.format(new Date(entry.created_at))}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <span className="block max-w-48 truncate text-sm text-ink">
                          {actor.name}
                        </span>
                        {actor.email ? (
                          <span className="block max-w-48 truncate text-xs text-ink-muted">
                            {actor.email}
                          </span>
                        ) : null}
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <span className="block text-sm text-ink-secondary">
                          {entityLabel}
                        </span>
                        {entityId ? (
                          <code className="block font-mono text-xs text-ink-muted">
                            {entityId}
                          </code>
                        ) : null}
                      </td>
                      <td className="hidden px-4 py-3 text-right text-sm whitespace-nowrap text-ink-muted tabular-nums sm:table-cell">
                        {DATE.format(new Date(entry.created_at))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 && !error ? (
        <nav
          aria-label="Pagination"
          className="mt-4 flex items-center justify-between gap-3"
        >
          <p className="text-sm text-ink-secondary">
            Page {params.page} of {pages}
          </p>
          <div className="flex gap-2">
            {params.page > 1 ? (
              <Link
                href={auditHref({ ...params, page: params.page - 1 })}
                rel="prev"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Previous
              </Link>
            ) : null}
            {params.page < pages ? (
              <Link
                href={auditHref({ ...params, page: params.page + 1 })}
                rel="next"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
