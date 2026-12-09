import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell, type AppNavItem } from "@/components/shared/app-shell";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import { getSessionProfile } from "@/lib/auth/session-profile";

const navItems: AppNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  { label: "Users", href: "/admin/users", icon: "users" },
  { label: "Companies", href: "/admin/companies", icon: "company" },
  { label: "Job moderation", href: "/admin/jobs", icon: "jobs" },
  { label: "Catalogue", href: "/admin/categories", icon: "categories" },
  { label: "Reports", href: "/admin/reports", icon: "reports" },
  { label: "Analytics", href: "/admin/analytics", icon: "analytics" },
  { label: "Audit logs", href: "/admin/audit", icon: "audit" },
  { label: "System health", href: "/admin/health", icon: "health" },
  { label: "Settings", href: "/admin/settings", icon: "settings", disabled: true },
];

/**
 * Role guard for the admin group (task 2.4). Admin is the one role a signup can
 * never create and a user can never grant themselves; this reads the value from
 * `profiles` rather than trusting any client state.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await connection();
  const result = await requireRoleForCurrentUser(["admin"]);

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
