import { expect, test } from "@playwright/test";

/*
 * The Job moderation section of the admin panel (task 5.1). The fixtures create
 * three jobs across two companies, so the list must carry them all, and the
 * moderation filter must narrow rather than merely reorder.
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

test("an admin sees every job with its company and moderation status", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/jobs");

  await expect(
    page.getByRole("heading", { name: "Job moderation", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
    "Job moderation",
  );

  await expect(page.getByRole("status")).toContainText(/\d+ jobs?/);

  const table = page.getByRole("table", { name: "Jobs, newest first" });
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader")).toHaveText([
    "Job",
    "Company",
    "Status",
    "Moderation",
    "Published",
    "Actions",
  ]);

  await expect(table).toContainText("Alpha Published Role");
  await expect(table).toContainText("Alpha Draft Role");
  await expect(table).toContainText("Beta Published Role");
  await expect(table).toContainText("Alpha Test Co");
  await expect(table).toContainText("Beta Test Co");

  // Every row states a real moderation value from the enum.
  const rows = await table
    .locator("tbody tr")
    .evaluateAll((trs) => trs.map((tr) => tr.textContent ?? ""));
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((text) => /Pending|Approved|Flagged|Removed/.test(text))).toBe(true);
});

test("the moderation filter narrows the list and survives a reload", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/jobs");

  // Whatever the fixtures happen to be, every row left after filtering must
  // carry the filtered label, so the spec does not depend on their state.
  await page.getByLabel("Filter by moderation status").selectOption("pending");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/moderation=pending/);

  const pendingRows = await page
    .getByRole("table")
    .locator("tbody tr")
    .evaluateAll((trs) => trs.map((tr) => tr.textContent ?? ""));
  expect(pendingRows.every((text) => text.includes("Pending"))).toBe(true);

  await page.reload();
  await expect(page.getByLabel("Filter by moderation status")).toHaveValue("pending");
  await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(
    pendingRows.length,
  );

  await page.getByLabel("Filter by moderation status").selectOption("approved");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/moderation=approved/);
  const approvedRows = await page
    .getByRole("table")
    .locator("tbody tr")
    .evaluateAll((trs) => trs.map((tr) => tr.textContent ?? ""));
  expect(approvedRows.every((text) => text.includes("Approved"))).toBe(true);
});

test("a search with no matches says so instead of showing an empty table", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/jobs?q=zzzz-no-such-job");

  await expect(page.getByRole("status")).toContainText("0 jobs match");
  await expect(page.getByText("No jobs match these filters.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Clear filters" })).toBeVisible();
});

test("an admin can approve and flag a job, and the state is the database's", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/jobs?q=Alpha+Draft+Role");

  const row = page.getByRole("row", { name: /Alpha Draft Role/ });
  await expect(row).toBeVisible();

  // Idempotent: whatever the fixture starts as, it ends flagged.
  if ((await row.getByRole("button", { name: /^Approve/ }).count()) > 0) {
    await row.getByRole("button", { name: /^Approve/ }).click();
    await expect(row).toContainText("Approved");
    await expect(row.getByRole("button", { name: /^Approve/ })).toHaveCount(0);
    await expect(row.getByRole("status")).toContainText("is approved");

    // The new state is the database's, not a client-side toggle.
    await page.reload();
    await expect(row).toContainText("Approved");
  }

  await row.getByRole("button", { name: /^Flag/ }).click();
  await expect(row).toContainText("Flagged");
  await expect(row.getByRole("button", { name: /^Flag/ })).toHaveCount(0);
  await expect(row.getByRole("status")).toContainText("is flagged");

  // The job's own status is untouched: moderation is a separate axis.
  await expect(row).toContainText("Draft");
});

test("a candidate cannot open the admin job list", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/jobs");

  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { name: "Job moderation", level: 1 }),
  ).toHaveCount(0);
});
