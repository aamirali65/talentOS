import type { ReactNode } from "react";

/**
 * Candidate route group layout. Task 1.4.3 — Phase 1 foundation.
 * App shell: content area filling the viewport; sidebar and navigation land
 * with the navigation work under task 1.4.
 */
export default function CandidateLayout({ children }: { children: ReactNode }) {
  return <main className="min-h-full flex-1">{children}</main>;
}
