import { describe, expect, it } from "vitest";
import {
  VERIFICATION_LABEL,
  companiesHref,
  parseCompanyListParams,
} from "./companies-list";

describe("admin company list parameters", () => {
  it("falls back to every company on page one", () => {
    expect(parseCompanyListParams({})).toEqual({ q: "", status: "all", page: 1 });
  });

  it("keeps a real verification status and drops anything else", () => {
    expect(parseCompanyListParams({ status: "pending" }).status).toBe("pending");
    expect(parseCompanyListParams({ status: "verified" }).status).toBe("verified");
    expect(parseCompanyListParams({ status: "approved" }).status).toBe("all");
    expect(parseCompanyListParams({ status: "" }).status).toBe("all");
  });

  it("treats a bad page as page one", () => {
    expect(parseCompanyListParams({ page: "0" }).page).toBe(1);
    expect(parseCompanyListParams({ page: "-2" }).page).toBe(1);
    expect(parseCompanyListParams({ page: "x" }).page).toBe(1);
    expect(parseCompanyListParams({ page: "4" }).page).toBe(4);
  });

  it("labels every status the enum allows", () => {
    expect(Object.keys(VERIFICATION_LABEL).sort()).toEqual([
      "pending",
      "rejected",
      "unverified",
      "verified",
    ]);
  });

  it("rebuilds a short URL, omitting defaults", () => {
    expect(companiesHref({})).toBe("/admin/companies");
    expect(companiesHref({ status: "all", page: 1 })).toBe("/admin/companies");
    expect(companiesHref({ q: "alpha", status: "unverified", page: 2 })).toBe(
      "/admin/companies?q=alpha&status=unverified&page=2",
    );
  });
});
