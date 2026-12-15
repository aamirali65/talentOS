import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The employer workspace (Ahmed's Phases 1-6), exercised signed in. The
 * fixtures already carry employer.a@example.test (Alpha Test Co) and
 * employer.b@example.test (Beta Test Co), so these tests assert the real rows
 * those accounts own, never invented ones.
 *
 * These are the first tests that render any employer screen with a session,
 * which is why the merge gate in iteration 74 could only claim build and unit
 * coverage, not a working workspace.
 */
const employerEmail = process.env.E2E_EMPLOYER_EMAIL ?? "";
const employerPassword = process.env.E2E_EMPLOYER_PASSWORD ?? "";
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";

async function signInEmployer(page: import("@playwright/test").Page) {
  await sharedSignIn(page, employerEmail, employerPassword);

  // A seeded employer has no job title yet, and that is exactly what
  // onboarding asks for. Completing it through the real form is how a real
  // account reaches the workspace, so the test does that rather than assuming
  // a pre-filled fixture.
  if (page.url().includes("/onboarding")) {
    await page.getByLabel("Your role at the company").fill("Talent lead");
    await page.getByRole("button", { name: "Save and continue" }).click();
  }

  await expect(page).toHaveURL(/\/employer\/dashboard$/, { timeout: 45_000 });
}

test("an employer lands in its own workspace and sees only its own jobs", async ({
  page,
}) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signInEmployer(page);

  await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
  await expect(
    page.getByText("Jobs and hiring activity for Alpha Test Co."),
  ).toBeVisible();

  const table = page.getByRole("table");
  await expect(table).toContainText("Alpha Published Role");
  await expect(table).toContainText("Alpha Draft Role");

  // Company isolation: Beta Test Co's published role belongs to the other
  // employer in the same project, and must never appear here.
  await expect(table).not.toContainText("Beta Published Role");
});

test("a candidate cannot open the employer workspace", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/employer/dashboard");

  // The layout guard is the real boundary: a signed-in candidate is sent home.
  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toHaveCount(0);
});

test("an employer can save a discovered candidate and remove it again", async ({
  page,
}) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signInEmployer(page);
  await page.goto("/employer/candidates");

  // The row is found by the headline it stores, and the link that opens the
  // profile announces the candidate's short id, not the headline.
  const row = page.getByRole("row").filter({ hasText: "Backend engineer, payments" });
  await expect(row).toBeVisible();
  await row.getByRole("link", { name: /View candidate/ }).click();
  // Installing the Server Action happens on hydration; a click before it lands
  // is a native form submit that reloads the page and looks like a dead button.
  await page.waitForLoadState("networkidle");

  // Idempotent: whatever a previous run left behind, this ends saved.
  const save = page.getByRole("button", { name: "Save candidate" });
  if ((await save.count()) > 0) await save.click();
  await expect(page.getByRole("button", { name: "Remove from saved" })).toBeVisible();

  await page.goto("/employer/saved-candidates");
  await page.waitForLoadState("networkidle");
  const saved = page.getByRole("link", { name: /Backend engineer, payments/ });
  await expect(saved).toBeVisible();

  // The removal runs through the same form, so the list has to agree. The
  // innermost div holding both the link and its button is the card.
  const card = page
    .locator("div")
    .filter({ has: page.getByRole("button", { name: "Remove from saved" }) })
    .filter({ hasText: "Backend engineer, payments" })
    .last();
  await card.getByRole("button", { name: "Remove from saved" }).click();

  await expect(
    page.getByRole("link", { name: /Backend engineer, payments/ }),
  ).toHaveCount(0);
});
