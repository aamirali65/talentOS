import { NextResponse } from "next/server";
import { env } from "@/lib/env";

const REQUIRED_DATABASE_KEYS = ["SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL"];

/**
 * Public liveness and readiness probe.
 *
 * It answers two questions — is the app up, and can it reach its database — and
 * nothing else. It used to answer a third: which environment variable was
 * missing, by name, to anyone who asked, because this route has no
 * authentication. That is task 8.1, finding S-11 in `docs/SECURITY.md`.
 *
 * The named cause still exists; it goes to the server log, and an
 * administrator sees the configuration on `/admin/health`, which is behind the
 * admin role. The response shape (`status`, `checks.app`, `checks.database`) is
 * unchanged so a monitor that reads it keeps working.
 */
export async function GET() {
  const missing = REQUIRED_DATABASE_KEYS.filter((key) => !process.env[key]?.trim());
  let databaseOk = false;

  if (missing.length > 0) {
    console.error(
      `[health] database check is not configured: missing ${missing.join(", ")}`,
    );
  } else {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
    try {
      const response = await fetch(`${env.supabaseUrl}/rest/v1/`, {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        cache: "no-store",
      });
      databaseOk = response.ok;
      if (!databaseOk) {
        console.error(`[health] database probe answered HTTP ${response.status}`);
      }
    } catch (error) {
      console.error(
        `[health] database probe failed: ${error instanceof Error ? error.message : "unreachable"}`,
      );
    }
  }

  const status = databaseOk ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      checks: {
        app: { status: "ok" },
        database: { status: okOrDegraded(databaseOk) },
      },
    },
    { status: databaseOk ? 200 : 503 },
  );
}

function okOrDegraded(ok: boolean): "ok" | "degraded" {
  return ok ? "ok" : "degraded";
}
