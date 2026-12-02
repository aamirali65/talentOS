import Link from "next/link";
import { SessionNavSlot } from "./session-nav";

/**
 * The signed-out/signed-in header for the public pages that are not the landing
 * page: flat, sticky, and the same logo treatment as the app frame. It reads the
 * session, so the page that mounts it is request-time.
 */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-6 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-md text-sm font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-burnt text-xs font-bold text-espresso">
            T
          </span>
          <span>TalentOS</span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1">
          <Link
            href="/jobs"
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors duration-150 ease-standard hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Jobs
          </Link>
        </nav>

        <div className="ml-auto">
          <SessionNavSlot />
        </div>
      </div>
    </header>
  );
}
