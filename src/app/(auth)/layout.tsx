import type { ReactNode } from "react";
import { SkipLink } from "@/components/shared/skip-link";

/**
 * Auth route group layout. Task 1.4.2 — Phase 1 foundation.
 * Auth screens sit in a narrow column; the card itself carries the actions.
 * The auth screens are short, but the same skip link keeps the keyboard order
 * the same shape as every other screen.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <main
        id="main"
        tabIndex={-1}
        className="flex min-h-full flex-1 items-center justify-center px-6 py-24"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>
    </>
  );
}
