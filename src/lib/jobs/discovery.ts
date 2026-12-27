import { firstValue, normaliseQuery } from "@/lib/list-params";

/**
 * The public job board: the search and arrangement filter, the labels the page
 * prints, and the salary line. All pure, so the URL cases and the money format
 * are tested without a database.
 */

export const JOBS_PAGE_SIZE = 10;

export type WorkArrangement = "remote" | "hybrid" | "onsite";
export type EmploymentType =
  "full_time" | "part_time" | "contract" | "internship" | "temporary";

export type ArrangementFilter = WorkArrangement | "all";

export type JobDiscoveryParams = {
  q: string;
  location: string;
  arrangement: ArrangementFilter;
  page: number;
};

export type RawJobDiscoveryParams = {
  q?: string | string[];
  location?: string | string[];
  arrangement?: string | string[];
  page?: string | string[];
};

export const ARRANGEMENT_LABEL: Record<WorkArrangement, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On site",
};

export const EMPLOYMENT_LABEL: Record<EmploymentType, string> = {
  full_time: "Full time",
  part_time: "Part time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
};

const ARRANGEMENTS: WorkArrangement[] = ["remote", "hybrid", "onsite"];

export function parseDiscoveryParams(raw: RawJobDiscoveryParams): JobDiscoveryParams {
  const arrangement = firstValue(raw.arrangement);
  const page = Number.parseInt(firstValue(raw.page), 10);

  return {
    q: normaliseQuery(firstValue(raw.q)),
    location: normaliseQuery(firstValue(raw.location)),
    arrangement: (ARRANGEMENTS as string[]).includes(arrangement)
      ? (arrangement as WorkArrangement)
      : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function discoveryHref(params: Partial<JobDiscoveryParams>): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.arrangement && params.arrangement !== "all")
    search.set("arrangement", params.arrangement);
  if (params.location) search.set("location", params.location);
  if (params.page && params.page > 1) search.set("page", String(params.page));

  const query = search.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

/**
 * Page links for the job board: all pages up to 11, otherwise the first, last
 * and neighbours of the current page with a gap marker between runs.
 */
export function paginationPages(current: number, total: number): Array<number | "gap"> {
  if (total <= 1) return [];
  if (total <= 11) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...wanted]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const result: Array<number | "gap"> = [];
  for (const page of sorted) {
    const previous = result[result.length - 1];
    if (typeof previous === "number" && page - previous > 1) result.push("gap");
    result.push(page);
  }
  return result;
}

function amount(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    // An unknown currency code must not take the page down; the number and the
    // code are still truthful.
    return `${value.toLocaleString("en-US")} ${currency}`;
  }
}

/** "From $80,000", "$80,000 – $100,000", "Up to $100,000" or null. */
export function formatSalary(
  min: number | null,
  max: number | null,
  currency: string | null,
): string | null {
  const code = (currency ?? "USD").trim().toUpperCase() || "USD";

  if (min !== null && max !== null) {
    return min === max
      ? amount(min, code)
      : `${amount(min, code)} – ${amount(max, code)}`;
  }
  if (min !== null) return `From ${amount(min, code)}`;
  if (max !== null) return `Up to ${amount(max, code)}`;
  return null;
}
