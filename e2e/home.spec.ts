import { expect, test } from "@playwright/test";

/*
 * Auth-aware public navigation (task 4.1): the header and hero render by role,
 * never by "is there a session". Sign-in is real, so the role tests need
 * account credentials in the environment; see docs/ENVIRONMENT_SETUP.md.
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
  await expect(page).toHaveURL(
    /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding)?$/,
    {
      timeout: 45_000,
    },
  );
}

test("home page renders the marketing hero for a guest", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/TalentOS/);
  await expect(page.getByRole("heading", { name: /Hire better/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Get started" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  // A guest is never offered a dashboard.
  await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
});

test("a signed-in candidate gets their own hero and a live dashboard", async ({
  page,
}) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Hire better/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);

  const dashboardLink = page.getByRole("link", { name: "Dashboard" }).first();
  await expect(dashboardLink).toBeVisible();
  await dashboardLink.click();

  await expect(page).toHaveURL("http://localhost:3000/dashboard", { timeout: 45_000 });
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Profile completion" })).toBeVisible();
  // The figure is read from the candidate row, so it is always a real number.
  await expect(
    page.getByRole("progressbar", { name: "Profile completion" }),
  ).toHaveAttribute("aria-valuenow", /^\d+$/);

  // The app frame names the page and carries the account, including a way out.
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
    "Dashboard",
  );
  await page.getByRole("banner").locator("summary").click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View public site" })).toBeVisible();
});

test("an employer is not offered a dashboard route that does not exist", async ({
  page,
}) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  // Ahmed owns the employer workspace; until it ships the header must not link it.
  await expect(page.locator('a[href="/employer/dashboard"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open employer dashboard" })).toHaveCount(
    0,
  );
});
