import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts`. This proxy refreshes the
 * Supabase session cookie and applies an OPTIMISTIC redirect for signed-out
 * users on app routes. It is not the authorization boundary: role checks run
 * server-side in src/lib/auth via requireRole* (API_CONTRACT.md §5).
 */

const LOGIN_PATH = "/login";

// Routes that need a session. Finalised with the auth flows (tasks 2.3/2.4).
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/settings",
  "/admin",
  "/employer",
  "/onboarding",
  "/profile",
];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        if (process.env.NODE_ENV !== "production") {
          console.log(
            "[proxy] setAll",
            request.nextUrl.pathname,
            cookiesToSet.map((c) => `${c.name}:len${c.value.length}`).join(","),
          );
        }
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Only treat "no session at all" as signed out. If the session cookie exists
  // but this validation call failed (a timeout, a brief network blip), bouncing
  // to the login page would log a signed-in user out for no reason. The server
  // guard in each protected layout is the real decision; this is optimistic.
  const hasSessionCookie = request.cookies
    .getAll()
    .some(
      (cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"),
    );

  if (!user && !hasSessionCookie && isProtected(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
