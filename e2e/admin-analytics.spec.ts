import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The admin analytics page (task 6.5). The figures are live aggregates, so the
 * assertions check the page's shape — the four sections and their honest empty
 * states — rather than numbers that change with every fixture row.
 */
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
const candidateEmail = process.env.E2E_USER_B_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_B_PASSWORD ?? "";

test("an admin sees every analytics section", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin/analytics");

  await expect(page.getByRole("heading", { name: "Analytics", level: 1 })).toBeVisible();

  const growth = page.locator("section").filter({ hasText: "Signups, last 6 months" });
  await expect(growth.getByText("New accounts per month.")).toBeVisible();
  // Six month rows, each with a count cell.
  await expect(growth.locator("li")).toHaveCount(6);

  const funnel = page.locator("section").filter({ hasText: "Application funnel" });
  await expect(funnel.getByText("Applications in each state now.")).toBeVisible();
  // The eight known stages, always present even at zero.
  const rows = funnel.locator("li");
  for (const stage of [
    "Submitted",
    "Under review",
    "Shortlisted",
    "In interview",
    "Offer sent",
    "Hired",
    "Rejected",
    "Withdrawn",
  ]) {
    await expect(rows.getByText(stage, { exact: true })).toBeVisible();
  }

  const board = page.locator("section").filter({ hasText: "Job board" });
  await expect(board.getByText("Awaiting moderation", { exact: true })).toBeVisible();
  await expect(board.getByText("Live now")).toBeVisible();
  await expect(board.getByText("Closed or archived")).toBeVisible();

  const employers = page.locator("section").filter({ hasText: "Busiest employers" });
  // The fixture companies carry jobs, so the list is populated; either way the
  // section renders and says which it is.
  await expect(employers.getByText("Alpha Test Co", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("heading", { name: "Analytics", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("the sidebar link opens the analytics page", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin");
  await page.getByRole("link", { name: "Analytics" }).click();
  await expect(page).toHaveURL(/\/admin\/analytics/);
});

test("a candidate cannot open the analytics page", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/analytics");
  await expect(page).not.toHaveURL(/\/admin\/analytics/);
});
