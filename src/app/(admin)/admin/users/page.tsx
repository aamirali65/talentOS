import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SuspensionForm } from "@/features/admin/components/suspension-form";
import { pageCount, pageRange, searchTerm } from "@/lib/admin/list-params";
import { parseUserListParams, usersHref } from "@/lib/admin/users-list";
import { roleLabelFor } from "@/lib/auth/role-home";
import { createServerSupabase } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

export const metadata: Metadata = {
  title: "Users — TalentOS",
  description: "Every account on the platform, with role and status.",
};

// Request-time: the rows are the database's, filtered by the URL.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

const ROLES: Array<{ value: string; label: string }> = [
  { value: "all", label: "All roles" },
  { value: "candidate", label: "Candidates" },
  { value: "employer", label: "Employers" },
  { value: "admin", label: "Admins" },
];

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; role?: string; page?: string }>;
}) {
  await connection();

  const params = parseUserListParams(await searchParams);
  const supabase = await createServerSupabase();
  const { from, to } = pageRange(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("profiles")
    .select("id, full_name, email, role, is_suspended, created_at", { count: "exact" });

  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
  if (params.role !== "all") query = query.eq("role", params.role);

  const {
    data: accounts,
    count,
    error,
  } = await query
    .order("created_at", { ascending: false })
    // A stable tiebreaker: fixtures and real signups can share a timestamp, and
    // without one a row can appear twice or not at all across pages.
    .order("id", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  const pages = pageCount(total);
  const filtered = Boolean(term) || params.role !== "all";
  const rows = accounts ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Users</h1>
        <p className="text-base text-ink-secondary">
          Every account on TalentOS, newest first. Counts come straight from the database.
        </p>
      </header>

      <form
        method="get"
        action="/admin/users"
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">
            Search accounts by name or email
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
            placeholder="Search by name or email"
            maxLength={80}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <div className="w-40 shrink-0">
            <label htmlFor="role" className="sr-only">
              Filter by role
            </label>
            <Select id="role" name="role" defaultValue={params.role}>
              {ROLES.map((option) => (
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
          ? "Could not load accounts."
          : filtered
            ? `${total} ${total === 1 ? "account" : "accounts"} match`
            : `${total} ${total === 1 ? "account" : "accounts"}`}
        {filtered && !error ? (
          <>
            {" · "}
            <Link
              href="/admin/users"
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
            The account list could not be read. Try again in a moment.
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-ink-secondary">
            {filtered ? "No accounts match these filters." : "No accounts yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-full border-collapse text-left">
              <caption className="sr-only">Accounts, newest first</caption>
              <thead>
                <tr className="border-b border-line">
                  <th
                    scope="col"
                    className="w-full px-4 py-2.5 text-sm font-medium text-ink-secondary"
                  >
                    Account
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Role
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-2.5 text-right text-sm font-medium text-ink-secondary sm:table-cell"
                  >
                    Joined
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-right text-sm font-medium text-ink-secondary"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((account) => {
                  const suspended = account.is_suspended;
                  const role = roleLabelFor(account.role as UserRole);
                  const status = suspended ? "Suspended" : "Active";

                  return (
                    <tr key={account.id}>
                      <td className="w-full max-w-0 px-4 py-3">
                        <span className="block truncate text-sm font-medium text-ink">
                          {account.full_name?.trim() || "Unnamed account"}
                        </span>
                        <span className="block truncate text-sm text-ink-muted">
                          {account.email ?? "No email"}
                        </span>
                        {/* One flexible column on a phone: the role and status
                            that a wider screen shows in their own columns. */}
                        <span className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary sm:hidden">
                          <span
                            aria-hidden
                            className={`size-1.5 shrink-0 rounded-full ${
                              suspended ? "bg-negative" : "bg-positive"
                            }`}
                          />
                          <span className="truncate">
                            {role} · {status}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-sm whitespace-nowrap text-ink-secondary sm:table-cell">
                        {role}
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap sm:table-cell">
                        <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
                          <span
                            aria-hidden
                            className={`size-1.5 rounded-full ${
                              suspended ? "bg-negative" : "bg-positive"
                            }`}
                          />
                          {status}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-right text-sm whitespace-nowrap text-ink-muted tabular-nums sm:table-cell">
                        {DATE.format(new Date(account.created_at))}
                      </td>
                      <td className="px-4 py-3 text-right align-middle">
                        {/* Administrator accounts are refused by the action too;
                            the control is not offered because it could only fail. */}
                        {account.role === "admin" ? null : (
                          <SuspensionForm
                            userId={account.id}
                            name={
                              account.full_name?.trim() || account.email || "this account"
                            }
                            suspended={suspended}
                          />
                        )}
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
                href={usersHref({ ...params, page: params.page - 1 })}
                rel="prev"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Previous
              </Link>
            ) : null}
            {params.page < pages ? (
              <Link
                href={usersHref({ ...params, page: params.page + 1 })}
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
