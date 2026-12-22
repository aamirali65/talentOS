import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell, type AppNavItem } from "@/components/shared/app-shell";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import { getSessionProfile } from "@/lib/auth/session-profile";

const navItems: AppNavItem[] = [
  { label: "Dashboard", href: "/employer/dashboard", icon: "dashboard" },
  { label: "Company", href: "/employer/company", icon: "company" },
  { label: "Shortlist", href: "/employer/shortlist", icon: "users" },
  { label: "Candidates", href: "/employer/candidates", icon: "users" },
  { label: "Saved", href: "/employer/saved-candidates", icon: "saved" },
  { label: "Interviews", href: "/employer/interviews", icon: "applications" },
  { label: "Jobs", href: "/employer/jobs", icon: "jobs" },
];

/**
 * Role guard for the employer group (R-001, updated by R-002). The role is read
 * from `profiles` on the server, so a crafted session cannot promote itself into
 * this area. `proxy.ts` only handles the signed-out case optimistically; this
 * is the check that counts.
 *
 * Each refusal is handled differently on purpose: only `unauthenticated` means
 * "go and sign in". A suspended account is told why on the onboarding screen,
 * the wrong role goes home quietly, and a failed read is surfaced as an error
 * rather than disguised as a logout.
 */
export default async function EmployerLayout({ children }: { children: ReactNode }) {
  // Every page in this group depends on the session, so declare the read as
  // request-time rather than letting Next prerender a shell it cannot fill.
  await connection();
  const result = await requireRoleForCurrentUser(["employer"]);

  if (!result.allowed) {
    if (result.reason === "unauthenticated") redirect("/login");
    if (result.reason === "suspended") redirect("/onboarding");
    if (result.reason === "forbidden") redirect("/");
    throw new Error("Could not load your account.");
  }

  return (
    <AppShell navItems={navItems} session={await getSessionProfile()}>
      {children}
    </AppShell>
  );
}
