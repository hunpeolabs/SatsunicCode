import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect } from "@playwright/test";
test("shared chrome on public pages, excluded on code workspace and Studio; roadmap copy removed", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/roadmaps",
    "/roadmaps/dsa",
    "/roadmaps/ai-engineer",
    "/practice",
    "/learn/arrays",
    "/settings",
    "/account",
    "/account/saved",
    "/account/submissions",
    "/progress",
    "/projects",
    "/companies",
    "/salaries",
    "/interview-board",
    "/org",
    "/missing",
  ]) {
    await page.goto(route);
    await expect(page.locator(".site-header")).toBeVisible();
    await expect(page.locator(".site-footer")).toBeVisible();
  }
  await page.goto("/roadmaps/dsa");
  await expect(
    page.getByText("Learning activity is not connected yet.", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      "— means verified progress is unavailable; it does not claim zero solved.",
      { exact: true },
    ),
  ).toHaveCount(0);
  await expect(page.locator(".dsa-about")).toHaveCount(0);
  for (const route of ["/studio", "/admin"]) {
    await page.goto(route);
    await expect(page.locator(".site-header")).toHaveCount(0);
    await expect(page.locator(".site-footer")).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: /Sign in to open Studio|Đăng nhập để mở Studio/,
      }),
    ).toBeVisible();
  }
  for (const route of [
    "/practice/contains-duplicate",
    "/practice/peak-requests",
  ]) {
    await page.goto(route);
    await expect(page.locator(".site-header")).toHaveCount(0);
    await expect(page.locator(".site-footer")).toHaveCount(0);
  }
  await page.goto("/practice");
  await expect(page.locator(".site-header")).toBeVisible();
  await expect(page.locator(".site-footer")).toBeVisible();
});

test("account routes preserve workspace drafts, shared counts and separate Studio progress", async ({
  page,
}) => {
  test.setTimeout(75000);
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "light");
    localStorage.setItem("satsuniccode.editor", "textarea");
  });
  await page.goto("/account");
  await page.evaluate(async (repoRoot) => {
    const fixture = await import(
      /* @vite-ignore */ String(
        repoRoot + "/tests/e2e/fixtures/emulator-identity.ts",
      )
    );
    await fixture.createSyntheticIdentity(
      `pp-draft-${Date.now()}@example.test`,
    );
  }, repoViteRoot);
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
  await page.goto("/practice/contains-duplicate");
  const source = page.getByRole("textbox", {
    name: "Your source code",
    exact: true,
  });
  await source.fill("# private profile-progress journey");
  await page
    .getByLabel("Self-reported progress · Contains Duplicate", { exact: true })
    .selectOption("PRACTICED");
  await expect(
    page.getByLabel("Self-reported progress · Contains Duplicate", {
      exact: true,
    }),
  ).toHaveValue("PRACTICED");
  await page.locator(".account-trigger").click();
  await page.getByRole("menuitem", { name: "My profile", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.locator(".learner-stats")).toContainText("1 / 450");
  await page
    .locator(".account-page-tabs")
    .getByRole("link", { name: "Progress", exact: true })
    .click();
  await expect(page.locator(".learner-overview").first()).toContainText(
    "1 / 150",
  );
  await expect(
    page.getByRole("heading", { name: "Versioned roadmaps", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("No attained outcomes have been recorded.", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".learner-resume")).toContainText(
    "Contains Duplicate",
  );
  // Practice is directly addressable but no longer a navigation destination.
  await expect(
    page.getByRole("link", { name: "Continue learning", exact: true }),
  ).toHaveCount(0);
  await page.goto("/practice/contains-duplicate");
  await expect(page).toHaveURL(/\/practice\/contains-duplicate$/);
  await expect(source).toHaveValue("# private profile-progress journey");
  await page.getByLabel("Programming language").selectOption("javascript");
  await source.fill("// independent javascript draft");
  await page.goto("/account/saved");
  await page.goto("/practice/contains-duplicate");
  await page.getByLabel("Programming language").selectOption("python");
  await expect(source).toHaveValue("# private profile-progress journey");
  await page.getByLabel("Programming language").selectOption("javascript");
  await expect(source).toHaveValue("// independent javascript draft");
  await page.goto("/practice/peak-requests");
  await expect(
    page.getByRole("textbox", { name: "Your source code", exact: true }),
  ).not.toHaveValue(/independent javascript draft/);
  await page.goto("/practice");
  // Cold emulator reads share the atomic admission counter. Wait for the
  // dashboard's rendered success state before asserting its catalog values.
  await expect(
    page.getByRole("link", { name: "View my progress", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await page
    .locator(".reference-catalog summary")
    .filter({ hasText: "Arrays & Hashing" })
    .first()
    .click();
  await expect(
    page
      .getByText("Contains Duplicate", { exact: true })
      .first()
      .locator("xpath=ancestor::tr"),
  ).toContainText("Practiced");
  await page.goto("/roadmaps/dsa?topic=Arrays%20%26%20Hashing");
  await expect(
    page.getByRole("link", { name: "View my progress", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await expect(
    page
      .getByText("Contains Duplicate", { exact: true })
      .first()
      .locator("xpath=ancestor::tr"),
  ).toContainText("Practiced");
  await page.goto("/progress");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await page.goto("/practice");
  // Execution routes are intentionally private in the current discovery policy.
  await expect(
    page.locator('meta[name="robots"][content="noindex, nofollow"]'),
  ).toHaveCount(1);
});
