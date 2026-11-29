import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/supabase/server";

/**
 * The session slot in the marketing header. Reading the session is a request
 * read, so it streams in behind Suspense and the rest of the page stays static
 * (Next 16 Cache Components).
 */
async function SessionControls() {
  // Declares the request-time read, so the prerender pass skips it instead of
  // complaining that the Supabase cookie helper called Date.now().
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-4">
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
    <div className="flex items-center gap-4">
      <span className="max-w-[18rem] truncate text-sm text-ink-secondary">
        {user.email}
      </span>
      <form action={signOutAction}>
        <Button type="submit" variant="outline" size="sm">
          Sign out
        </Button>
      </form>
    </div>
  );
}

export function SessionNav() {
  return (
    <Suspense fallback={<div className="h-8 w-44" aria-hidden />}>
      <SessionControls />
    </Suspense>
  );
}
