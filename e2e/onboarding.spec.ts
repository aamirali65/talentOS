import { expect, test } from "@playwright/test";

/*
 * Role-based onboarding (task 2.4). Sign-in is real, so these need account
 * credentials in the environment; see docs/ENVIRONMENT_SETUP.md.
 *
 * E2E_USER_EMAIL / E2E_USER_PASSWORD      a candidate account
 * E2E_EMPLOYER_EMAIL / E2E_EMPLOYER_PASSWORD   an employer account
 * E2E_SUSPENDED_EMAIL / E2E_SUSPENDED_PASSWORD a suspended account
 */
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";
const employerEmail = process.env.E2E_EMPLOYER_EMAIL ?? "";
const employerPassword = process.env.E2E_EMPLOYER_PASSWORD ?? "";
const suspendedEmail = process.env.E2E_SUSPENDED_EMAIL ?? "";
const suspendedPassword = process.env.E2E_SUSPENDED_PASSWORD ?? "";

async function signIn(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Role-based landing: profile/onboarding for a candidate, onboarding for an
  // employer, the marketing home for an admin.
  await expect(page).toHaveURL(
    /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding)?$/,
    {
      timeout: 45_000,
    },
  );
  // The redirect can resolve before the Set-Cookie from the action is visible to
  // the next request under load. Settling here keeps the following navigation
  // from racing the session into the login page.
  await page.waitForLoadState("networkidle");
}

// When a step fails, record what the browser actually held. A missing cookie and
// a cookie the server rejects look identical to the assertion.
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === "passed" || testInfo.status === "skipped") return;
  const cookies = (await page.context().cookies())
    .filter((cookie) => cookie.name.includes("auth-token"))
    .map((cookie) => `${cookie.name}:len${cookie.value.length}`);
  console.log(`[debug] url=${page.url()} cookies=${cookies.join(",") || "none"}`);
});

test("signed-out visitor cannot reach onboarding", async ({ page }) => {
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/login\?next=%2Fonboarding$/);
});

test("candidate sees candidate fields only", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/onboarding");

  await expect(page.getByRole("heading", { name: "Finish your profile" })).toBeVisible();
  await expect(page.getByLabel("Headline")).toBeVisible();
  await expect(page.getByLabel("Location")).toBeVisible();
  await expect(page.getByLabel("Let employers find me")).toBeChecked();
  // Employer-only field must not be present in the DOM at all, not merely hidden.
  await expect(page.getByLabel("Your role at the company")).toHaveCount(0);
});

test("candidate onboarding saves real data and leaves the form", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/onboarding");

  await page.getByLabel("Headline").fill("Backend engineer");
  await page.getByLabel("Location").fill("Lahore, Pakistan");
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL("http://localhost:3000/dashboard", { timeout: 45_000 });
});

test("employer sees employer fields only", async ({ page }) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto("/onboarding");

  await expect(page.getByRole("heading", { name: "Finish setting up" })).toBeVisible();
  await expect(page.getByLabel("Your role at the company")).toBeVisible();
  await expect(page.getByLabel("Headline")).toHaveCount(0);
});

test("suspended account is told why onboarding is blocked", async ({ page }) => {
  test.skip(!suspendedEmail || !suspendedPassword, "Suspended credentials not set.");

  await signIn(page, suspendedEmail, suspendedPassword);
  await page.goto("/onboarding");

  await expect(page.getByRole("heading", { name: "Account suspended" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save and continue" })).toHaveCount(0);
});
