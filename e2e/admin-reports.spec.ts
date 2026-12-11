import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The Reports queue (task 6.3): a visitor files a report from the public job
 * page, and an administrator resolves it. This is the whole chain, because the
 * database policy is what makes the control work - the page offers no button
 * that could only fail.
 *
 * The product deliberately has no way to delete a report, so this spec adds one
 * resolved row per run. That is stated rather than hidden: the row is the
 * evidence that the audit trail is real.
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
  await sharedSignIn(page, email, password);
}

test("a report can be filed and resolved, and the decision reaches the audit log", async ({
  page,
}) => {
  test.skip(
    !adminEmail || !adminPassword || !candidateEmail || !candidatePassword,
    "Admin and candidate credentials not set.",
  );

  const marker = `e2e report ${Date.now()}`;

  // 1. A signed-in visitor files the report through the real form.
  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/jobs");
  await page
    .getByRole("link", { name: /Alpha Published Role/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.getByText("Report this job", { exact: true }).click();
  await page.getByLabel("Reason").selectOption("spam");
  await page.getByLabel("What should the reviewer know?").fill(marker);
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("Report sent", { exact: false })).toBeVisible();

  // 2. An administrator finds it and closes it.
  await page.context().clearCookies();
  await signIn(page, adminEmail, adminPassword);
  await page.goto("/admin/reports?status=open");

  const row = page.getByRole("row", { name: new RegExp(marker) });
  await expect(row).toBeVisible();
  await expect(row.getByText("Open", { exact: true })).toBeVisible();

  await row.getByRole("button", { name: /^Resolve/ }).click();

  // The row leaves the open filter, because the status is the database's.
  await expect(page.getByRole("status")).toContainText("0 reports match");
  await expect(page.getByRole("row", { name: new RegExp(marker) })).toHaveCount(0);

  // It is in the resolved list, and the only move left is reopening it.
  await page.goto("/admin/reports?status=resolved");
  const resolvedRow = page.getByRole("row", { name: new RegExp(marker) });
  await expect(resolvedRow.getByText("Resolved", { exact: true })).toBeVisible();
  await expect(resolvedRow.getByRole("button", { name: /^Reopen/ })).toBeVisible();
  await expect(resolvedRow.getByRole("button", { name: /^Resolve/ })).toHaveCount(0);

  await page.reload();
  await expect(
    page.getByRole("row", { name: new RegExp(marker) }).getByText("Resolved", {
      exact: true,
    }),
  ).toBeVisible();

  // 3. The database trigger wrote a readable audit row, not an "Other action".
  //    The resolve just happened, so its row is the newest report entry.
  await page.goto("/admin/audit?entity=report");
  const auditRow = page.locator("tbody tr").first();
  await expect(auditRow).toContainText("Report status");
  await expect(auditRow).toContainText("open to resolved");
});

test("a candidate cannot open the report queue", async ({ page }) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto("/admin/reports");

  await expect(page).toHaveURL("http://localhost:3000/", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Reports", level: 1 })).toHaveCount(0);
});
