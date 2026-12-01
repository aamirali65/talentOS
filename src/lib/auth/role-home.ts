import type { UserRole } from "@/types";

/**
 * Where each role's dashboard lives. One table, used by the sign-in redirect,
 * the public navigation and the hero, so no screen can invent a different
 * answer for the same role.
 *
 * `employer` points at the employer workspace Ahmed owns; until those routes
 * exist the link is correct but unbuilt, which is recorded in docs/LOOP_STATE.md.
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
 * Whether that dashboard route actually exists yet.
 *
 * The employer workspace is Ahmed's to build, so an employer must not be given
 * a "Dashboard" button that lands on a 404. Until it ships, the employer header
 * shows the company name and the account menu instead of the button.
 */
export function hasLiveDashboard(role: UserRole): boolean {
  return role === "candidate" || role === "admin";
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
