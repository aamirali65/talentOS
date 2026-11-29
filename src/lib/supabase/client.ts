import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Browser Supabase client. Uses the publishable key only — never a service-role
 * key. RLS is the authorization boundary, so the anon key is safe here.
 */
export const supabase: SupabaseClient = createClient(
  env.supabaseUrl,
  env.supabasePublishableKey,
);
