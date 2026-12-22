import "server-only";

import { cookies } from "next/headers";
import { createServerClient as createSsrClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";

/**
 * Cookie-bound Supabase client for Server Components, Server Actions and Route
 * Handlers. Reads the user's session from cookies, so queries run with the
 * user's identity and RLS applies.
 */
export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createSsrClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Session refresh is handled by proxy.ts instead.
        }
      },
    },
  });
}

/**
 * Stateless client bound to an explicit access token. Used by route handlers
 * that receive a bearer token rather than a cookie session.
 */
export function createServerClient(accessToken?: string): SupabaseClient {
  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}

/**
 * The signed-in user, or null. Always verify on the server; never trust a
 * client-supplied identity.
 */
export async function getCurrentUser() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}
