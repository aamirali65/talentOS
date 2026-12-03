import { expect, test } from "@playwright/test";

/*
 * The missing-CV prompt (task 3.3): prominent, dismissible to a quiet reminder,
 * and it must come back when the stored choice is gone. It only appears when no
 * CV exists, which is the fixture candidate's state.
 */
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(candidateEmail);
  await page.getByLabel("Password").fill(candidatePassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(
    /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding)?$/,
    {
      timeout: 45_000,
    },
  );
}

test("the missing-CV card can be dismissed and stays dismissed", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page);
  await page.goto("/dashboard");

  const card = page.getByRole("heading", { name: "Your CV is missing" });
  await expect(card).toBeVisible();

  await page.getByRole("button", { name: "Dismiss the CV reminder" }).click();

  await expect(page.getByRole("heading", { name: "Your CV is missing" })).toHaveCount(0);
  await expect(
    page.getByText("No CV yet. You can add one whenever you like."),
  ).toBeVisible();

  // The choice is remembered for this browser, not just for this render.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your CV is missing" })).toHaveCount(0);
  await expect(
    page.getByText("No CV yet. You can add one whenever you like."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Upload CV" })).toHaveAttribute(
    "href",
    "/profile/cv",
  );

  // With the stored choice gone, the prompt comes back rather than hiding for good.
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your CV is missing" })).toBeVisible();
});
