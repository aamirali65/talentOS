/**
 * Server-side environment validation.
 *
 * Fails fast and names the missing variable exactly, so a misconfigured
 * environment surfaces as a loud error at startup instead of undefined values
 * drifting into queries. See task 1.5 in docs/LOOP_STATE.md.
 */

function read(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function required(name: string): string {
  const value = read(name);
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy .env.example to .env.local and set it before starting the app.`,
    );
  }
  return value;
}

function optional(name: string): string {
  return read(name);
}

export const env = {
  appUrl: required("NEXT_PUBLIC_APP_URL"),
  supabaseUrl: required("NEXT_PUBLIC_SUPABASE_URL"),
  supabasePublishableKey: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseServiceRoleKey: optional("SUPABASE_SERVICE_ROLE_KEY"),
  databaseUrl: optional("DATABASE_URL"),
  aiProvider: optional("AI_PROVIDER") || "none",
  aiApiKey: optional("AI_API_KEY"),
  aiModel: optional("AI_MODEL"),
};
