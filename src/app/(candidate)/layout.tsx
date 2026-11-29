import type { ReactNode } from "react";
import { AppShell, type AppNavItem } from "@/components/shared/app-shell";

const navItems: AppNavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Saved jobs", href: "/saved-jobs" },
];

export default function CandidateLayout({ children }: { children: ReactNode }) {
  return <AppShell navItems={navItems}>{children}</AppShell>;
}
