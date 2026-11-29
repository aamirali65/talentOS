import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell, type AppNavItem } from "@/components/shared/app-shell";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";

const navItems: AppNavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Saved jobs", href: "/saved-jobs" },
];

/**
 * Role guard for the candidate group (task 2.4). The role is read from
 * `profiles` on the server, so a crafted session cannot promote itself into
 * this area. `proxy.ts` only handles the signed-out case optimistically; this
 * is the check that counts.
 */
export default async function CandidateLayout({ children }: { children: ReactNode }) {
  const result = await requireRoleForCurrentUser(["candidate"]);

  if (!result.allowed) {
    redirect(result.reason === "unauthenticated" ? "/login" : "/");
  }

  return <AppShell navItems={navItems}>{children}</AppShell>;
}
