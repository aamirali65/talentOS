import { expect, test } from "@playwright/test";

/*
 * Candidate profile (task 3.1). Sign-in is real, so these need account
 * credentials in the environment; see docs/ENVIRONMENT_SETUP.md.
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
  // A candidate with a saved headline or location lands on the profile; a new
  // one lands on onboarding. Both are correct destinations, so accept either.
  await expect(page).toHaveURL(
    /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding)?$/,
    {
      timeout: 45_000,
    },
  );
  await page.waitForLoadState("networkidle");
}

test("signed-out visitor cannot reach the profile", async ({ page }) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/);
});

test("employer cannot reach the candidate profile", async ({ page }) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto("/profile");
  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 45_000 });
});

test("candidate sees their profile with the email as read-only text", async ({
  page,
}) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile");

  await expect(page.getByRole("heading", { name: "Profile", exact: true })).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel("Headline")).toBeVisible();
  await expect(page.getByLabel("Summary")).toBeVisible();
  await expect(page.getByLabel("Work arrangement")).toBeVisible();
  // The email field is a display, not an editable input.
  await expect(page.getByLabel("Email", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(candidateEmail);
});

test("saving persists the values across a reload", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile");

  await page.getByLabel("Headline").fill("Backend engineer, payments");
  await page
    .getByLabel("Summary")
    .fill("Four years building payment systems in fintech.");
  await page.getByLabel("Location").fill("Lahore");
  await page.getByLabel("Years of experience").fill("4.5");
  await page.getByLabel("Work arrangement").selectOption("hybrid");
  await page.getByLabel("Salary from").fill("150000");
  await page.getByLabel("Salary to").fill("220000");
  await page.getByRole("button", { name: "Save profile" }).click();

  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Headline")).toHaveValue("Backend engineer, payments");
  await expect(page.getByLabel("Location")).toHaveValue("Lahore");
  await expect(page.getByLabel("Years of experience")).toHaveValue("4.5");
  await expect(page.getByLabel("Work arrangement")).toHaveValue("hybrid");
  await expect(page.getByLabel("Salary to")).toHaveValue("220000");
});

test("a backwards salary range is refused before it reaches the database", async ({
  page,
}) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/profile");

  await page.getByLabel("Salary from").fill("300000");
  await page.getByLabel("Salary to").fill("100000");
  await page.getByRole("button", { name: "Save profile" }).click();

  await expect(page.getByText("The maximum must be at least the minimum.")).toBeVisible();
});
