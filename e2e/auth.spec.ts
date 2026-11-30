import { expect, test } from "@playwright/test";

/*
 * Authentication flows against the real Supabase project (task 2.3).
 *
 * These tests sign in as an existing account, so they need credentials that are
 * deliberately NOT committed: this repository is public, and a password in a
 * spec file is a password. Set both variables to run them:
 *
 *   E2E_USER_EMAIL=... E2E_USER_PASSWORD=... npx playwright test e2e/auth.spec.ts
 *
 * Without them the signing-in tests skip and only the anonymous checks run.
 */
const email = process.env.E2E_USER_EMAIL ?? "";
const password = process.env.E2E_USER_PASSWORD ?? "";
const hasCredentials = email !== "" && password !== "";
const skipReason = "Set E2E_USER_EMAIL and E2E_USER_PASSWORD to run sign-in tests.";

test("signup page offers both roles and never an admin option", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(2);
  await expect(page.getByRole("radio", { name: /admin/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByText("I am hiring", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /I am hiring/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
});

test("signed-out visitor is sent to the login page with a return path", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("login rejects a wrong password with a readable message", async ({ page }) => {
  test.skip(!hasCredentials, skipReason);

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(`${password}-wrong`);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("login with a confirmed account sets a session cookie", async ({
  page,
  context,
}) => {
  test.skip(!hasCredentials, skipReason);

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  // A candidate with a saved headline or location lands on their profile.
  // The proof is the session, not the destination.
  await expect(page).toHaveURL("http://localhost:3000/profile", { timeout: 45_000 });
  await page.goto("/");
  await expect(page.getByText(email)).toBeVisible();
  const cookies = await context.cookies();
  expect(cookies.some((cookie) => cookie.name.includes("auth-token"))).toBe(true);
});

test("signing out clears the session", async ({ page }) => {
  test.skip(!hasCredentials, skipReason);

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/localhost:3000\/(?:profile|onboarding)$/, {
    timeout: 45_000,
  });
  await page.goto("/");
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  await expect
    .poll(async () =>
      (await page.context().cookies()).some((cookie) =>
        cookie.name.includes("auth-token"),
      ),
    )
    .toBe(false);
});

test("session survives repeated page loads", async ({ page }) => {
  test.skip(!hasCredentials, skipReason);

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("http://localhost:3000/profile", { timeout: 45_000 });

  // A session that survives one render but not the next is worse than no
  // session: it looks like a random logout. This repeats the hard navigation.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await page.goto("/");
    await expect(page.getByText(email)).toBeVisible();
  }

  await page.goto("/onboarding");
  await expect(page.getByRole("heading", { name: /Finish/ })).toBeVisible();
});

test("signing out in one browser leaves the same account signed in elsewhere", async ({
  browser,
}) => {
  test.skip(!hasCredentials, skipReason);

  // Regression test for a real bug: `signOut()` defaults to scope "global",
  // which revokes every session the user has. Signing out in one tab or on one
  // device signed them out everywhere.
  const first = await browser.newContext();
  const second = await browser.newContext();

  for (const context of [first, second]) {
    const page = await context.newPage();
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("http://localhost:3000/profile", { timeout: 45_000 });
  }

  const firstPage = first.pages()[0];
  await firstPage.goto("/");
  await firstPage.getByRole("button", { name: "Sign out" }).click();
  await expect(firstPage.getByRole("link", { name: "Sign in" }).first()).toBeVisible();

  const secondPage = second.pages()[0];
  await secondPage.goto("/");
  await expect(secondPage.getByText(email)).toBeVisible();

  await first.close();
  await second.close();
});

test("password reset answers the same way for any address", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If that address has an account");
});
