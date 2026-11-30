import type { ReactNode } from "react";

/**
 * Marketing route group layout. Task 1.4 — Phase 1 foundation.
 *
 * The page owns its single `<main>`; this layout only provides the column so a
 * marketing page can put a header and footer outside the main landmark.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col">{children}</div>;
}
