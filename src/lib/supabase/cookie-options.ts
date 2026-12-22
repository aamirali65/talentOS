import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * The options every Supabase session cookie is written with (task 8.1, finding
 * S-2 in `docs/SECURITY.md`).
 *
 * `@supabase/ssr` writes session cookies with `httpOnly: false` by default, so
 * an XSS could read the access and refresh tokens straight out of
 * `document.cookie`. Nothing in this application reads the session in the
 * browser — every read is server-side through `createServerSupabase()` or the
 * proxy — so the flag can be turned on without losing a capability.
 *
 * `secure` follows the environment: production is HTTPS, and the flag would
 * make the cookie unusable over plain HTTP in local development.
 *
 * Both writers import this: `src/lib/supabase/server.ts` (server actions and
 * route handlers) and `src/proxy.ts` (token refresh). Two copies would be a
 * silent downgrade the day one of them changed.
 */
export function sessionCookieOptions(): CookieOptionsWithName {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
