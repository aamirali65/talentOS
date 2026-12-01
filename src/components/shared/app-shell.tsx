"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type AppNavItem = {
  label: string;
  href: string;
  /** Planned but unbuilt: shown as a quiet, non-clickable row, never a dead link. */
  disabled?: boolean;
};

type AppShellProps = {
  navItems: AppNavItem[];
  children: ReactNode;
};

/**
 * Shared app shell for the candidate, employer and admin route groups:
 * a quiet sidebar navigation plus the content column. Task 1.4.4.
 *
 * Below `md` the sidebar would squeeze the content into a strip, so it becomes
 * a disclosure behind a 44px menu button instead. Above `md` the shell is the
 * same sidebar as before.
 */
export function AppShell({ navItems, children }: AppShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string): boolean =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2 md:hidden">
        <span className="text-sm font-semibold tracking-tight text-ink">TalentOS</span>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="app-navigation"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          className="flex size-11 items-center justify-center rounded-md text-ink-secondary transition-colors duration-150 ease-standard hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {menuOpen ? (
            <X aria-hidden className="size-5" />
          ) : (
            <Menu aria-hidden className="size-5" />
          )}
        </button>
      </div>

      <aside
        id="app-navigation"
        aria-label="Primary"
        className={cn(
          "w-full shrink-0 flex-col gap-8 border-b border-line bg-surface p-4 md:flex md:w-60 md:border-r md:border-b-0",
          menuOpen ? "flex" : "hidden",
        )}
      >
        <nav aria-label="Primary">
          <ul className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = isActive(item.href);
              if (item.disabled) {
                return (
                  <li key={item.label}>
                    <span
                      aria-disabled="true"
                      className="flex h-9 items-center justify-between rounded-md px-3 text-sm font-medium text-ink-muted"
                    >
                      {item.label}
                      <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold">
                        Soon
                      </span>
                    </span>
                  </li>
                );
              }
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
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
      <main className="min-h-full w-full max-w-[1440px] flex-1">{children}</main>
    </div>
  );
}
