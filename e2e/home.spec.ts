import { expect, test } from "@playwright/test";

test("home page renders the TalentOS heading", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/TalentOS/);
  await expect(page.getByRole("heading", { name: "TalentOS" })).toBeVisible();
});
