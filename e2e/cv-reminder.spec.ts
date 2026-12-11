import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The missing-CV prompt (task 3.3): prominent, dismissible to a quiet reminder,
 * and it must come back when the stored choice is gone.
 *
 * The card only renders while the account has no CV, and cv.spec.ts uploads one
 * to the first candidate fixture permanently (the product offers no delete), so
 * this test uses the second candidate fixture. That account is deliberately kept
 * CV-free: an earlier development session had left seven CVs on it, which is why
 * this spec failed once the first fixture stopped being empty. If it ever fails
 * on the first assertion again, check for a CV on `candidate.b@example.test`
 * before changing the test. The dismissal is per browser and cleared at the end,
 * so the card can be seen again on the next run.
 */
const candidateEmail = process.env.E2E_USER_B_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_B_PASSWORD ?? "";

async function signIn(page: import("@playwright/test").Page) {
  await sharedSignIn(page, candidateEmail, candidatePassword);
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
