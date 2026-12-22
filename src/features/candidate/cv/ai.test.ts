import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/*
 * Task 8.1, finding S-8: the CV is read with the AI provider, and the prompt is
 * the only thing that leaves the server. This asserts on the request body that
 * would have gone to Google - not on the helper - so the wiring between
 * `readCvWithAi` and the redaction cannot come undone silently.
 */

// `@/lib/env` validates at module load and snapshots its values, so these must
// exist before `./ai` is imported.
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
process.env.AI_PROVIDER = "google";
process.env.AI_API_KEY = "test-key";

const ANSWER = JSON.stringify({ experience: [], education: [], skills: [] });

let readCvWithAi: typeof import("./ai").readCvWithAi;

beforeAll(async () => {
  ({ readCvWithAi } = await import("./ai"));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubProvider(bodies: string[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      bodies.push(String(init?.body ?? ""));
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: ANSWER }] } }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }),
  );
}

describe("readCvWithAi", () => {
  it("never sends the candidate's contact details to the provider", async () => {
    const bodies: string[] = [];
    stubProvider(bodies);

    const cv = [
      "Jane Doe",
      "jane.doe@example.co.uk",
      "+44 20 7946 0958",
      "https://jane.dev/portfolio",
      "",
      "Senior Engineer at Acme, 2019 - 2021. Skills: TypeScript, PostgreSQL.",
    ].join("\n");

    await readCvWithAi(cv);

    expect(bodies).toHaveLength(1);
    const prompt = (
      JSON.parse(bodies[0]) as {
        contents: Array<{ parts: Array<{ text: string }> }>;
      }
    ).contents[0].parts[0].text;

    expect(prompt).toContain("[email]");
    expect(prompt).toContain("[phone]");
    expect(prompt).toContain("[link]");
    expect(prompt).not.toContain("jane.doe@example.co.uk");
    expect(prompt).not.toContain("7946");
    expect(prompt).not.toContain("jane.dev");
    // The sections the extraction is for are untouched.
    expect(prompt).toContain("2019 - 2021");
    expect(prompt).toContain("Senior Engineer at Acme");
  });

  it("does not call the provider for text that is too short to be a CV", async () => {
    const bodies: string[] = [];
    stubProvider(bodies);

    await expect(readCvWithAi("Too short")).resolves.toBeNull();
    expect(bodies).toHaveLength(0);
  });
});
