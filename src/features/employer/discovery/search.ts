import { firstValue, normaliseQuery } from "@/lib/list-params";
import type { WorkArrangement } from "@/lib/jobs/discovery";

/**
 * Pure URL parsing for employer candidate search (task 6.1). Only columns the
 * `candidate_directory` view exposes are filterable; protected attributes and
 * private profile fields are not even accepted as parameters.
 */
export type ArrangementFilter = WorkArrangement | "all";

export type CandidateSearchParams = {
  q: string;
  arrangement: ArrangementFilter;
  minYears: number | null;
  page: number;
};

export type RawCandidateSearchParams = {
  q?: string | string[];
  arrangement?: string | string[];
  years?: string | string[];
  page?: string | string[];
};

const ARRANGEMENTS: WorkArrangement[] = ["remote", "hybrid", "onsite"];

export function parseCandidateSearchParams(
  raw: RawCandidateSearchParams,
): CandidateSearchParams {
  const arrangement = firstValue(raw.arrangement);
  const rawYears = Number.parseInt(firstValue(raw.years), 10);
  const page = Number.parseInt(firstValue(raw.page), 10);
  return {
    q: normaliseQuery(firstValue(raw.q)),
    arrangement: (ARRANGEMENTS as string[]).includes(arrangement)
      ? (arrangement as WorkArrangement)
      : "all",
    minYears: Number.isFinite(rawYears) && rawYears >= 0 ? Math.floor(rawYears) : null,
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function candidatesHref(params: Partial<CandidateSearchParams>): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.arrangement && params.arrangement !== "all") {
    search.set("arrangement", params.arrangement);
  }
  if (params.minYears !== null && params.minYears !== undefined) {
    search.set("years", String(params.minYears));
  }
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/employer/candidates?${query}` : "/employer/candidates";
}
