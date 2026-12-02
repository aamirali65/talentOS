/**
 * Shared parsing for the list pages: the admin tables and the public job board.
 *
 * Every list is a server-rendered page driven by the URL, so the values that
 * come back from a query string are parsed and rebuilt by pure functions: that
 * keeps the pages small and lets the awkward cases (a negative page, a filter
 * that does not exist, a search term carrying PostgREST filter syntax) be
 * tested without a database.
 */

export const LIST_PAGE_SIZE = 20;

/** First value of a possibly repeated query parameter. */
export function firstValue(value: string | string[] | undefined): string {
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

/** The inclusive row range PostgREST wants, for a 1-based page number. */
export function pageRange(
  page: number,
  pageSize: number = LIST_PAGE_SIZE,
): { from: number; to: number } {
  const safe = page > 0 ? Math.floor(page) : 1;
  const from = (safe - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
}

export function pageCount(total: number, pageSize: number = LIST_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** `/admin/users?role=employer&page=2`, omitting defaults so the URL stays short. */
export function listHref(
  path: string,
  values: { q?: string; filter?: { name: string; value: string | null }; page?: number },
): string {
  const search = new URLSearchParams();
  if (values.q) search.set("q", values.q);
  if (values.filter?.value) search.set(values.filter.name, values.filter.value);
  if (values.page && values.page > 1) search.set("page", String(values.page));

  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
