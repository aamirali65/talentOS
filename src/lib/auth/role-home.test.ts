import { describe, expect, it } from "vitest";
import {
  dashboardLabelFor,
  dashboardPathFor,
  hasLiveDashboard,
  initialsFor,
  roleLabelFor,
} from "./role-home";

describe("dashboard paths", () => {
  it("never sends a role to another role's dashboard", () => {
    expect(dashboardPathFor("candidate")).toBe("/dashboard");
    expect(dashboardPathFor("employer")).toBe("/employer/dashboard");
    expect(dashboardPathFor("admin")).toBe("/admin");
  });

  it("labels the admin dashboard distinctly", () => {
    expect(dashboardLabelFor("admin")).toBe("Admin dashboard");
    expect(dashboardLabelFor("candidate")).toBe("Dashboard");
    expect(dashboardLabelFor("employer")).toBe("Dashboard");
  });

  it("only links a dashboard that exists", () => {
    expect(hasLiveDashboard("candidate")).toBe(true);
    expect(hasLiveDashboard("admin")).toBe(true);
    // Ahmed owns the employer workspace; until it ships there is no route.
    expect(hasLiveDashboard("employer")).toBe(false);
  });

  it("labels roles for display", () => {
    expect(roleLabelFor("admin")).toBe("Administrator");
    expect(roleLabelFor("employer")).toBe("Employer");
    expect(roleLabelFor("candidate")).toBe("Candidate");
  });
});

describe("initials", () => {
  it("uses the first letters of a two-part name", () => {
    expect(initialsFor("Ayesha Khan", "a@example.com")).toBe("AK");
  });

  it("uses the first two letters of a single name", () => {
    expect(initialsFor("Ayesha", "a@example.com")).toBe("AY");
  });

  it("falls back to the email when there is no name", () => {
    expect(initialsFor(null, "hiring@acme.com")).toBe("HI");
    expect(initialsFor("", "someone@example.com")).toBe("SO");
  });

  it("handles an empty email without crashing", () => {
    expect(initialsFor(null, "")).toBe("?");
  });
});
