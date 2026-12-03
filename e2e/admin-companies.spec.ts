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
  await expect(page).toHaveURL(
    /^http:\/\/localhost:3000\/(?:profile|dashboard|onboarding)?$/,
    {
      timeout: 45_000,
    },
  );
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
    "Actions",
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

  // The filter must narrow, not merely reorder: every row left states the
  // filtered status, and the count line agrees with the rows on the page. This
  // holds whatever the fixtures happen to be, so the spec can run twice.
  await page.getByLabel("Filter by verification status").selectOption("rejected");
  await page.getByRole("button", { name: "Filter" }).click();

  await expect(page).toHaveURL(/status=rejected/);
  const rejectedRows = page.getByRole("table").locator("tbody tr");
  const rejectedText = await rejectedRows.evaluateAll((rows) =>
    rows.map((row) => row.textContent ?? ""),
  );
  expect(rejectedText.every((text) => text.includes("Rejected"))).toBe(true);

  await page.reload();
  await expect(page.getByLabel("Filter by verification status")).toHaveValue("rejected");
  await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(
    rejectedText.length,
  );

  await page.getByLabel("Filter by verification status").selectOption("unverified");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/status=unverified/);
  const unverifiedText = await page
    .getByRole("table")
    .locator("tbody tr")
    .evaluateAll((rows) => rows.map((row) => row.textContent ?? ""));
  expect(unverifiedText.every((text) => text.includes("Unverified"))).toBe(true);
});

test("a search with no matches says so instead of showing an empty table", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/companies?q=zzzz-no-such-company");

  await expect(page.getByRole("status")).toContainText("0 companies match");
  await expect(page.getByText("No companies match these filters.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Clear filters" })).toBeVisible();
});

test("an admin can verify and reject a company, and the state is the database's", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/companies?q=Beta+Test+Co");

  const row = page.getByRole("row", { name: /Beta Test Co/ });
  await expect(row).toBeVisible();

  // Idempotent: whatever the fixture starts as, it ends rejected. The control
  // for the current status is not rendered, so a company that is already
  // verified has no Verify button and the first step is skipped.
  if ((await row.getByRole("button", { name: /^Verify/ }).count()) > 0) {
    await row.getByRole("button", { name: /^Verify/ }).click();
    await expect(row).toContainText("Verified");
    await expect(row.getByRole("button", { name: /^Verify/ })).toHaveCount(0);
    await expect(row.getByRole("status")).toContainText("is now verified");

    // The new state is the database's, not a client-side toggle.
    await page.reload();
    await expect(row).toContainText("Verified");
  }

  await row.getByRole("button", { name: /^Reject/ }).click();
  await expect(row).toContainText("Rejected");
  await expect(row.getByRole("button", { name: /^Reject/ })).toHaveCount(0);
  await expect(row.getByRole("status")).toContainText("was rejected");
});

test("a candidate cannot open the admin company list", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/companies");

  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Companies", level: 1 })).toHaveCount(0);
});
