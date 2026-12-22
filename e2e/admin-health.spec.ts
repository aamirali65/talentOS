import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The admin system-health page (task 6.6). Every figure is a live count, so
 * the assertions check the shape of the page — the three cards, the
 * reachability pill and the matching algorithm version — rather than fixed
 * numbers that would go stale with every new fixture row.
 */
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
const candidateEmail = process.env.E2E_USER_B_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_B_PASSWORD ?? "";

test("an admin sees live database figures and the deployment configuration", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin/health");

  await expect(
    page.getByRole("heading", { name: "System health", level: 1 }),
  ).toBeVisible();

  // By accessible name, not by text: the Configuration card also mentions
  // "Database URL", and a text filter silently matched both sections.
  const database = page.getByRole("region", { name: "Database", exact: true });
  await expect(database.getByText("Reachable")).toBeVisible();
  // The six live figures, none of them reporting an unavailable read.
  await expect(database.getByText("Accounts", { exact: true })).toBeVisible();
  await expect(database.getByText("Suspended accounts")).toBeVisible();
  await expect(database.getByText("Companies awaiting verification")).toBeVisible();
  await expect(database.getByText("Jobs awaiting moderation")).toBeVisible();
  await expect(database.getByText("Open reports")).toBeVisible();
  await expect(database.getByText("Audit records, last 24 hours")).toBeVisible();
  await expect(database.getByText("Unavailable")).not.toBeVisible();

  const configuration = page.getByRole("region", {
    name: "Configuration",
    exact: true,
  });
  await expect(configuration.getByText("AI provider", { exact: true })).toBeVisible();
  await expect(configuration.getByText("Service role key")).toBeVisible();
  // The two variables that decide what the public /api/health probe reports are
  // shown here instead of on the wire (task 8.1, finding S-11).
  await expect(configuration.getByText("Database URL")).toBeVisible();

  const matching = page.getByRole("region", { name: "Matching", exact: true });
  await expect(matching.getByText("det-v1")).toBeVisible();
  await expect(matching.getByText("Deterministic")).toBeVisible();
});

test("the sidebar link opens the health page", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/admin");
  await page.getByRole("link", { name: "System health" }).click();
  await expect(page).toHaveURL(/\/admin\/health/);
});

test("a candidate cannot open the health page", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/health");
  await expect(page).not.toHaveURL(/\/admin\/health/);
});
