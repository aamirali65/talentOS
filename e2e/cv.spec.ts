import { expect, test } from "@playwright/test";
import { buildCvPdf } from "./fixtures/cv";

/*
 * CV upload, analysis and acceptance against the real project (task 3.5).
 * The account is the fixture candidate; run with E2E_USER_EMAIL and
 * E2E_USER_PASSWORD set, like the other authenticated specs.
 */
const email = process.env.E2E_USER_EMAIL ?? "";
const password = process.env.E2E_USER_PASSWORD ?? "";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/localhost:3000\/(?:profile|dashboard|onboarding)$/, {
    timeout: 45_000,
  });
}

test("a CV is uploaded, read into a draft, and added to the profile", async ({
  page,
}) => {
  test.skip(!email || !password, "Set E2E_USER_EMAIL and E2E_USER_PASSWORD.");

  await signIn(page);
  await page.goto("/profile/cv");
  await expect(page.getByRole("heading", { name: "CV", exact: true })).toBeVisible();
  await expect(page.getByText("Upload your CV")).toBeVisible();

  // Kick off the upload; on the dev server the action takes long enough for the
  // scanning state to be captured, but the screenshot is best-effort.
  const upload = page.setInputFiles('input[type="file"]', {
    name: "ayesha-cv.pdf",
    mimeType: "application/pdf",
    buffer: await buildCvPdf(),
  });

  await page.waitForTimeout(350);
  await page.screenshot({
    path: "C:/Users/DELL/AppData/Local/Temp/opencode/cv-scanning.png",
    fullPage: true,
  });
  await upload;

  await expect(page.getByRole("heading", { name: "What we read" })).toBeVisible({
    timeout: 90_000,
  });
  await expect(page.getByText("Senior Backend Engineer")).toBeVisible();
  await expect(page.getByText("University of the Punjab")).toBeVisible();
  await page.screenshot({
    path: "C:/Users/DELL/AppData/Local/Temp/opencode/cv-review.png",
    fullPage: true,
  });

  await page.getByRole("button", { name: "Add to my profile" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Added 2 roles and 1 qualification",
    { timeout: 45_000 },
  );
  await page.screenshot({
    path: "C:/Users/DELL/AppData/Local/Temp/opencode/cv-accepted.png",
    fullPage: true,
  });
});
