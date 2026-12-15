import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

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
  await sharedSignIn(page, email, password);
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

test("an employer is offered the dashboard that now exists", async ({ page }) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();

  // The employer workspace shipped at the integration merge, so the header
  // links it now (R-004). Before that this asserted the opposite, because a
  // link to an unbuilt route would have been a dead control.
  const dashboard = page.locator('a[href="/employer/dashboard"]').first();
  await expect(dashboard).toBeVisible();
  await dashboard.click();
  await expect(page).toHaveURL(/\/employer\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
});
