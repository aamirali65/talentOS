import type { ReactNode } from "react";

/**
 * Auth route group layout. Task 1.4.2 — Phase 1 foundation.
 * Auth screens sit in a narrow column; the card itself carries the actions.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
