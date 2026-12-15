import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionCookieOptions } from "./cookie-options";

/*
 * Task 8.1, finding S-2: the session cookie must not be readable from
 * `document.cookie`. The library's default is `httpOnly: false`, so this pins
 * the override both writers import.
 */
describe("sessionCookieOptions", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("keeps the session out of reach of scripts", () => {
    const options = sessionCookieOptions();

    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(options.path).toBe("/");
  });

  it("only sets Secure in production, where the app is served over HTTPS", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(sessionCookieOptions().secure).toBe(false);

    vi.stubEnv("NODE_ENV", "production");
    expect(sessionCookieOptions().secure).toBe(true);
  });
});
