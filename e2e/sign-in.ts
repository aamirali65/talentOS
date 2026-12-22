import { expect, type Page } from "@playwright/test";

/**
 * The authenticated landing a complete account can reach: its own workspace
 * (`/dashboard`, `/employer/dashboard`, `/admin`), `/onboarding` while the
 * essentials are missing, or `/` for an account the role logic sends home.
 */
export const AUTH_LANDING =
  /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding|admin|employer\/dashboard)?$/;

/**
 * Sign in and wait for an authenticated landing.
 *
 * The shared Supabase project intermittently refuses a sign-in under load
 * (recorded in docs/LOOP_STATE.md, iterations 24/26): the sign-in click lands
 * back on /login with no error. The documented pattern is to retry the same
 * steps, so that provider flake is absorbed here and a test still only passes
 * on a real sign-in. Every spec's local helper delegates to this one.
 */
export async function signIn(page: Page, email: string, password: string) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    try {
      await expect(page).toHaveURL(AUTH_LANDING, { timeout: 45_000 });
      return;
    } catch {
      if (!page.url().includes("/login"))
        throw new Error("Sign-in landed somewhere unexpected.");
    }
  }
  throw new Error("Sign-in did not land on an authenticated page after 3 attempts.");
}
