import { defineConfig } from "@playwright/test";

/*
 * One worker, deliberately.
 *
 * Every test drives the same Supabase project and the same Next dev server. In
 * parallel, several tests sign in as the same account while the dev server is
 * still compiling routes, and assertions that are fine alone start timing out.
 * Serial execution costs about 20 seconds and removes that class of failure.
 * The application-level cause found this way — `signOut()` revoking every
 * session the user has — is fixed and covered by a regression test.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  timeout: 120_000,
  retries: 0,
  fullyParallel: false,
  workers: 1,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://localhost:3000",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    // Cold starts on this machine have taken longer than two minutes while
    // Next compiles the first route, and Playwright then reports a webServer
    // timeout rather than a test failure.
    timeout: 240_000,
  },
});
