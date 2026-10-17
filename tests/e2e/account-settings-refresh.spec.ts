import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { repoViteRoot } from "./fixtures/repo-paths";

async function identity(page: Page, destination: "/account" | "/settings" = "/account") {
  await page.goto(destination);
  await page.evaluate(async (root) => {
    const fixture = await import(
      /* @vite-ignore */ String(
        root + "/tests/e2e/fixtures/emulator-identity.ts",
      )
    );
    await fixture.createSyntheticIdentity(
      `account-refresh-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`,
    );
    await fixture.setSyntheticProfile("Feedcode Learner");
  }, repoViteRoot);
  await expect(
    destination === "/account"
      ? page.getByRole("button", { name: "Edit profile", exact: true })
      : page.getByRole("heading", { name: "Preferences", exact: true }),
  ).toBeVisible();
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "dark");
  });
});

test("preferences work, storage failure stays honest, Community excludes personal progress", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.getByRole("button", { name: "Tối", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await page
    .getByLabel("Trình soạn thảo", { exact: true })
    .selectOption("textarea");
  // Verify persisted values before init-script defaults run in a new document.
  expect(
    await page.evaluate(() => [
      localStorage.getItem("satsuniccode.locale"),
      localStorage.getItem("satsuniccode.theme"),
      localStorage.getItem("satsuniccode.editor"),
    ]),
  ).toEqual(["vi", "light", "textarea"]);
  await page.getByRole("button", { name: "Tiếng Việt", exact: true }).click();
  await page.locator(".more-nav summary").click();
  await expect(page.locator(".more-nav a")).toHaveCount(2);
  await expect(page.locator('.more-nav a[href="/progress"]')).toHaveCount(0);
  await expect(
    page.locator('.account-page-tabs a[href="/progress"]'),
  ).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException("blocked", "SecurityError");
    };
  });
  await page.getByLabel("Code editor", { exact: true }).selectOption("monaco");
  await expect(page.getByRole("alert")).toContainText(
    "could not save preferences",
  );
  await expect(page.getByLabel("Code editor", { exact: true })).toHaveValue(
    "textarea",
  );
  await expect(
    page.getByText("Preferences are stored in this browser.", { exact: true }),
  ).toHaveCount(0);
});

test("settings desktop and mobile, both themes and locales, keyboard and accessibility", async ({
  page,
}) => {
  // Settings has no dashboard dependency; authenticate on the surface under test.
  await identity(page, "/settings");
  for (const locale of ["en", "vi"]) {
    if (locale === "vi")
      await page.getByRole("button", { name: "English", exact: true }).click();
    for (const theme of ["dark", "light"]) {
      const current = await page.locator("body").getAttribute("data-theme");
      if (current !== theme) await page.locator("#account-theme").click();
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.locator("#account-language").focus();
        await expect(page.locator("#account-language")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.locator("#account-theme")).toBeFocused();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        expect(
          (await new AxeBuilder({ page }).include(".learner-layout").analyze())
            .violations,
        ).toEqual([]);
        await page.screenshot({
          path: `docs/evidence/account-settings-refresh-v1/settings-${locale}-${theme}-${width}.png`,
          fullPage: true,
        });
      }
    }
  }
});

test("malformed and failed reads show no false metrics, recover without reload", async ({
  page,
}) => {
  await identity(page);
  await page.route("**/us-central1/getLearnerDashboard", (route) =>
    route.fulfill({ json: { data: {} } }),
  );
  await page.reload();
  await expect(page.locator(".learner-notice[role=alert]")).toContainText(
    "Your data could not be loaded",
  );
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".learner-stats")).toHaveCount(0);
  await expect(page.getByText(/Retry the same update/)).toHaveCount(0);
  await page.unroute("**/us-central1/getLearnerDashboard");
  await page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
});

test("in-flight focus bursts make one read; denied refresh removes private profile data", async ({
  page,
}) => {
  await identity(page);
  let calls = 0;
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/us-central1/getLearnerDashboard", async (route) => {
    calls++;
    await held;
    await route.fulfill({
      status: 403,
      json: {
        error: {
          status: "PERMISSION_DENIED",
          message: "INTERNAL DO NOT DISPLAY",
        },
      },
    });
  });
  await page.evaluate(() => {
    for (let i = 0; i < 15; i++) window.dispatchEvent(new Event("focus"));
  });
  await expect.poll(() => calls).toBe(1);
  release();
  await expect(page.locator(".learner-notice[role=alert]")).toContainText(
    "This account cannot access this data.",
  );
  await expect(page.getByText("INTERNAL DO NOT DISPLAY")).toHaveCount(0);
  await expect(page.locator(".learner-stats")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }),
  ).toHaveCount(0);
  expect(calls).toBe(1);
});

test("slow read ends in retry state after deadline, late data cannot overwrite retry", async ({
  page,
}) => {
  await identity(page);
  let release!: () => void;
  const hold = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    "**/us-central1/getLearnerDashboard",
    async (route) => {
      await hold;
      await route.fulfill({ json: { data: {} } });
    },
    { times: 1 },
  );
  const started = Date.now();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".learner-notice[role=alert]")).toContainText(
    "Loading is taking longer than expected.",
    { timeout: 20000 },
  );
  expect(Date.now() - started).toBeLessThan(19000);
  await expect(page.locator(".learner-notice[role=alert]")).toContainText("previously loaded data");
  await page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.locator(".learner-notice[role=alert]")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
  release();
  await expect(
    page.getByText("Your data could not be loaded. Try again later."),
  ).toHaveCount(0);
  test.info().annotations.push({
    type: "read-deadline-ms",
    description: String(Date.now() - started),
  });
});

test("saved list offline refresh keeps confirmed list; retry and empty state are distinct", async ({
  page,
  context,
}) => {
  await identity(page);
  await page.goto("/account/saved");
  await expect(
    page.getByRole("link", { name: "Explore roadmaps", exact: true }),
  ).toHaveAttribute("href", "/roadmaps");
  await expect(
    page.getByText("You have no saved problems yet.", { exact: true }),
  ).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Refresh list", exact: true }).click();
  await expect(page.locator(".learner-notice[role=alert]")).toContainText("You’re offline");
  await expect(page.locator(".learner-notice[role=alert]")).toContainText(
    "may be incomplete or out of date",
  );
  await context.setOffline(false);
  await page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.locator(".learner-notice[role=alert]")).toHaveCount(0);
  await page
    .getByLabel("Find saved problems", { exact: true })
    .fill("no-match");
  await expect(
    page.getByRole("heading", { name: "No matching problems" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(
    page.getByText("You have no saved problems yet.", { exact: true }),
  ).toBeVisible();
});

test("malformed save acknowledgement never announces success and retries the same receipt", async ({
  page,
}) => {
  await identity(page);
  const ids: string[] = [];
  await page.route("**/us-central1/changeLearnerProfile", async (route) => {
    ids.push(route.request().postDataJSON().data.requestId);
    if (ids.length === 1) {
      await route.fetch();
      await route.fulfill({ json: { data: { saved: true } } });
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Verified acknowledgement");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(page.getByText("Profile saved.", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByLabel("Display name", { exact: true })).toHaveValue(
    "Verified acknowledgement",
  );
  await page
    .getByRole("button", { name: "Retry profile save", exact: true })
    .click();
  await expect(page.getByText("Profile saved.", { exact: true })).toBeVisible();
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});

test("partial progress service failure preserves available sections without a page crash", async ({
  page,
}) => {
  await identity(page);
  await page.route("**/us-central1/getLearningProgress", (route) =>
    route.fulfill({ json: { data: {} } }),
  );
  await page.goto("/progress");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Your data could not be loaded." }),
  ).toBeVisible();
  await expect(page.locator(".learner-overview")).toBeVisible();
  await expect(page.getByText("Quick access", { exact: true })).toHaveCount(0);
  await page.unroute("**/us-central1/getLearningProgress");
  await page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("Quick access", { exact: true })).toBeVisible();
  for (const route of [
    "/account",
    "/progress",
    "/account/saved",
    "/account/submissions",
  ]) {
    await page.goto(route);
    await expect(page.locator(".learner-content")).toBeVisible();
    await expect(page.locator(".loading-region__overlay")).toHaveCount(0);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(
        (await new AxeBuilder({ page }).include(".learner-layout").analyze())
          .violations,
      ).toEqual([]);
      await page.screenshot({
        path: `docs/evidence/account-settings-refresh-v1/${route.replaceAll("/", "_")}-${width}.png`,
        fullPage: true,
      });
    }
  }
});

test("saved pagination keeps 50 confirmed rows through offline failure and appends without duplicates", async ({
  page,
  context,
}) => {
  if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? ""))
    throw new Error("Explicit loopback Firestore emulator required");
  await identity(page);
  const uid = await page.evaluate(
    async () =>
      (await import(/* @vite-ignore */ String("/src/firebase.ts"))).auth
        .currentUser.uid,
  );
  const { initializeApp, getApps } = await import("firebase-admin/app");
  const { getFirestore, Timestamp } = await import("firebase-admin/firestore");
  const { dsaProblems } = await import("../../packages/domain/src/dsa-catalog");
  const app =
    getApps().find((a) => a.name === "account-refresh-tests") ??
    initializeApp({ projectId: "demo-satsuniccode" }, "account-refresh-tests");
  const db = getFirestore(app),
    batch = db.batch();
  for (const [index, problem] of dsaProblems.slice(0, 55).entries()) {
    batch.set(db.doc(`users/${uid}/bookmarks/${problem.slug}`), {
      starred: true,
      problemSlug: problem.slug,
      changedDate: Timestamp.fromMillis(Date.now() - index),
      schemaVersion: 1,
      changedBy: uid,
    });
  }
  await batch.commit();
  await page.goto("/account/saved");
  await expect(page.locator(".account-data-row")).toHaveCount(50);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Load more", exact: true }).click();
  await expect(page.locator(".learner-notice[role=alert]")).toContainText("You’re offline");
  await expect(page.locator(".account-data-row")).toHaveCount(50);
  await context.setOffline(false);
  await page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.locator(".account-data-row")).toHaveCount(55);
  await expect(
    page.getByRole("button", { name: "Load more", exact: true }),
  ).toHaveCount(0);
  const names = await page.locator(".account-data-row").allTextContents();
  expect(new Set(names).size).toBe(55);
  await page.screenshot({
    path: "docs/evidence/account-settings-refresh-v1/saved-populated.png",
    fullPage: true,
  });
});

test("submissions only display recognized verdicts and safe problem labels", async ({
  page,
}) => {
  if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? ""))
    throw new Error("Explicit loopback Firestore emulator required");
  await identity(page);
  const uid = await page.evaluate(
    async () =>
      (await import(/* @vite-ignore */ String("/src/firebase.ts"))).auth
        .currentUser.uid,
  );
  const { initializeApp, getApps } = await import("firebase-admin/app");
  const { getFirestore, Timestamp } = await import("firebase-admin/firestore");
  const app =
    getApps().find((a) => a.name === "account-refresh-tests") ??
    initializeApp({ projectId: "demo-satsuniccode" }, "account-refresh-tests");
  const db = getFirestore(app),
    batch = db.batch();
  for (const [index, verdict] of [
    "ACCEPTED",
    "toString",
    "UNKNOWN_INTERNAL",
  ].entries()) {
    batch.set(db.doc(`users/${uid}/submissions/result-${index}`), {
      problemSlug: index === 0 ? "contains-duplicate" : "private-internal-id",
      verdict,
      createdDate: Timestamp.fromMillis(Date.now() - index),
    });
  }
  await batch.commit();
  await page.goto("/account/submissions");
  await expect(page.locator(".account-data-row")).toHaveCount(3);
  await expect(page.getByText("Accepted", { exact: true })).toBeVisible();
  await expect(page.getByText("No graded result", { exact: true })).toHaveCount(
    2,
  );
  await expect(page.getByText("Submission", { exact: true })).toHaveCount(2);
  await expect(page.locator(".learner-content")).not.toContainText(
    "private-internal-id",
  );
  await expect(page.locator(".learner-content")).not.toContainText(
    "UNKNOWN_INTERNAL",
  );
});
