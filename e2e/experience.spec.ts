import { expect, test } from "@playwright/test";

/*
 * Candidate work experience (task 3.2.1). Sign-in is real, so these need
 * account credentials in the environment; see docs/ENVIRONMENT_SETUP.md.
 * Every run adds its own role under a unique company name and removes it again.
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

test("signed-out visitor cannot reach work experience", async ({ page }) => {
  await page.goto("/profile/experience");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile%2Fexperience$/);
});

test("employer cannot reach the candidate work experience page", async ({ page }) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto("/profile/experience");
  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 45_000 });
});

test("a role can be added, edited and removed", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  const company = `E2E Co ${Date.now()}`;

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile/experience");
  await expect(
    page.getByRole("heading", { name: "Work experience", exact: true }),
  ).toBeVisible();

  // Add.
  await page.getByText("Add a role", { exact: true }).click();
  await expect(page.locator("#new-company_name")).toBeVisible();
  await page.locator("#new-company_name").fill(company);
  await page.locator("#new-job_title").fill("Platform engineer");
  await page.locator("#new-employment_type").selectOption("full_time");
  await page.locator("#new-location").fill("Lahore");
  await page.locator("#new-start_date").fill("2021-03-01");
  await page.locator("#new-is_current").check();
  await expect(page.locator("#new-end_date")).toBeDisabled();
  await page.getByRole("button", { name: "Add role" }).click();

  await expect(page.getByText("Role added.")).toBeVisible();

  const card = page.locator("article").filter({ hasText: company });
  await expect(card).toBeVisible();
  await expect(card.getByRole("heading", { name: "Platform engineer" })).toBeVisible();
  await expect(card.getByText("Mar 2021 – Present")).toBeVisible();

  // Edit.
  await card.locator("summary", { hasText: "Edit" }).click();
  await card.getByLabel("Job title").fill("Senior platform engineer");
  await card.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByText("Role updated.")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Senior platform engineer" }),
  ).toBeVisible();

  // Remove.
  await card.locator("summary", { hasText: "Remove" }).click();
  await card.getByRole("button", { name: "Yes, remove this role" }).click();

  await expect(page.getByText(company)).toHaveCount(0);
});

test("an end date before the start date is refused", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile/experience");

  await page.getByText("Add a role", { exact: true }).click();
  await page.locator("#new-company_name").fill("Backwards Co");
  await page.locator("#new-job_title").fill("Someone");
  await page.locator("#new-start_date").fill("2022-06-01");
  await page.locator("#new-end_date").fill("2022-05-01");
  await page.getByRole("button", { name: "Add role" }).click();

  await expect(
    page.getByText("The end date must be on or after the start date."),
  ).toBeVisible();

  // Leaving the end date blank is only allowed for a current role.
  await page.locator("#new-end_date").fill("");
  await page.getByRole("button", { name: "Add role" }).click();
  await expect(
    page.getByText("Enter an end date, or mark this as your current role."),
  ).toBeVisible();
});

test("the profile page links to work experience", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile");
  await page.getByRole("link", { name: "Work experience" }).click();
  await expect(page).toHaveURL("http://localhost:3000/profile/experience");
});
