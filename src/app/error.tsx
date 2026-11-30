"use client";

import { Button } from "@/components/ui/button";

/**
 * Error boundary for the whole app (docs/DESIGN_SYSTEM.md §9, "Empty, loading,
 * error"): what failed, what to do, one retry control. No stack trace, no bare
 * "Error". A failed authorization read lands here on purpose instead of
 * pretending the user was signed out.
 */
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-ink">Something went wrong</h1>
        <p className="text-base text-ink-secondary">
          This page could not be loaded. It is usually temporary.
        </p>
      </div>
      <div>
        <Button onClick={() => reset()}>Try again</Button>
      </div>
    </main>
  );
}
