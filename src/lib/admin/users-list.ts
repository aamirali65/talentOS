import type { UserRole } from "@/types";

/**
 * The Users section of the admin panel is a plain server-rendered table driven
 * by the URL, so the values that come back from a query string are parsed and
 * rebuilt here, once, as pure functions. That keeps the page small and lets the
 * awkward cases (a negative page, a role that does not exist, a search term
 * carrying PostgREST filter syntax) be tested without a database.
 */

export const USERS_PAGE_SIZE = 20;

export type UserRoleFilter = UserRole | "all";

export type UserListParams = {
  q: string;
  role: UserRoleFilter;
  page: number;
};

export type RawUserListParams = {
  q?: string | string[];
  role?: string | string[];
  page?: string | string[];
};

const ROLES: UserRole[] = ["candidate", "employer", "admin"];

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

/** The search box, trimmed and capped: a filter string is not a place for a novel. */
export function normaliseQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, 80);
}

/**
 * A search term, reduced to what is safe inside a PostgREST `or()` filter.
 *
 * The comma separates the alternatives and the parentheses group them, so both
 * are removed rather than escaped; `%` and `_` are LIKE wildcards and are
 * dropped so a search for "100%" means the characters, not everything.
 */
export function searchTerm(raw: string): string {
  return normaliseQuery(raw)
    .replace(/[(),%_\\"]/g, "")
    .trim();
}

export function parseUserListParams(raw: RawUserListParams): UserListParams {
  const role = first(raw.role);
  const page = Number.parseInt(first(raw.page), 10);

  return {
    q: normaliseQuery(first(raw.q)),
    role: (ROLES as string[]).includes(role) ? (role as UserRole) : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

/** The inclusive row range PostgREST wants, for a 1-based page number. */
export function pageRange(page: number): { from: number; to: number } {
  const safe = page > 0 ? Math.floor(page) : 1;
  const from = (safe - 1) * USERS_PAGE_SIZE;
  return { from, to: from + USERS_PAGE_SIZE - 1 };
}

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
}

/** `/admin/users?role=employer&page=2`, omitting defaults so the URL stays short. */
export function usersHref(params: Partial<UserListParams>): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.role && params.role !== "all") search.set("role", params.role);
  if (params.page && params.page > 1) search.set("page", String(params.page));

  const query = search.toString();
  return query ? `/admin/users?${query}` : "/admin/users";
}
