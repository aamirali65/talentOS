import type { ReactNode } from "react";
import { SkipLink } from "@/components/shared/skip-link";

/**
 * Marketing route group layout. Task 1.4 — Phase 1 foundation.
 *
 * The page owns its single `<main>`; this layout only provides the column so a
 * marketing page can put a header and footer outside the main landmark. The
 * skip link lives here because the header is part of the page, and a keyboard
 * user should not have to tab through it on every route.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SkipLink />
      {children}
    </div>
  );
}
