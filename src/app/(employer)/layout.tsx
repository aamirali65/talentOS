import type { ReactNode } from "react";
import { AppShell, type AppNavItem } from "@/components/shared/app-shell";

const navItems: AppNavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Jobs", href: "/jobs" },
];

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return <AppShell navItems={navItems}>{children}</AppShell>;
}
