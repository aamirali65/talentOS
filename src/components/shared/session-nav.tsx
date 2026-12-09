import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown, LayoutDashboard } from "lucide-react";
import { signOutAction } from "@/features/auth/actions";
import {
  dashboardLabelFor,
  dashboardPathFor,
  hasLiveDashboard,
  initialsFor,
  roleLabelFor,
} from "@/lib/auth/role-home";
import { getSessionProfile, type SessionProfile } from "@/lib/auth/session-profile";
import { cn } from "@/lib/utils";

type Tone = "default" | "hero";

const MENU_LINK =
  "flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Soon({ children }: { children: string }) {
  return (
    <span
      aria-disabled="true"
      className="flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm text-ink-muted"
    >
      {children}
      <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold">
        Soon
      </span>
    </span>
  );
}

/**
 * The signed-out slot. Kept as its own component because the marketing header
 * prerenders it as the Suspense fallback: a guest gets real buttons in the
 * static HTML, and a signed-in visitor's controls replace them on the wire.
 */
export function GuestControls({ tone = "default" }: { tone?: Tone }) {
  const hero = tone === "hero";

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/login"
        className={cn(
          "rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-offset-2",
          hero
            ? "text-hero-ink-muted hover:bg-white/10 hover:text-hero-ink focus-visible:outline-white"
            : "text-ink-secondary hover:bg-sunken hover:text-ink focus-visible:outline-brand",
        )}
      >
        Sign in
      </Link>
      <Link
        href="/signup"
        className={cn(
          "inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-offset-2",
          hero
            ? "bg-white text-espresso hover:bg-cream focus-visible:outline-white"
            : "bg-brand text-white hover:bg-brand-hover focus-visible:outline-brand",
        )}
      >
        Get started
      </Link>
    </div>
  );
}

/**
 * The session slot in the public header. It renders by role, never by "is there
 * a user": a candidate must not be offered the employer dashboard, and an admin
 * must not be offered the candidate one.
 *
 * The menu is a native `<details>` disclosure, so it works before hydration and
 * needs no dropdown library.
 */
export function SessionNav({
  session,
  tone = "default",
}: {
  session: SessionProfile | null;
  tone?: Tone;
}) {
  const hero = tone === "hero";

  if (!session) {
    return <GuestControls tone={tone} />;
  }

  const name = session.fullName?.trim() || session.email;
  const initials = initialsFor(session.fullName, session.email);
  const dashboardHref = dashboardPathFor(session.role);
  const dashboardLive = hasLiveDashboard(session.role);
  const subtitle = session.companyName
    ? `${roleLabelFor(session.role)} - ${session.companyName}`
    : roleLabelFor(session.role);

  return (
    <div className="flex items-center gap-2">
      {dashboardLive ? (
        <Link
          href={dashboardHref}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4",
            hero
              ? "bg-white text-espresso hover:bg-cream focus-visible:outline-white"
              : "bg-brand text-white hover:bg-brand-hover focus-visible:outline-brand",
          )}
        >
          <LayoutDashboard aria-hidden className="size-4" />
          {dashboardLabelFor(session.role)}
        </Link>
      ) : (
        <span
          className={cn(
            "hidden max-w-40 truncate text-sm font-semibold sm:block",
            hero ? "text-hero-ink" : "text-ink",
          )}
        >
          {session.companyName ?? name}
        </span>
      )}

      <details className="group relative">
        <summary
          className={cn(
            "flex cursor-pointer list-none items-center gap-1.5 rounded-full p-0.5 transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden",
            hero ? "focus-visible:outline-white" : "focus-visible:outline-brand",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-9 place-items-center rounded-full text-xs font-semibold",
              hero
                ? "bg-white/15 text-hero-ink ring-1 ring-white/25"
                : "bg-espresso text-cream",
            )}
          >
            {initials}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 transition-transform duration-150 ease-standard group-open:rotate-180",
              hero ? "text-hero-ink-muted" : "text-ink-secondary",
            )}
          />
          <span className="sr-only">Account menu for {name}</span>
        </summary>

        <div className="absolute right-0 z-30 mt-2 w-64 rounded-lg border border-line bg-surface p-1.5 shadow-overlay">
          <div className="border-b border-line px-3 pt-1.5 pb-2.5">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-muted">{subtitle}</p>
          </div>

          <div className="flex flex-col py-1">
            {session.role === "candidate" ? (
              <>
                <Link href="/profile" className={MENU_LINK}>
                  My profile
                </Link>
                <Link href="/profile/cv" className={MENU_LINK}>
                  CV and analysis
                </Link>
              </>
            ) : null}
            {session.role === "candidate" ? (
              <Link href="/settings" className={MENU_LINK}>
                Account settings
              </Link>
            ) : (
              <Soon>Account settings</Soon>
            )}
            {session.role === "candidate" ? (
              <Link href="/notifications" className={MENU_LINK}>
                Notifications
              </Link>
            ) : null}
          </div>

          <form action={signOutAction} className="border-t border-line pt-1">
            <button
              type="submit"
              className={cn(
                MENU_LINK,
                "w-full text-left font-medium text-ink hover:bg-brand-soft",
              )}
            >
              Sign out
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}

/**
 * The session slot as the page consumes it: a request-time read, so it lives
 * inside a Suspense boundary and the rest of the marketing page stays static.
 */
export async function SessionNavSlot({ tone = "default" }: { tone?: Tone }) {
  await connection();
  const session = await getSessionProfile();
  return <SessionNav session={session} tone={tone} />;
}
