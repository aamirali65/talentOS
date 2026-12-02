import { describe, expect, it } from "vitest";
import {
  ARRANGEMENT_LABEL,
  EMPLOYMENT_LABEL,
  discoveryHref,
  formatSalary,
  parseDiscoveryParams,
} from "./discovery";

describe("job board parameters", () => {
  it("falls back to every arrangement on page one", () => {
    expect(parseDiscoveryParams({})).toEqual({ q: "", arrangement: "all", page: 1 });
  });

  it("keeps a real arrangement and drops anything else", () => {
    expect(parseDiscoveryParams({ arrangement: "remote" }).arrangement).toBe("remote");
    expect(parseDiscoveryParams({ arrangement: "onsite" }).arrangement).toBe("onsite");
    expect(parseDiscoveryParams({ arrangement: "office" }).arrangement).toBe("all");
    expect(parseDiscoveryParams({ arrangement: "" }).arrangement).toBe("all");
  });

  it("treats a bad page as page one", () => {
    expect(parseDiscoveryParams({ page: "0" }).page).toBe(1);
    expect(parseDiscoveryParams({ page: "-2" }).page).toBe(1);
    expect(parseDiscoveryParams({ page: "next" }).page).toBe(1);
    expect(parseDiscoveryParams({ page: "3" }).page).toBe(3);
  });

  it("takes the first value when a parameter repeats", () => {
    expect(parseDiscoveryParams({ q: ["designer", "engineer"] }).q).toBe("designer");
    expect(parseDiscoveryParams({ arrangement: ["remote", "onsite"] }).arrangement).toBe(
      "remote",
    );
  });

  it("rebuilds a short URL, omitting defaults", () => {
    expect(discoveryHref({})).toBe("/jobs");
    expect(discoveryHref({ arrangement: "all", page: 1 })).toBe("/jobs");
    expect(discoveryHref({ q: "design lead", arrangement: "remote", page: 2 })).toBe(
      "/jobs?q=design+lead&arrangement=remote&page=2",
    );
  });
});

describe("labels", () => {
  it("names every arrangement and employment type the database allows", () => {
    expect(Object.keys(ARRANGEMENT_LABEL).sort()).toEqual(["hybrid", "onsite", "remote"]);
    expect(Object.keys(EMPLOYMENT_LABEL).sort()).toEqual([
      "contract",
      "full_time",
      "internship",
      "part_time",
      "temporary",
    ]);
  });
});

describe("salary line", () => {
  it("prints a range with the currency's own symbol", () => {
    expect(formatSalary(80000, 100000, "USD")).toBe("$80,000 – $100,000");
    expect(formatSalary(80000, 100000, "GBP")).toBe("£80,000 – £100,000");
  });

  it("reads naturally when only one end is stated", () => {
    expect(formatSalary(80000, null, "USD")).toBe("From $80,000");
    expect(formatSalary(null, 100000, "USD")).toBe("Up to $100,000");
    expect(formatSalary(90000, 90000, "USD")).toBe("$90,000");
  });

  it("returns nothing when no salary is stated", () => {
    expect(formatSalary(null, null, "USD")).toBeNull();
    expect(formatSalary(null, null, null)).toBeNull();
  });

  it("survives an unknown or missing currency code", () => {
    expect(formatSalary(1000, 2000, null)).toBe("$1,000 – $2,000");
    expect(formatSalary(1000, 2000, "ZZZ")).toContain("1,000");
    expect(formatSalary(1000, 2000, "ZZZ")).toContain("ZZZ");
  });
});
