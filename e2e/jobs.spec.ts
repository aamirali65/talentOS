import { expect, test } from "@playwright/test";
import { signIn as sharedSignIn } from "./sign-in";

/*
 * The public job board and the apply path. The fixtures publish exactly two
 * jobs and leave one draft, so the draft is the proof that a non-public row
 * never reaches the board or a detail URL. The apply test uses candidate B,
 * who has a CV, and is cleaned up by the run that follows.
 */
const candidateEmail = process.env.E2E_USER_B_EMAIL ?? "";
const candidatePassword = process.env.E2E_USER_B_PASSWORD ?? "";
const employerEmail = process.env.E2E_EMPLOYER_EMAIL ?? "";
const employerPassword = process.env.E2E_EMPLOYER_PASSWORD ?? "";

const BETA = "b1111111-1111-4111-8111-111111111111";
const DRAFT = "a2222222-2222-4222-8222-222222222222";

async function signIn(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await sharedSignIn(page, email, password);
}

test("a guest sees the published jobs and nothing else", async ({ page }) => {
  await page.goto("/jobs");

  await expect(page.getByRole("heading", { name: "Jobs", level: 1 })).toBeVisible();
  await expect(page.getByRole("status")).toContainText(/\d+ open roles?/);

  await expect(page.getByRole("heading", { name: "Alpha Published Role" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beta Published Role" })).toBeVisible();
  await expect(page.getByText("Alpha Draft Role")).toHaveCount(0);

  // The draft has a detail URL too; a guest must not be able to open it.
  await page.goto(`/jobs/${DRAFT}`);
  await expect(page.getByRole("heading", { name: "Alpha Draft Role" })).toHaveCount(0);
});

test("the landing header opens the job board and the filters are present", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Marketing" });
  await expect(nav.getByRole("link", { name: "Jobs" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "For candidates" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "For employers" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Features" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Home" })).toHaveCount(0);

  await nav.getByRole("link", { name: "Jobs" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await expect(page.getByLabel("Search jobs by title")).toBeVisible();
  await expect(page.getByLabel("Filter by location")).toBeVisible();
});

test("search and the arrangement filter narrow the board", async ({ page }) => {
  await page.goto("/jobs");

  await page.getByLabel("Search jobs by title").fill("Beta");
  await page.getByRole("button", { name: "Filter" }).click();

  await expect(page).toHaveURL(/q=Beta/);
  await expect(page.getByRole("status")).toContainText("1 role match");
  await expect(page.getByRole("heading", { name: "Beta Published Role" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alpha Published Role" })).toHaveCount(
    0,
  );

  // The filter is in the URL, so a reload keeps it.
  await page.reload();
  await expect(page.getByLabel("Search jobs by title")).toHaveValue("Beta");

  await page.getByLabel("Filter by work arrangement").selectOption("remote");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/arrangement=remote/);
  // The fixtures are on-site, so this is a real empty result, not an error.
  await expect(page.getByText("No jobs match these filters.")).toBeVisible();
});

test("a guest is asked to sign in before applying", async ({ page }) => {
  await page.goto(`/jobs/${BETA}`);

  await expect(page.getByRole("heading", { name: "Beta Published Role" })).toBeVisible();
  const signIn = page.getByRole("link", { name: "Sign in to apply" });
  await expect(signIn).toBeVisible();
  await expect(signIn).toHaveAttribute(
    "href",
    `/login?next=${encodeURIComponent(`/jobs/${BETA}`)}`,
  );
  await expect(page.getByRole("button", { name: "Apply" })).toHaveCount(0);
});

test("a candidate applies with consent and sees the real state afterwards", async ({
  page,
}) => {
  test.skip(!candidateEmail || !candidatePassword, "Candidate B credentials not set.");

  await signIn(page, candidateEmail, candidatePassword);
  await page.goto(`/jobs/${BETA}`);

  await expect(page.getByRole("heading", { name: "Beta Published Role" })).toBeVisible();

  // Whatever the fixture starts as, it ends applied.
  if ((await page.getByRole("button", { name: "Apply" }).count()) > 0) {
    // The CV the candidate already uploaded is offered, and preselected.
    await expect(page.getByLabel("CV", { exact: true })).toHaveValue(/.+/);

    await page.getByLabel(/I agree to apply/).check();
    await page.getByRole("button", { name: "Apply" }).click();

    // Applying lands on the dashboard with the new application highlighted.
    await expect(page).toHaveURL(/\/dashboard\?applied=/, { timeout: 30_000 });
    await expect(page.getByRole("status")).toContainText("Application sent");
    await expect(
      page.getByRole("link", { name: "Beta Published Role" }).first(),
    ).toBeVisible();

    await page.goto(`/jobs/${BETA}`);
  }

  await expect(page.getByText("Status: Submitted")).toBeVisible();

  // The state is the database's, not a client-side flag.
  await page.reload();
  await expect(page.getByText(/^Applied /)).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply" })).toHaveCount(0);
});

test("an employer is told that applications come from candidate accounts", async ({
  page,
}) => {
  test.skip(!employerEmail || !employerPassword, "Employer credentials not set.");

  await signIn(page, employerEmail, employerPassword);
  await page.goto(`/jobs/${BETA}`);

  await expect(
    page.getByText(/Applications are sent from a candidate account/),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply" })).toHaveCount(0);
});
