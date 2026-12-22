"use client";

import Link from "next/link";
import { SkipLink } from "@/components/shared/skip-link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  BadgeCheck,
  Bell,
  Bookmark,
  Briefcase,
  ChartColumn,
  ChevronDown,
  ChevronRight,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  Send,
  Settings,
  Tags,
  TrendingUp,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { signOutAction } from "@/features/auth/actions";
import { activeHrefFor } from "@/lib/nav/active-path";
import { breadcrumbsFor } from "@/lib/nav/breadcrumbs";
import { initialsFor, roleLabelFor } from "@/lib/auth/role-home";
import type { SessionProfile } from "@/lib/auth/session-profile";
import { cn } from "@/lib/utils";

export type AppNavIcon =
  | "dashboard"
  | "profile"
  | "cv"
  | "applications"
  | "notifications"
  | "saved"
  | "users"
  | "company"
  | "jobs"
  | "categories"
  | "reports"
  | "analytics"
  | "audit"
  | "health"
  | "settings";

const ICONS: Record<AppNavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  profile: User,
  cv: FileText,
  applications: Send,
  notifications: Bell,
  saved: Bookmark,
  users: Users,
  company: BadgeCheck,
  jobs: Briefcase,
  categories: Tags,
  reports: ChartColumn,
  analytics: TrendingUp,
  audit: History,
  health: Activity,
  settings: Settings,
};

export type AppNavItem = {
  label: string;
  href: string;
  icon?: AppNavIcon;
  /** Planned but unbuilt: shown as a quiet, non-clickable row, never a dead link. */
  disabled?: boolean;
};

type AppShellProps = {
  navItems: AppNavItem[];
  /** Omitted by a caller that has not read the account yet; the bar just omits it. */
  session?: SessionProfile | null;
  children: ReactNode;
};

const ROW =
  "flex h-9 items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Navigation({
  navItems,
  onNavigate,
}: {
  navItems: AppNavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const activeHref = activeHrefFor(
    pathname,
    navItems.filter((item) => !item.disabled).map((item) => item.href),
  );

  return (
    <ul className="flex flex-col gap-0.5">
      {navItems.map((item) => {
        const Icon = item.icon ? ICONS[item.icon] : null;

        if (item.disabled) {
          return (
            <li key={item.label}>
              <span aria-disabled="true" className={cn(ROW, "text-ink-muted")}>
                {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
                <span className="truncate">{item.label}</span>
                <span className="ml-auto rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold">
                  Soon
                </span>
              </span>
            </li>
          );
        }

        const active = item.href === activeHref;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                ROW,
                active
                  ? "bg-brand-soft font-semibold text-ink"
                  : "text-ink-secondary hover:bg-sunken hover:text-ink",
              )}
            >
              {Icon ? (
                <Icon
                  aria-hidden
                  className={cn("size-4 shrink-0", active && "text-brand")}
                />
              ) : null}
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Breadcrumbs({ navItems }: { navItems: AppNavItem[] }) {
  const pathname = usePathname();
  const crumbs = breadcrumbsFor(pathname, navItems);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => {
          const current = index === crumbs.length - 1;
          return (
            <li key={crumb.href} className="flex min-w-0 items-center gap-1.5">
              {index > 0 ? (
                <ChevronRight aria-hidden className="size-3.5 shrink-0 text-ink-muted" />
              ) : null}
              {current ? (
                <span aria-current="page" className="truncate font-semibold text-ink">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className="truncate rounded text-ink-secondary transition-colors duration-150 ease-standard hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function AccountMenu({ session }: { session: SessionProfile }) {
  const name = session.fullName?.trim() || session.email;
  const subtitle = session.companyName
    ? `${roleLabelFor(session.role)} - ${session.companyName}`
    : roleLabelFor(session.role);

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-espresso text-xs font-semibold text-cream"
        >
          {initialsFor(session.fullName, session.email)}
        </span>
        <span className="hidden min-w-0 flex-col text-left sm:flex">
          <span className="max-w-40 truncate text-sm font-semibold text-ink">{name}</span>
          <span className="max-w-40 truncate text-[11px] text-ink-muted">{subtitle}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-ink-muted transition-transform duration-150 ease-standard group-open:rotate-180"
        />
        <span className="sr-only">Account menu for {name}</span>
      </summary>

      <div className="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-line bg-surface p-1.5 shadow-overlay">
        <div className="border-b border-line px-3 pt-1.5 pb-2.5">
          <p className="truncate text-sm font-semibold text-ink">{name}</p>
          <p className="truncate text-xs text-ink-muted">{session.email}</p>
          <p className="mt-1 text-xs text-ink-secondary">{subtitle}</p>
        </div>

        <div className="flex flex-col py-1">
          <Link
            href="/"
            className="flex items-center rounded-md px-3 py-2 text-sm text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            View public site
          </Link>
        </div>

        <form action={signOutAction} className="border-t border-line pt-1">
          <button
            type="submit"
            className="flex w-full items-center rounded-md px-3 py-2 text-left text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}

/**
 * Shared frame for the candidate, employer and admin areas: a quiet sidebar,
 * a top bar carrying the trail and the account, and the content column.
 *
 * Below `md` the sidebar becomes a disclosure behind a 44px menu button, so the
 * content keeps the full width instead of being squeezed into a strip.
 */
export function AppShell({ navItems, session, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-full flex-1">
      {/* Keyboard users meet this before the sidebar; without it every screen
          required tabbing through the whole navigation to reach the content. */}
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="border-b border-line px-4 py-4">
          <Link
            href="/"
            className="flex items-center rounded-md text-sm font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span>TalentOS</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <Navigation navItems={navItems} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas px-4 md:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="app-navigation"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            className="flex size-9 items-center justify-center rounded-md text-ink-secondary transition-colors duration-150 ease-standard hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:hidden"
          >
            {menuOpen ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
          </button>

          <Breadcrumbs navItems={navItems} />

          <div className="ml-auto flex items-center gap-2">
            {session ? <AccountMenu session={session} /> : null}
          </div>
        </header>

        {menuOpen ? (
          <div
            id="app-navigation"
            className="border-b border-line bg-surface px-3 py-3 md:hidden"
          >
            <Navigation navItems={navItems} onNavigate={() => setMenuOpen(false)} />
          </div>
        ) : null}

        <main id="main" tabIndex={-1} className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
