"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AppNavItem = {
  label: string;
  href: string;
};

type AppShellProps = {
  navItems: AppNavItem[];
  children: ReactNode;
};

/**
 * Shared app shell for the candidate, employer and admin route groups:
 * a quiet sidebar navigation plus the content column. Task 1.4.4.
 */
export function AppShell({ navItems, children }: AppShellProps) {
  const pathname = usePathname();

  const isActive = (href: string): boolean =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-full flex-1">
      <aside
        aria-label="Primary"
        className="flex w-60 shrink-0 flex-col gap-8 border-r border-line bg-surface p-4"
      >
        <nav aria-label="Primary">
          <ul className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center rounded-md px-3 text-sm font-medium",
                      active
                        ? "bg-brand-soft text-ink"
                        : "text-ink-secondary hover:bg-brand-soft/50 hover:text-ink",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <main className="min-h-full max-w-[1440px] flex-1">{children}</main>
    </div>
  );
}
