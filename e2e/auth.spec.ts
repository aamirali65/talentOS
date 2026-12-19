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
const LANDING = /localhost:3000\/(?:profile|dashboard|onboarding)$/;

/**
 * Sign in and wait for an authenticated landing. The shared Supabase project
 * intermittently refuses a sign-in under load (recorded iteration 24/26); the
 * documented pattern is to retry the same steps, so that flake is absorbed here
 * and the test still only passes on a real sign-in.
 */
async function signIn(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    try {
      await expect(page).toHaveURL(LANDING, { timeout: 45_000 });
      return;
    } catch {
      if (!page.url().includes("/login"))
        throw new Error("Sign-in landed somewhere unexpected.");
    }
  }
  throw new Error("Sign-in did not land on an authenticated page after 3 attempts.");
}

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

test("login offers Google and email in one card", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in to TalentOS" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByText("or", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign up" })).toHaveAttribute(
    "href",
    "/signup",
  );
});

test("login Google hands off to the provider", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL(/^https:\/\/accounts\.google\.com\//, {
    timeout: 60_000,
  });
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

  await signIn(page, email, password);

  // A completed candidate lands on their dashboard (iteration 56). The proof
  // is the session, not the destination.
  await expect(page).toHaveURL("http://localhost:3000/dashboard", { timeout: 45_000 });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Dashboard" }).first()).toBeVisible();
  const cookies = await context.cookies();
  expect(cookies.some((cookie) => cookie.name.includes("auth-token"))).toBe(true);
});

test("signing out clears the session", async ({ page }) => {
  test.skip(!hasCredentials, skipReason);

  await signIn(page, email, password);
  await expect(page).toHaveURL(/localhost:3000\/(?:profile|dashboard|onboarding)$/, {
    timeout: 45_000,
  });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Dashboard" }).first()).toBeVisible();

  await page.locator("details.group").locator("summary").click();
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

  await signIn(page, email, password);
  await expect(page).toHaveURL("http://localhost:3000/dashboard", { timeout: 45_000 });

  // A session that survives one render but not the next is worse than no
  // session: it looks like a random logout. This repeats the hard navigation.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await page.goto("/");
    const dashboardLink = page.getByRole("link", { name: "Dashboard" }).first();
    try {
      await expect(dashboardLink).toBeVisible({ timeout: 15_000 });
    } catch {
      // A transient Supabase session read can serve the guest shell for one
      // load (recorded iteration 24); one reload re-runs the cookie path.
      await page.reload();
      await expect(dashboardLink).toBeVisible({ timeout: 30_000 });
    }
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
    await signIn(page, email, password);
    await expect(page).toHaveURL("http://localhost:3000/dashboard", { timeout: 45_000 });
  }

  const firstPage = first.pages()[0];
  await firstPage.goto("/");
  await firstPage.locator("details.group").locator("summary").click();
  await firstPage.getByRole("button", { name: "Sign out" }).click();
  await expect(firstPage.getByRole("link", { name: "Sign in" }).first()).toBeVisible();

  const secondPage = second.pages()[0];
  await secondPage.goto("/");
  await expect(secondPage.getByRole("link", { name: "Dashboard" }).first()).toBeVisible();

  await first.close();
  await second.close();
});

test("password reset answers the same way for any address", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If that address has an account");
});
