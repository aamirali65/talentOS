import { firstValue, listHref, normaliseQuery } from "./list-params";

/**
 * The Companies section of the admin panel: the verification-status filter and
 * the URL that carries it.
 */

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";
export type CompanyStatusFilter = VerificationStatus | "all";

export type CompanyListParams = {
  q: string;
  status: CompanyStatusFilter;
  page: number;
};

export type RawCompanyListParams = {
  q?: string | string[];
  status?: string | string[];
  page?: string | string[];
};

const STATUSES: VerificationStatus[] = ["unverified", "pending", "verified", "rejected"];

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  unverified: "Unverified",
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
};

export function parseCompanyListParams(raw: RawCompanyListParams): CompanyListParams {
  const status = firstValue(raw.status);
  const page = Number.parseInt(firstValue(raw.page), 10);

  return {
    q: normaliseQuery(firstValue(raw.q)),
    status: (STATUSES as string[]).includes(status)
      ? (status as VerificationStatus)
      : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function companiesHref(params: Partial<CompanyListParams>): string {
  return listHref("/admin/companies", {
    q: params.q,
    filter: {
      name: "status",
      value: params.status && params.status !== "all" ? params.status : null,
    },
    page: params.page,
  });
}
