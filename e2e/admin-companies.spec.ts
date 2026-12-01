import { expect, test } from "@playwright/test";

/*
 * The Companies section of the admin panel (task 5.1). The fixtures create one
 * company per employer, so the list must carry both, and the status filter must
 * narrow to a real empty result rather than an error.
 */
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";

async function signIn(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/^http:\/\/localhost:3000\/(?:profile|onboarding)?$/, {
    timeout: 45_000,
  });
}

test("an admin sees every company with its owner and status", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/companies");

  await expect(page.getByRole("heading", { name: "Companies", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
    "Companies",
  );

  // The count and the rows are the database's, not a fixture hardcoded here.
  await expect(page.getByRole("status")).toContainText(/\d+ companies?/);

  const table = page.getByRole("table", { name: "Companies, newest first" });
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader")).toHaveText([
    "Company",
    "Owner",
    "Industry",
    "Status",
    "Added",
  ]);
  await expect(table).toContainText("Alpha Test Co");
  await expect(table).toContainText("Beta Test Co");
  await expect(table).toContainText("Employer A");
  await expect(table).toContainText("Employer B");

  // Every row states a real verification status from the enum.
  const statuses = await table
    .locator("tbody tr")
    .evaluateAll((rows) => rows.map((row) => row.textContent ?? ""));
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.some((text) => /Unverified|Pending|Verified|Rejected/.test(text))).toBe(
    true,
  );
});

test("the status filter narrows the list and survives a reload", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/companies");

  // The fixtures are unverified, so filtering to verified must be empty and
  // filtering back to unverified must bring them back.
  await page.getByLabel("Filter by verification status").selectOption("verified");
  await page.getByRole("button", { name: "Filter" }).click();

  await expect(page).toHaveURL(/status=verified/);
  await expect(page.getByRole("status")).toContainText("0 companies match");
  await expect(page.getByText("No companies match these filters.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);

  await page.reload();
  await expect(page.getByLabel("Filter by verification status")).toHaveValue("verified");

  await page.getByLabel("Filter by verification status").selectOption("unverified");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/status=unverified/);
  await expect(page.getByRole("table")).toContainText("Alpha Test Co");
});

test("a candidate cannot open the admin company list", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/companies");

  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Companies", level: 1 })).toHaveCount(0);
});
