import type { UserRole } from "@/types";

/**
 * Where each role's dashboard lives. One table, used by the sign-in redirect,
 * the public navigation and the hero, so no screen can invent a different
 * answer for the same role.
 *
 * `employer` points at the employer workspace Ahmed owns. All three routes
 * exist as of the integration merge (2026-12-11).
 */
const DASHBOARD_PATHS: Record<UserRole, string> = {
  candidate: "/dashboard",
  employer: "/employer/dashboard",
  admin: "/admin",
};

export function dashboardPathFor(role: UserRole): string {
  return DASHBOARD_PATHS[role] ?? "/";
}

/**
 * Whether that dashboard route actually exists.
 *
 * Every role's dashboard is built now, so the header may link it. The check
 * stays exhaustive on purpose: a value that is not one of the three known roles
 * must never get a link built from a path the table does not contain.
 */
export function hasLiveDashboard(role: UserRole): boolean {
  return role === "candidate" || role === "employer" || role === "admin";
}

export function dashboardLabelFor(role: UserRole): string {
  return role === "admin" ? "Admin dashboard" : "Dashboard";
}

export function roleLabelFor(role: UserRole): string {
  if (role === "admin") return "Administrator";
  if (role === "employer") return "Employer";
  return "Candidate";
}

/** Two initials from a name, falling back to the email's first characters. */
export function initialsFor(name: string | null, email: string): string {
  const source = (name ?? "").trim() || email.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2);
  return letters.toUpperCase() || "?";
}
