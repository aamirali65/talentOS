import { expect, test } from "@playwright/test";

/*
 * The signup screen is a three-step flow: account type, then the way in, then
 * the details. These checks cover the step machine and the two provider
 * buttons. Google is probed server-side; while the Supabase project has no
 * Google client configured, the button reports that instead of sending the
 * visitor to a raw JSON error. Facebook is intentionally disabled ("Soon").
 */

test("signup walks through three steps and keeps the chosen role", async ({ page }) => {
  await page.goto("/signup");

  // Step 1: role only.
  await expect(
    page.getByRole("heading", { name: "How will you use TalentOS?" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveCount(0);
  await page.getByText("I am hiring", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /I am hiring/ })).toBeChecked();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 2: providers.
  await expect(
    page.getByRole("heading", { name: "How would you like to sign up?" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  const facebook = page.getByRole("button", { name: /Continue with Facebook/ });
  await expect(facebook).toBeDisabled();
  await expect(facebook).toContainText("Soon");

  // Step 3: details, role carried through.
  await page.getByRole("button", { name: "Continue with email" }).click();
  await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible();
  await expect(page.getByText("Signing up as an employer.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();

  // Back walks the same steps in reverse.
  await page.getByRole("button", { name: "Back" }).click();
  await expect(
    page.getByRole("heading", { name: "How would you like to sign up?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(
    page.getByRole("heading", { name: "How will you use TalentOS?" }),
  ).toBeVisible();
});

test("Google reports it is unavailable instead of dead-ending", async ({ page }) => {
  await page.goto("/signup?role=candidate");
  await expect(
    page.getByRole("heading", { name: "How would you like to sign up?" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Continue with Google" }).click();

  await expect(page).toHaveURL(/\/signup\?notice=google&role=candidate/, {
    timeout: 45_000,
  });
  await expect(page.getByText("Google sign-in is not switched on yet.")).toBeVisible();
});
