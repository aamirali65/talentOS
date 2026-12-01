import { describe, expect, it } from "vitest";
import { parseUserListParams, usersHref } from "./users-list";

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

  it("rebuilds a short URL, omitting defaults", () => {
    expect(usersHref({})).toBe("/admin/users");
    expect(usersHref({ page: 1 })).toBe("/admin/users");
    expect(usersHref({ role: "all" })).toBe("/admin/users");
    expect(usersHref({ q: "ana lee", role: "candidate", page: 2 })).toBe(
      "/admin/users?q=ana+lee&role=candidate&page=2",
    );
  });
});
