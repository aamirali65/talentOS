import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The candidate notification inbox (task 5.7).
 *
 * The database writes notifications and the app only reads and marks them read,
 * so this spec asserts the page's shape rather than a row count that depends on
 * how many application events the shared fixture has produced. It fails on the
 * honest error state, which is what a broken read looks like.
 */
const candidateEmail = process.env.E2E_USER_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_PASSWORD ?? "";
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";

test("a candidate opens the inbox from the sidebar", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/dashboard");

  await page.getByRole("link", { name: "Notifications", exact: true }).first().click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(
    page.getByRole("heading", { name: "Notifications", level: 1 }),
  ).toBeVisible();

  // A failed read is reported as an error, not disguised as an empty inbox.
  await expect(page.getByText("Your notifications could not be loaded.")).toHaveCount(0);

  // The inbox is either the honest empty state or real rows, never a dead page.
  const empty = page.getByText("No notifications yet.");
  const rows = page
    .getByRole("region", { name: "Notification inbox" })
    .getByRole("listitem");
  await expect(async () => {
    expect((await empty.count()) + (await rows.count())).toBeGreaterThan(0);
  }).toPass();
});

test("the account menu links a candidate to the inbox", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await sharedSignIn(page, candidateEmail, candidatePassword);
  await page.goto("/");
  await page.locator("summary").filter({ hasText: "Account menu for" }).first().click();
  await page.getByRole("link", { name: "Notifications", exact: true }).click();

  await expect(page).toHaveURL(/\/notifications$/);
  await expect(
    page.getByRole("heading", { name: "Notifications", level: 1 }),
  ).toBeVisible();
});

test("an account that is not a candidate cannot open the inbox", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Admin credentials not set.");

  await sharedSignIn(page, adminEmail, adminPassword);
  await page.goto("/notifications");
  await expect(page).not.toHaveURL(/\/notifications/);
});
