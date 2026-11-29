import { NextResponse } from "next/server";
import { env } from "@/lib/env";

const REQUIRED_DATABASE_KEYS = ["SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL"];

export async function GET() {
  const checks: {
    app: { status: "ok" };
    database: { status: "ok" | "degraded"; detail?: string };
  } = {
    app: { status: "ok" },
    database: { status: "ok" },
  };

  const missing = REQUIRED_DATABASE_KEYS.filter((key) => !process.env[key]?.trim());

  if (missing.length > 0) {
    checks.database = {
      status: "degraded",
      detail: `Missing required environment variable: ${missing.join(", ")}`,
    };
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
      checks.database = response.ok
        ? { status: "ok" }
        : { status: "degraded", detail: `HTTP ${response.status}` };
    } catch (error) {
      checks.database = {
        status: "degraded",
        detail: error instanceof Error ? error.message : "unreachable",
      };
    }
  }

  const status = checks.database.status === "ok" ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      checks: {
        app: checks.app,
        database: checks.database,
      },
    },
    { status: status === "ok" ? 200 : 503 },
  );
}
