import { describe, expect, it } from "vitest";
import { candidatesHref, parseCandidateSearchParams } from "./search";

describe("parseCandidateSearchParams", () => {
  it("defaults every filter", () => {
    expect(parseCandidateSearchParams({})).toEqual({
      q: "",
      arrangement: "all",
      minYears: null,
      page: 1,
    });
  });

  it("accepts a real search", () => {
    expect(
      parseCandidateSearchParams({
        q: "  backend engineer  ",
        arrangement: "remote",
        years: "5",
        page: "2",
      }),
    ).toEqual({ q: "backend engineer", arrangement: "remote", minYears: 5, page: 2 });
  });

  it("discards unknown arrangements, negative years and bad pages", () => {
    expect(
      parseCandidateSearchParams({ arrangement: "underwater", years: "-3", page: "0" }),
    ).toEqual({ q: "", arrangement: "all", minYears: null, page: 1 });
  });
});

describe("candidatesHref", () => {
  it("omits defaults", () => {
    expect(candidatesHref({ q: "", arrangement: "all", minYears: null, page: 1 })).toBe(
      "/employer/candidates",
    );
  });

  it("keeps every active filter", () => {
    expect(
      candidatesHref({ q: "engineer", arrangement: "hybrid", minYears: 3, page: 2 }),
    ).toBe("/employer/candidates?q=engineer&arrangement=hybrid&years=3&page=2");
  });
});
