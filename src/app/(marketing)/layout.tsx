import type { ReactNode } from "react";

/**
 * Marketing route group layout. Task 1.4 — Phase 1 foundation.
 * Marketing pages may centre a headline; the app never centres body content.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <main className="flex flex-1 flex-col">{children}</main>;
}
