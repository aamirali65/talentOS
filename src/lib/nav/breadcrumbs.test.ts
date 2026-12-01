import { describe, expect, it } from "vitest";
import { breadcrumbsFor } from "./breadcrumbs";

const candidateNav = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Profile", href: "/profile" },
  { label: "CV", href: "/profile/cv" },
  { label: "Saved jobs", href: "/saved-jobs" },
];

const adminNav = [
  { label: "Dashboard", href: "/admin" },
  { label: "User management", href: "/admin/users" },
  { label: "Job moderation", href: "/admin/jobs" },
];

describe("breadcrumbs", () => {
  it("uses the home label at the root", () => {
    expect(breadcrumbsFor("/", candidateNav)).toEqual([{ label: "Home", href: "/" }]);
  });

  it("stops at the current page using the navigation label", () => {
    expect(breadcrumbsFor("/profile/cv", candidateNav)).toEqual([
      { label: "Profile", href: "/profile" },
      { label: "CV", href: "/profile/cv" },
    ]);
  });

  it("builds a trail under an admin root that is itself a page", () => {
    expect(breadcrumbsFor("/admin/users", adminNav)).toEqual([
      { label: "Dashboard", href: "/admin" },
      { label: "User management", href: "/admin/users" },
    ]);
  });

  it("names a page the navigation does not list, instead of guessing", () => {
    expect(breadcrumbsFor("/admin/jobs/42/edit", adminNav)).toEqual([
      { label: "Dashboard", href: "/admin" },
      { label: "Job moderation", href: "/admin/jobs" },
      { label: "42", href: "/admin/jobs/42" },
      { label: "Edit", href: "/admin/jobs/42/edit" },
    ]);
  });

  it("turns kebab-case into words for unlisted segments", () => {
    expect(breadcrumbsFor("/profile/saved-jobs", candidateNav).at(-1)).toEqual({
      label: "Saved jobs",
      href: "/profile/saved-jobs",
    });
  });

  it("ignores a query string and a trailing slash", () => {
    expect(breadcrumbsFor("/dashboard/?tab=cv", candidateNav)).toEqual([
      { label: "Dashboard", href: "/dashboard" },
    ]);
  });

  it("never returns an empty trail for a real path", () => {
    expect(breadcrumbsFor("/somewhere", []).length).toBe(1);
  });
});
