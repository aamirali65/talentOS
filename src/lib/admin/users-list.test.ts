import { describe, expect, it } from "vitest";
import {
  USERS_PAGE_SIZE,
  pageCount,
  pageRange,
  parseUserListParams,
  searchTerm,
  usersHref,
} from "./users-list";

describe("admin user list parameters", () => {
  it("falls back to an unfiltered first page", () => {
    expect(parseUserListParams({})).toEqual({ q: "", role: "all", page: 1 });
  });

  it("keeps a known role and drops anything else", () => {
    expect(parseUserListParams({ role: "employer" }).role).toBe("employer");
    expect(parseUserListParams({ role: "superuser" }).role).toBe("all");
    expect(parseUserListParams({ role: "" }).role).toBe("all");
  });

  it("treats a missing, zero, negative or non-numeric page as page one", () => {
    expect(parseUserListParams({ page: "0" }).page).toBe(1);
    expect(parseUserListParams({ page: "-4" }).page).toBe(1);
    expect(parseUserListParams({ page: "two" }).page).toBe(1);
    expect(parseUserListParams({ page: "3" }).page).toBe(3);
  });

  it("takes the first value when a parameter repeats", () => {
    expect(parseUserListParams({ page: ["2", "4"] }).page).toBe(2);
    expect(parseUserListParams({ q: ["ana", "bo"] }).q).toBe("ana");
  });

  it("trims the search box and caps its length", () => {
    expect(parseUserListParams({ q: "  ana   lee  " }).q).toBe("ana lee");
    expect(parseUserListParams({ q: "a".repeat(200) }).q).toHaveLength(80);
  });

  it("strips the characters that would break a PostgREST or() filter", () => {
    expect(searchTerm("a,b(c)%d_e")).toBe("abcde");
    expect(searchTerm('say "hi"')).toBe("say hi");
    expect(searchTerm("   ")).toBe("");
  });

  it("paginates by a fixed page size", () => {
    expect(pageRange(1)).toEqual({ from: 0, to: USERS_PAGE_SIZE - 1 });
    expect(pageRange(2)).toEqual({ from: USERS_PAGE_SIZE, to: USERS_PAGE_SIZE * 2 - 1 });
    expect(pageRange(0)).toEqual({ from: 0, to: USERS_PAGE_SIZE - 1 });
  });

  it("never reports fewer than one page", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(USERS_PAGE_SIZE)).toBe(1);
    expect(pageCount(USERS_PAGE_SIZE + 1)).toBe(2);
  });

  it("rebuilds a short URL, omitting defaults", () => {
    expect(usersHref({})).toBe("/admin/users");
    expect(usersHref({ page: 1 })).toBe("/admin/users");
    expect(usersHref({ role: "all" })).toBe("/admin/users");
    expect(usersHref({ q: "ana lee", role: "candidate", page: 2 })).toBe(
      "/admin/users?q=ana+lee&role=candidate&page=2",
    );
  });
});
