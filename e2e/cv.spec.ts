import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";
import { buildCvPdf } from "./fixtures/cv";

/*
 * CV upload, analysis and acceptance against the real project (task 3.5).
 * The account is the fixture candidate; run with E2E_USER_EMAIL and
 * E2E_USER_PASSWORD set, like the other authenticated specs.
 */
const email = process.env.E2E_USER_EMAIL ?? "";
const password = process.env.E2E_USER_PASSWORD ?? "";

async function signIn(page: import("@playwright/test").Page) {
  await sharedSignIn(page, email, password);
}

test("a CV is uploaded, read into a draft, and added to the profile", async ({
  page,
}) => {
  test.skip(!email || !password, "Set E2E_USER_EMAIL and E2E_USER_PASSWORD.");

  await signIn(page);
  await page.goto("/profile/cv");
  await expect(page.getByRole("heading", { name: "CV", exact: true })).toBeVisible();

  // The fixture account may already hold a CV from an earlier run, in which
  // case the control reads "Upload a new CV". Both states must offer it.
  await expect(
    page.getByRole("button", { name: /Upload a (?:your|new) CV/ }),
  ).toBeVisible();

  // Kick off the upload; on the dev server the action takes long enough for the
  // scanning state to be captured, but the screenshot is best-effort.
  // A distinct name per run, so "the new file is the current one" is provable
  // even when an earlier run already uploaded the same document.
  const fileName = `ayesha-cv-${Date.now()}.pdf`;
  const upload = page.setInputFiles('input[type="file"]', {
    name: fileName,
    mimeType: "application/pdf",
    buffer: await buildCvPdf(),
  });

  await page.waitForTimeout(350);
  await page.screenshot({
    path: "C:/Users/DELL/AppData/Local/Temp/opencode/cv-scanning.png",
    fullPage: true,
  });
  await upload;

  await expect(page.getByRole("region", { name: "Current CV" })).toContainText(fileName, {
    timeout: 90_000,
  });
  await expect(page.getByRole("heading", { name: "What we read" })).toBeVisible();

  // Exact text on purpose: the draft's summary sentence also mentions the
  // role, so a substring match resolves to two elements and fails strict mode.
  await expect(page.getByText("Senior Backend Engineer", { exact: true })).toBeVisible();
  await expect(page.getByText("University of the Punjab", { exact: true })).toBeVisible();
  await page.screenshot({
    path: "C:/Users/DELL/AppData/Local/Temp/opencode/cv-review.png",
    fullPage: true,
  });

  await page.getByRole("button", { name: "Add to my profile" }).click();
  // Accepting is idempotent: a first run adds the entries, a later run says
  // nothing new was left to add. Both are a real answer from the action.
  await expect(page.getByRole("status")).toContainText(
    /Added .+ to your profile\.|Nothing new to add/,
    { timeout: 45_000 },
  );
  await page.screenshot({
    path: "C:/Users/DELL/AppData/Local/Temp/opencode/cv-accepted.png",
    fullPage: true,
  });
});

test("CV versions can be made current and removed", async ({ page }) => {
  test.skip(!email || !password, "Set E2E_USER_EMAIL and E2E_USER_PASSWORD.");

  await signIn(page);
  await page.goto("/profile/cv");
  const versions = page.getByRole("region", { name: "CV versions" });
  await expect(versions).toBeVisible();

  // The first test leaves a current CV behind; if this test runs on its own
  // against a fresh account, upload a baseline so there is an older version.
  if (
    (await versions.getByRole("listitem").filter({ hasText: "Current" }).count()) === 0
  ) {
    await page.setInputFiles('input[type="file"]', {
      name: `baseline-cv-${Date.now()}.pdf`,
      mimeType: "application/pdf",
      buffer: await buildCvPdf(),
    });
    await expect(page.getByRole("region", { name: "Current CV" })).toBeVisible({
      timeout: 90_000,
    });
  }

  const currentRow = versions.getByRole("listitem").filter({ hasText: "Current" });
  const olderName = (await currentRow.locator("p").first().innerText()).trim();

  const newName = `ayesha-version-${Date.now()}.pdf`;
  await page.setInputFiles('input[type="file"]', {
    name: newName,
    mimeType: "application/pdf",
    buffer: await buildCvPdf(),
  });
  await expect(page.getByRole("region", { name: "Current CV" })).toContainText(newName, {
    timeout: 90_000,
  });

  const newRow = versions.getByRole("listitem").filter({ hasText: newName });
  await expect(newRow).toContainText("Current");
  await expect(
    versions.getByRole("listitem").filter({ hasText: olderName }),
  ).toContainText("Version");

  // Make the older version current, then confirm the badge moved.
  const oldRow = versions.getByRole("listitem").filter({ hasText: olderName });
  await oldRow.getByRole("button", { name: "Make current" }).click();
  await expect(oldRow).toContainText("Current", { timeout: 30_000 });
  await expect(newRow).toContainText("Make current");

  // Remove the version uploaded for this test; the older current stays.
  page.once("dialog", (dialog) => dialog.accept());
  await newRow.getByRole("button", { name: "Remove" }).click();
  await expect(newRow).toHaveCount(0, { timeout: 30_000 });
  await expect(oldRow).toContainText("Current");
});
