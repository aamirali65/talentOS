/**
 * Date helpers shared by the candidate profile forms.
 *
 * Dates are stored and compared as `YYYY-MM-DD` strings, the format the
 * `date` columns accept, so a timezone can never shift a month or a year.
 */

/** True only for a real calendar day written as `YYYY-MM-DD`. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** `2019-09-01` → `2019`. */
export function formatYear(isoDate: string): string {
  return isoDate.slice(0, 4);
}

/** `2024-03-01` → `Mar 2024`, in UTC so the month cannot shift. */
export function formatMonthYear(isoDate: string): string {
  const [year, month] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * `2026-12-02T10:00:00Z` → `2 Dec 2026`, formatted in UTC so a stored
 * timestamp never shifts into another day for a user across timezones.
 */
export function formatDayMonthYear(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
