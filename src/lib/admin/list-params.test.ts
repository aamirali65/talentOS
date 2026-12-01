import { describe, expect, it } from "vitest";
import {
  LIST_PAGE_SIZE,
  firstValue,
  listHref,
  normaliseQuery,
  pageCount,
  pageRange,
  searchTerm,
} from "./list-params";

describe("admin list parameters", () => {
  it("takes the first value when a parameter repeats", () => {
    expect(firstValue(["ana", "bo"])).toBe("ana");
    expect(firstValue("ana")).toBe("ana");
    expect(firstValue(undefined)).toBe("");
  });

  it("trims the search box and caps its length", () => {
    expect(normaliseQuery("  ana   lee  ")).toBe("ana lee");
    expect(normaliseQuery("a".repeat(200))).toHaveLength(80);
  });

  it("strips the characters that would break a PostgREST or() filter", () => {
    expect(searchTerm("a,b(c)%d_e")).toBe("abcde");
    expect(searchTerm('say "hi"')).toBe("say hi");
    expect(searchTerm("   ")).toBe("");
  });

  it("paginates by a fixed page size", () => {
    expect(pageRange(1)).toEqual({ from: 0, to: LIST_PAGE_SIZE - 1 });
    expect(pageRange(2)).toEqual({ from: LIST_PAGE_SIZE, to: LIST_PAGE_SIZE * 2 - 1 });
    expect(pageRange(0)).toEqual({ from: 0, to: LIST_PAGE_SIZE - 1 });
    expect(pageRange(3, 5)).toEqual({ from: 10, to: 14 });
  });

  it("never reports fewer than one page", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(LIST_PAGE_SIZE)).toBe(1);
    expect(pageCount(LIST_PAGE_SIZE + 1)).toBe(2);
    expect(pageCount(11, 5)).toBe(3);
  });

  it("rebuilds a short URL, omitting defaults", () => {
    expect(listHref("/admin/users", {})).toBe("/admin/users");
    expect(listHref("/admin/users", { page: 1 })).toBe("/admin/users");
    expect(
      listHref("/admin/users", {
        q: "ana lee",
        filter: { name: "role", value: null },
        page: 2,
      }),
    ).toBe("/admin/users?q=ana+lee&page=2");
    expect(
      listHref("/admin/companies", {
        filter: { name: "status", value: "pending" },
      }),
    ).toBe("/admin/companies?status=pending");
  });
});
