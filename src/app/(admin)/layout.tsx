import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell, type AppNavItem } from "@/components/shared/app-shell";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";

const navItems: AppNavItem[] = [
  { label: "Dashboard", href: "/admin" },
  { label: "User management", href: "/admin/users", disabled: true },
  { label: "Company verification", href: "/admin/companies", disabled: true },
  { label: "Job moderation", href: "/admin/jobs", disabled: true },
  { label: "Categories and skills", href: "/admin/categories", disabled: true },
  { label: "Reports and analytics", href: "/admin/reports", disabled: true },
  { label: "Audit logs", href: "/admin/audit", disabled: true },
  { label: "Settings", href: "/admin/settings", disabled: true },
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

  return <AppShell navItems={navItems}>{children}</AppShell>;
}
