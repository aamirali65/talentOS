import { expect, test } from "@playwright/test";

/*
 * Candidate education (task 3.2.2). Sign-in is real, so these need account
 * credentials in the environment; see docs/ENVIRONMENT_SETUP.md. Every run adds
 * its own entry under a unique institution and removes it again.
 */
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";
const employerEmail = process.env.E2E_EMPLOYER_EMAIL ?? "";
const employerPassword = process.env.E2E_EMPLOYER_PASSWORD ?? "";

async function signIn(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Role-based landing: a complete candidate goes to the profile, an incomplete
  // one (or an employer without a job title) to onboarding.
  await expect(page).toHaveURL(
    /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding)?$/,
    {
      timeout: 45_000,
    },
  );
  await page.waitForLoadState("networkidle");
}

test("signed-out visitor cannot reach education", async ({ page }) => {
  await page.goto("/profile/education");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile%2Feducation$/);
});

test("employer cannot reach the candidate education page", async ({ page }) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto("/profile/education");
  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 45_000 });
});

test("an entry can be added, edited and removed", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  const institution = `E2E University ${Date.now()}`;

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile/education");
  await expect(
    page.getByRole("heading", { name: "Education", exact: true }),
  ).toBeVisible();

  // Add.
  await page.locator("summary", { hasText: "Add education" }).click();
  await expect(page.locator("#new-institution")).toBeVisible();
  await page.locator("#new-institution").fill(institution);
  await page.locator("#new-degree").fill("BSc Computer Science");
  await page.locator("#new-field_of_study").fill("Computer Science");
  await page.locator("#new-start_date").fill("2017-09-01");
  await page.locator("#new-end_date").fill("2021-06-30");
  await page.locator("#new-grade").fill("First class");
  await page.getByRole("button", { name: "Add education" }).click();

  await expect(page.getByText("Education added.")).toBeVisible();

  const card = page.locator("article").filter({ hasText: institution });
  await expect(card).toBeVisible();
  await expect(card.getByRole("heading", { name: institution })).toBeVisible();
  await expect(card.getByText("BSc Computer Science · Computer Science")).toBeVisible();
  await expect(card.getByText("2017 – 2021 · First class")).toBeVisible();

  // Edit.
  await card.locator("summary", { hasText: "Edit" }).click();
  await card.getByLabel("Degree").fill("MSc Computer Science");
  await card.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByText("Education updated.")).toBeVisible();
  await expect(page.getByText("MSc Computer Science · Computer Science")).toBeVisible();

  // Remove.
  await card.locator("summary", { hasText: "Remove" }).click();
  await card.getByRole("button", { name: "Yes, remove this entry" }).click();

  await expect(page.getByText(institution)).toHaveCount(0);
});

test("an end date before the start date is refused", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile/education");

  await page.locator("summary", { hasText: "Add education" }).click();
  await expect(page.locator("#new-institution")).toBeVisible();
  await page.locator("#new-institution").fill("Backwards University");
  await page.locator("#new-start_date").fill("2020-09-01");
  await page.locator("#new-end_date").fill("2019-06-30");
  await page.getByRole("button", { name: "Add education" }).click();

  await expect(
    page.getByText("The end date must be on or after the start date."),
  ).toBeVisible();
});

test("the profile page links to education", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile");
  await page.getByRole("link", { name: "Education" }).click();
  await expect(page).toHaveURL("http://localhost:3000/profile/education");
});
