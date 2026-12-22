import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * Task 8.1, finding S-2 in docs/SECURITY.md: `@supabase/ssr` writes session
 * cookies with `httpOnly: false` unless it is told otherwise, so the access and
 * refresh tokens were readable from `document.cookie` by any script on the page.
 *
 * These assert the flag on the cookie the browser actually stored — not on the
 * code that sets it — and then that the session still works, because an
 * httpOnly cookie the server cannot read would be a worse bug than the one
 * being fixed.
 */

const email = process.env.E2E_USER_EMAIL ?? "";
const password = process.env.E2E_USER_PASSWORD ?? "";
const skipReason = "Candidate credentials not set.";

test("the session cookie is httpOnly and invisible to scripts", async ({
  page,
  context,
}) => {
  test.skip(!email || !password, skipReason);

  await sharedSignIn(page, email, password);

  const sessionCookies = (await context.cookies()).filter((cookie) =>
    cookie.name.startsWith("sb-"),
  );
  expect(sessionCookies.length, "the signed-in session is a cookie").toBeGreaterThan(0);
  for (const cookie of sessionCookies) {
    expect(cookie.httpOnly, `${cookie.name} is httpOnly`).toBe(true);
    expect(cookie.sameSite, `${cookie.name} is SameSite`).toBe("Lax");
    expect(cookie.path, `${cookie.name} applies to the whole app`).toBe("/");
    expect(cookie.value.length, `${cookie.name} carries data`).toBeGreaterThan(0);
  }

  // The same cookies, as a script on the page sees them.
  const visible = await page.evaluate(() => document.cookie);
  expect(visible).not.toMatch(/sb-/);
  expect(visible).not.toMatch(/auth-token/i);

  // And the session is still usable server-side on a fresh request.
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).not.toHaveURL(/\/login/);
});

test("signing out leaves no session cookie behind", async ({ page, context }) => {
  test.skip(!email || !password, skipReason);

  await sharedSignIn(page, email, password);
  await page.goto("/dashboard");
  await expect(
    (await context.cookies()).some(
      (cookie) => cookie.name.startsWith("sb-") && cookie.value.length > 0,
    ),
  ).toBe(true);

  await page.getByRole("banner").locator("summary").click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/localhost:3000\/$/);

  // Stronger than the existing check in auth.spec.ts, which looks for a name
  // containing "auth-token": every `sb-` cookie the session wrote must be gone
  // or emptied, including the chunked parts and the PKCE verifier.
  const remaining = (await context.cookies()).filter(
    (cookie) => cookie.name.startsWith("sb-") && cookie.value.length > 0,
  );
  expect(remaining.map((cookie) => cookie.name)).toEqual([]);

  // The server guard agrees: a protected route now sends the visitor away.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
