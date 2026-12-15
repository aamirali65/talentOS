import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The admin settings page. It has no controls on purpose: it states the rules
 * the deployment enforces and where each one is set, so the assertions check
 * that the values and their sources render, and that nothing overflows a phone.
 */
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
const candidateEmail = process.env.E2E_USER_B_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_B_PASSWORD ?? "";

test("an admin sees the platform rules and where each is set", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin/settings");

  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  await expect(
    page.getByText("There are no switches in this build.", { exact: false }),
  ).toBeVisible();

  const matching = page.locator("section").filter({ hasText: "Required skills" });
  await expect(matching.getByText("Required skills", { exact: true })).toBeVisible();
  await expect(matching.getByText("35%", { exact: true })).toBeVisible();
  await expect(
    matching.getByText("src/lib/matching/score.ts", { exact: false }),
  ).toBeVisible();

  const cv = page.locator("section").filter({ hasText: "CV intake" });
  await expect(cv.getByText("5 MiB", { exact: false })).toBeVisible();
  await expect(cv.getByText("5,242,880 bytes", { exact: false })).toBeVisible();
  await expect(cv.getByText("PDF, Word (.docx)", { exact: true })).toBeVisible();

  const applications = page.locator("section").filter({ hasText: "Applications" });
  await expect(applications.getByText("Required by a check constraint")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("heading", { name: "Settings", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("the sidebar link opens the settings page", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin");
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/admin\/settings/);
});

test("a candidate cannot open the settings page", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/settings");
  await expect(page).not.toHaveURL(/\/admin\/settings/);
});
