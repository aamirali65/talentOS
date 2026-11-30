import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/supabase/server";

type Tone = "default" | "hero";

/**
 * The session slot in the marketing header. Reading the session is a request
 * read, so it streams in behind Suspense and the rest of the page stays static
 * (Next 16 Cache Components).
 */
async function SessionControls({ tone }: { tone: Tone }) {
  // Declares the request-time read, so the prerender pass skips it instead of
  // complaining that the Supabase cookie helper called Date.now().
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    if (tone === "hero") {
      return (
        <Link
          href="/signup"
          className="inline-flex h-9 items-center rounded-full bg-white px-4 text-sm font-semibold text-espresso transition-colors duration-150 ease-standard hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Get started
        </Link>
      );
    }

    return (
      <div className="flex items-center gap-3 sm:gap-4">
        <Link
          href="/login"
          className="text-sm font-medium text-ink-secondary underline-offset-4 hover:text-ink hover:underline"
        >
          Sign in
        </Link>
        <Button asChild size="sm">
          <Link href="/signup">Create account</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <span
        className={
          tone === "hero"
            ? "hidden max-w-[18rem] truncate text-sm text-hero-ink-muted sm:inline"
            : "max-w-[18rem] truncate text-sm text-ink-secondary"
        }
      >
        {user.email}
      </span>
      <form action={signOutAction}>
        {tone === "hero" ? (
          <button
            type="submit"
            className="text-sm font-medium text-hero-ink-muted underline-offset-4 hover:text-hero-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Sign out
          </button>
        ) : (
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        )}
      </form>
    </div>
  );
}

export function SessionNav({ tone = "default" }: { tone?: Tone }) {
  return (
    <Suspense fallback={<div className="h-8 w-44" aria-hidden />}>
      <SessionControls tone={tone} />
    </Suspense>
  );
}
