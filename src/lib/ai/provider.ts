import "server-only";

import { env } from "@/lib/env";

/**
 * One small provider surface (task 4.1): a single JSON-returning call, with a
 * timeout and no retries. Every caller treats a `null` as "the AI did not
 * answer" and falls back to the deterministic path, so an outage costs quality,
 * never a feature.
 *
 * The key is read from the environment and never logged. CV text is not logged
 * either: a failed call returns `null` and the caller decides what to show.
 */

export const AI_TIMEOUT_MS = 20_000;

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export function isAiConfigured(): boolean {
  return env.aiProvider === "google" && env.aiApiKey.length > 0;
}

export function aiModelName(): string {
  return env.aiModel || "gemini-flash-lite-latest";
}

export type JsonSchema = {
  type: "OBJECT";
  properties: Record<string, unknown>;
  required?: string[];
};

function isValid(value: unknown, schema: JsonSchema): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  for (const key of schema.required ?? []) {
    if (!(key in obj)) return false;
  }
  return true;
}

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
};

/**
 * Sends one prompt and asks for JSON in the given shape. Returns `null` when the
 * provider is not configured, times out, answers with an error, or returns
 * something that is not JSON - the caller never has to catch.
 */
export async function generateJson(
  prompt: string,
  schema: JsonSchema,
): Promise<unknown | null> {
  if (!isAiConfigured()) return null;

  let response: Response;
  try {
    response = await fetch(`${ENDPOINT}/${aiModelName()}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-goog-api-key": env.aiApiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0.2,
          maxOutputTokens: 2048,
        },
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return null;
  }

  if (!response.ok) return null;

  let body: GeminiResponse | null = null;
  try {
    body = (await response.json()) as GeminiResponse;
  } catch {
    return null;
  }

  const text =
    body?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    return null;
  }

  // Schema validation: the model is asked for JSON in the given shape, but
  // a malformed or partial answer must not reach the caller. A missing
  // required field degrades to null so the deterministic path takes over.
  if (!isValid(parsed, schema)) return null;
  return parsed;
}
