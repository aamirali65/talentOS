import { expect, test } from "@playwright/test";

test("home page renders the marketing hero", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/TalentOS/);
  await expect(page.getByRole("heading", { name: /Hire better/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
});
