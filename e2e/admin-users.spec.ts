import { expect, test } from "@playwright/test";

/*
 * The Users section of the admin panel (task 5.1). Every row is a real account,
 * so the assertions lean on accounts the fixtures guarantee: the caller's own
 * admin account, and the employer fixture that must disappear when the role
 * filter is set to candidates.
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

test("an admin sees the account list with roles and status", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/users");

  await expect(page.getByRole("heading", { name: "Users", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
    "Users",
  );

  // The count is the database's, and the table carries the caller's own row.
  await expect(page.getByRole("status")).toContainText(/\d+ accounts?/);
  const table = page.getByRole("table", { name: "Accounts, newest first" });
  await expect(table).toBeVisible();
  await expect(table).toContainText(adminEmail);
  await expect(table.getByRole("columnheader")).toHaveText([
    "Account",
    "Role",
    "Status",
    "Joined",
    "Actions",
  ]);

  // The panel never offers a control it would have to refuse.
  const adminRow = table.getByRole("row", { name: new RegExp(adminEmail) });
  await expect(adminRow.getByRole("button")).toHaveCount(0);

  // Every row states a real status, and the fixture's suspended account is one of them.
  const statuses = await table
    .locator("tbody tr")
    .evaluateAll((rows) => rows.map((row) => row.textContent ?? ""));
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.some((text) => text.includes("Suspended"))).toBe(true);
  expect(statuses.some((text) => text.includes("Active"))).toBe(true);
});

test("the role filter narrows the list and survives a reload", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/users");

  await page.getByLabel("Filter by role").selectOption("candidate");
  await page.getByRole("button", { name: "Filter" }).click();

  await expect(page).toHaveURL(/role=candidate/);
  await expect(page.getByRole("status")).toContainText(/\d+ accounts? match/);

  const table = page.getByRole("table", { name: "Accounts, newest first" });
  await expect(table.getByRole("cell", { name: "Candidate" }).first()).toBeVisible();
  await expect(table.getByRole("cell", { name: "Employer" })).toHaveCount(0);

  // The filter is in the URL, so a reload keeps it.
  await page.reload();
  await expect(page.getByLabel("Filter by role")).toHaveValue("candidate");
  await expect(page.getByRole("cell", { name: "Employer" })).toHaveCount(0);
});

test("a search with no matches says so instead of showing an empty table", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/users?q=zzzz-no-such-account");

  await expect(page.getByRole("status")).toContainText("0 accounts match");
  await expect(page.getByText("No accounts match these filters.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Clear filters" })).toBeVisible();
});

test("an admin can suspend and restore an account", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/users?q=candidate.b%40example.test");

  const row = page.getByRole("row", { name: /Candidate B/ });
  await expect(row).toContainText("candidate.b@example.test");
  await expect(row).toContainText("Active");

  await row.getByRole("button", { name: /^Suspend/ }).click();
  await expect(row).toContainText("Suspended");
  await expect(row.getByRole("status")).toContainText("Account suspended");

  // The new state is the database's, not a client-side toggle.
  await page.reload();
  await expect(row).toContainText("Suspended");

  await row.getByRole("button", { name: /^Restore/ }).click();
  await expect(row).toContainText("Active");
  await expect(row.getByRole("status")).toContainText("Account restored");
});

test("a candidate cannot open the admin account list", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/users");

  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Users", level: 1 })).toHaveCount(0);
});
