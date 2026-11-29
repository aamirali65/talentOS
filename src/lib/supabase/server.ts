import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Server Supabase client using the publishable key with no persisted session.
 * RLS still applies — use this for reads and writes on behalf of the signed-in
 * user only after passing a session access token explicitly.
 */
export function createServerClient(accessToken?: string): SupabaseClient {
  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}
