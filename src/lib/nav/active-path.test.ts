import { describe, expect, it } from "vitest";
import { activeHrefFor } from "./active-path";

const ADMIN = ["/admin", "/admin/users", "/admin/companies"];

describe("active navigation row", () => {
  it("marks the section root only on its own path", () => {
    expect(activeHrefFor("/admin", ADMIN)).toBe("/admin");
  });

  it("moves the mark to the deeper page instead of lighting up both", () => {
    expect(activeHrefFor("/admin/users", ADMIN)).toBe("/admin/users");
    expect(activeHrefFor("/admin/users/123", ADMIN)).toBe("/admin/users");
  });

  it("never matches a path that merely shares a prefix", () => {
    expect(activeHrefFor("/administrator", ADMIN)).toBeNull();
    expect(activeHrefFor("/admin-tools", ADMIN)).toBeNull();
    // A page under the section, even one the navigation does not list, still
    // belongs to the section root.
    expect(activeHrefFor("/admin/users-archive", ADMIN)).toBe("/admin");
  });

  it("ignores trailing slashes, queries and fragments", () => {
    expect(activeHrefFor("/admin/users/", ADMIN)).toBe("/admin/users");
    expect(activeHrefFor("/admin/users?page=2", ADMIN)).toBe("/admin/users");
  });

  it("treats the public home as exact, not a prefix of everything", () => {
    expect(activeHrefFor("/", ["/", "/login"])).toBe("/");
    expect(activeHrefFor("/login", ["/", "/login"])).toBe("/login");
    expect(activeHrefFor("/profile", ["/"])).toBeNull();
  });

  it("returns null when the page is not in the navigation", () => {
    expect(activeHrefFor("/acme", ADMIN)).toBeNull();
  });
});
