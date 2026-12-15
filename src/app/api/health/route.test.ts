import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * `/api/health` is public. It answers "up" and "can it reach the database" and
 * must not answer "which variable did you forget" — task 8.1, finding S-11 in
 * docs/SECURITY.md. These tests pin the shape of the body so a future edit
 * cannot put the variable names back on the wire.
 */

// The route imports `@/lib/env`, which validates at module load, so these have
// to exist before the import. They are not the subject of any test below.
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";

const { GET } = await import("./route");

const bodyOf = async (response: Response) => (await response.json()) as unknown;

describe("GET /api/health", () => {
  let errorLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    errorLog.mockRestore();
  });

  it("reports degraded without naming the missing variables", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("DATABASE_URL", "");

    const response = await GET();
    const body = await bodyOf(response);
    const wire = JSON.stringify(body);

    expect(response.status).toBe(503);
    expect(body).toEqual({
      status: "degraded",
      checks: {
        app: { status: "ok" },
        database: { status: "degraded" },
      },
    });
    expect(wire).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY|DATABASE_URL/);
    expect(wire).not.toMatch(/missing|environment variable/i);

    // The cause is not lost: an operator reads it in the server log.
    const logged = errorLog.mock.calls.flat().join(" ");
    expect(logged).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(logged).toContain("DATABASE_URL");
  });

  it("reports ok when the database answers", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-key");
    vi.stubEnv("DATABASE_URL", "postgres://example");
    const fetchMock = vi.fn(async () => new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET();
    const body = await bodyOf(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      status: "ok",
      checks: { database: { status: "ok" } },
    });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://project.supabase.co/rest/v1/");
    expect((init.headers as Record<string, string>).apikey).toBe("service-role-key");
  });

  it("reports degraded, without the upstream status, when the database refuses", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-key");
    vi.stubEnv("DATABASE_URL", "postgres://example");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("no", { status: 500 })),
    );

    const response = await GET();
    const body = (await bodyOf(response)) as {
      checks: { database: Record<string, unknown> };
    };

    expect(response.status).toBe(503);
    expect(body.checks.database).toEqual({ status: "degraded" });
    expect(JSON.stringify(body)).not.toContain("500");
    expect(errorLog.mock.calls.flat().join(" ")).toContain("HTTP 500");
  });
});
