import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { dsaProblems } from "../../packages/domain/src/dsa-catalog";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "light");
    localStorage.setItem("satsuniccode.editor", "textarea");
  });
});

async function identity(page: Page, email: string) {
  await page.goto("/progress");
  await page.evaluate(
    async ({ repoRoot, argument: email }) => {
      const fixture = await import(
        /* @vite-ignore */ String(
          repoRoot + "/tests/e2e/fixtures/emulator-identity.ts",
        )
      );
      await fixture.createSyntheticIdentity(email);
    },
    { repoRoot: repoViteRoot, argument: email },
  );
  await expect(
    page.getByRole("heading", { name: "Problem progress" }),
  ).toBeVisible();
}

test("problem and legacy progress persist across workspace, collection, review and calendar", async ({
  page,
}) => {
  await identity(page, `pp-progress-${Date.now()}@example.test`);
  const status = page.getByLabel(
    "Self-reported progress · Contains Duplicate",
    { exact: true },
  );
  await status.selectOption("PRACTICED");
  await expect(status).toHaveValue("PRACTICED");
  await expect(page.locator(".learner-overview").first()).toContainText(
    "1 / 150",
  );
  await page.reload();
  await expect(status).toHaveValue("PRACTICED");
  await page.getByLabel("Collection", { exact: true }).selectOption("blind75");
  await expect(page.locator(".learner-overview").first()).toContainText(
    "1 / 75",
  );
  await page.goto("/practice/contains-duplicate");
  const workspace = page.getByLabel(
    "Self-reported progress · Contains Duplicate",
    { exact: true },
  );
  await expect(workspace).toHaveValue("PRACTICED");
  await workspace.selectOption("NEEDS_REVIEW");
  await expect(workspace).toHaveValue("NEEDS_REVIEW");
  await page.goto("/progress");
  await expect(
    page.getByRole("heading", { name: /Review queue/ }),
  ).toContainText("1");
  await expect(page.locator(".learner-calendar .active")).toHaveCount(1);
  const calendar = page
    .locator("section")
    .filter({
      has: page.getByRole("heading", {
        name: "Learning calendar · Last 12 weeks",
        exact: true,
      }),
    })
    .last();
  await page.locator(".learner-calendar .active").click();
  await expect(calendar.getByRole("status")).toContainText(
    "new learning milestones",
  );
  await page.getByText("View calendar as a list", { exact: true }).click();
  await expect(calendar.locator("ul li")).toHaveCount(1);

  await page.getByText("Saved topic progress", { exact: true }).click();
  const topic = page.getByLabel("Self-reported status · Arrays & Hashing", {
    exact: true,
  });
  await topic.selectOption("REVIEWED");
  await expect(topic).toHaveValue("REVIEWED");
  await page.goto("/learn/request-window");
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const api = await import(
          /* @vite-ignore */ String("/src/features/learner/api.ts")
        );
        const { authReady } = await import(
          /* @vite-ignore */ String("/src/firebase.ts")
        );
        await authReady;
        return (await api.getProgress()).resume;
      }),
    )
    .toBe("/learn/request-window");
  await page.goto("/progress");
  await expect(
    page.getByRole("link", { name: "Continue learning", exact: true }),
  ).toHaveAttribute("href", "/learn/request-window");
  await page.getByLabel("Find a problem").fill("NoSuchProblem");
  await expect(
    page.getByText("No matching problems. Try changing the filters."),
  ).toBeVisible();
  await page.getByLabel("Find a problem").clear();
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(
    page.getByRole("heading", { name: "Tiến độ học của tôi" }),
  ).toBeVisible();
  for (const width of [390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: "docs/evidence/profile-progress-v1-app-mobile.jpg",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Menu — mở điều hướng", exact: true })
    .click();
  await page
    .getByRole("button", { name: /giao diện|theme|dark|tối/i })
    .first()
    .click();
  await page.keyboard.press("Escape");
  await page
    .locator(".clean-header")
    .evaluate((e) =>
      Promise.all(e.getAnimations().map((a) => a.finished.catch(() => {}))),
    );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: "docs/evidence/profile-progress-v1-app-dark.jpg",
    fullPage: true,
  });
});

test("saved pagination reaches starred matches beyond first page", async ({
  page,
}) => {
  await identity(page, `pp-saved-${Date.now()}@example.test`);
  const uid = await page.evaluate(async () => {
    const { auth } = await import(
      /* @vite-ignore */ String("/src/firebase.ts")
    );
    return auth.currentUser.uid;
  });
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
    throw new Error("Explicit demo emulator host required");
  const app =
      getApps().find((a) => a.name === "pp-browser") ??
      initializeApp({ projectId: "demo-satsuniccode" }, "pp-browser"),
    db = getFirestore(app),
    batch = db.batch();
  dsaProblems.slice(0, 60).forEach((p, i) => {
    batch.set(db.doc(`dsaReferences/${p.slug}`), {
      contentState: "REFERENCE_ONLY",
    });
    batch.set(db.doc(`users/${uid}/bookmarks/${p.slug}`), {
      problemSlug: p.slug,
      starred: true,
      changedBy: uid,
      changedDate: Timestamp.fromMillis(1700000000000 + i),
      schemaVersion: 1,
    });
  });
  await batch.commit();
  await page.goto("/account/saved");
  await expect(
    page.getByText("50 items loaded", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Find saved problems").fill(dsaProblems[0]!.title);
  await expect(
    page.getByRole("heading", { name: "No matching problems", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Load more", exact: true }).click();
  await expect(
    page
      .locator(".account-data-row")
      .getByText(dsaProblems[0]!.title, { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator('.account-data-row a[href^="/practice"]'),
  ).toHaveCount(0);
  await expect(
    page.getByText("60 items loaded", { exact: true }),
  ).toBeVisible();
});

for (const section of ["saved", "submissions"] as const) {
  test(`${section} offline reads never claim empty; native reload restores confirmed records`, async ({
    page,
  }) => {
    test.setTimeout(75000);
    await identity(page, `pp-offline-${section}-${Date.now()}@example.test`);
    const uid = await page.evaluate(async () => {
      const { auth } = await import(
        /* @vite-ignore */ String("/src/firebase.ts")
      );
      return auth.currentUser.uid;
    });
    if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
      throw new Error("Explicit demo emulator host required");
    const app =
      getApps().find((a) => a.name === "pp-browser") ??
      initializeApp({ projectId: "demo-satsuniccode" }, "pp-browser");
    await getFirestore(app)
      .doc(
        `users/${uid}/${section === "saved" ? "bookmarks/contains-duplicate" : "submissions/offline-fixture"}`,
      )
      .set(
        section === "saved"
          ? {
              problemSlug: "contains-duplicate",
              starred: true,
              changedBy: uid,
              changedDate: Timestamp.now(),
              schemaVersion: 1,
            }
          : {
              problemRevision: "duplicate-check-v1",
              createdDate: Timestamp.now(),
            },
      );
    const transport =
      /^http:\/\/127\.0\.0\.1:\d+\/google\.firestore\.v1\.Firestore\//;
    for (const vi of [false, true]) {
      await page.addInitScript((vi) => {
        localStorage.setItem("satsuniccode.locale", vi ? "vi" : "en");
        localStorage.setItem("satsuniccode.theme", vi ? "dark" : "light");
      }, vi);
      let blocked = 0;
      await page.route(transport, (route) => {
        blocked++;
        return route.abort();
      });
      await page.goto(`/account/${section}`);
      const account = page.locator(".learner-account");
      await expect(account.getByRole("alert")).toContainText(
        vi
          ? /Chưa kết nối được dịch vụ|Tải dữ liệu lâu hơn dự kiến/
          : /The service is unavailable|Loading is taking longer than expected/,
        { timeout: 20000 },
      );
      expect(blocked).toBeGreaterThan(0);
      await expect(
        account.getByText(
          /^(You have no saved problems yet\.|You have no stored submissions yet\.|Bạn chưa lưu bài nào\.|Bạn chưa có bài nộp được lưu\.)$/,
        ),
      ).toHaveCount(0);
      await expect(
        account.getByText(/^(0 items loaded|0 mục đã tải)$/),
      ).toHaveCount(0);
      await page.setViewportSize({ width: 390, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      // Axe should inspect the settled surface after the native reload fade.
      const content = page.locator(".learner-content");
      await content.evaluate(async (element) => {
        await Promise.all(
          element.getAnimations().map((animation) => animation.finished),
        );
      });
      await expect(content).toHaveCSS("opacity", "1");
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: `docs/evidence/profile-progress-offline-read-v3-${section}-${vi ? "vi-dark" : "en-light"}-offline.png`,
        fullPage: true,
      });
      await page.unroute(transport);
      await page.reload();
      await expect(account.getByRole("alert")).toHaveCount(0);
      if (section === "saved")
        await expect(
          account.locator(".account-data-row").getByText("Contains Duplicate", {
            exact: true,
          }),
        ).toBeVisible();
      else {
        await expect(account.locator(".account-data-row")).toContainText(
          vi ? "Bài nộp" : "Submission",
        );
        await expect(account.locator(".account-data-row")).toContainText(
          vi ? "Chưa có kết quả chấm" : "No graded result",
        );
      }
      await expect(
        account.getByText(vi ? "1 mục đã tải" : "1 items loaded", {
          exact: true,
        }),
      ).toBeVisible();
      // Axe should inspect the settled surface after the native reload fade.
      await content.evaluate(async (element) => {
        await Promise.all(
          element.getAnimations().map((animation) => animation.finished),
        );
      });
      await expect(content).toHaveCSS("opacity", "1");
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    await page.evaluate(async (repoRoot) => {
      const fixture = await import(
        /* @vite-ignore */ String(
          repoRoot + "/tests/e2e/fixtures/emulator-identity.ts",
        )
      );
      await fixture.createSyntheticIdentity(
        `pp-offline-empty-${Date.now()}@example.test`,
      );
    }, repoViteRoot);
    const account = page.locator(".learner-account");
    await expect(
      account.getByText(
        section === "saved"
          ? "Bạn chưa lưu bài nào."
          : "Bạn chưa có bài nộp được lưu.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      account.getByText("0 mục đã tải", { exact: true }),
    ).toBeVisible();
    await expect(account.locator(".account-data-row")).toHaveCount(0);
  });
}

test("stale and partial sections keep available progress, then recover", async ({
  page,
}) => {
  await identity(page, `pp-partial-${Date.now()}@example.test`);
  await page.route("**/us-central1/getLearnerDashboard", async (route) => {
    const response = await route.fetch(),
      body = await response.json();
    body.result.daysAvailable = false;
    body.result.eventsAvailable = false;
    body.result.days = [];
    body.result.events = [];
    await route.fulfill({ response, json: body });
  });
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(
    page.getByText(
      "The calendar could not be loaded. This week's active days are unknown.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Problem progress" }),
  ).toBeVisible();
  await expect(page.locator(".learner-overview")).toContainText("—");
  await page.unroute("**/us-central1/getLearnerDashboard");
  await page.getByRole("button", { name: "Reload calendar" }).click();
  await expect(page.locator(".learner-calendar button")).toHaveCount(84);
  await page.route("**/us-central1/getLearnerDashboard", (route) =>
    route.abort(),
  );
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: /could not be loaded|unavailable/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Problem progress" }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("direct account replacement remounts private saved lists", async ({
  page,
}) => {
  await identity(page, `pp-list-a-${Date.now()}@example.test`);
  const uid = await page.evaluate(async () => {
    const { auth } = await import(
      /* @vite-ignore */ String("/src/firebase.ts")
    );
    return auth.currentUser.uid;
  });
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
    throw new Error("Demo emulator required");
  const app =
    getApps().find((a) => a.name === "pp-browser") ??
    initializeApp({ projectId: "demo-satsuniccode" }, "pp-browser");
  await getFirestore(app).doc(`users/${uid}/bookmarks/contains-duplicate`).set({
    problemSlug: "contains-duplicate",
    starred: true,
    changedBy: uid,
    changedDate: Timestamp.now(),
    schemaVersion: 1,
  });
  await page.goto("/account/saved");
  await expect(
    page
      .locator(".account-data-row")
      .getByText("Contains Duplicate", { exact: true }),
  ).toBeVisible();
  const old = await page.locator(".learner-account").elementHandle();
  await page.evaluate(async (repoRoot) => {
    const fixture = await import(
      /* @vite-ignore */ String(
        repoRoot + "/tests/e2e/fixtures/emulator-identity.ts",
      )
    );
    await fixture.createSyntheticIdentity(
      `pp-list-b-${Date.now()}@example.test`,
    );
  }, repoViteRoot);
  await expect(
    page
      .locator(".account-data-row")
      .getByText("Contains Duplicate", { exact: true }),
  ).toHaveCount(0);
  expect(
    await page
      .locator(".learner-account")
      .evaluate((node, previous) => node !== previous, old),
  ).toBe(true);
  await expect(
    page.getByText("You have no saved problems yet.", { exact: true }),
  ).toBeVisible();
});

test("history refresh fences a delayed earlier page without skipping records", async ({
  page,
}) => {
  await identity(page, `pp-history-${Date.now()}@example.test`);
  const uid = await page.evaluate(async () => {
    const { auth } = await import(
      /* @vite-ignore */ String("/src/firebase.ts")
    );
    return auth.currentUser.uid;
  });
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
    throw new Error("Demo emulator required");
  const app =
    getApps().find((a) => a.name === "pp-browser") ??
    initializeApp({ projectId: "demo-satsuniccode" }, "pp-browser");
  const db = getFirestore(app),
    now = Date.now();
  async function events(from: number, to: number) {
    const batch = db.batch();
    for (let i = from; i < to; i++)
      batch.set(
        db.doc(`users/${uid}/learningEvents/${now + i}_${crypto.randomUUID()}`),
        {
          resource: `practice:${dsaProblems[i]!.slug}`,
          status: "PRACTICED",
          atMs: now + i,
          day: new Date(now).toISOString().slice(0, 10),
          timezone: "UTC",
        },
      );
    await batch.commit();
  }
  await events(0, 30);
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(page.locator(".learner-history li")).toHaveCount(20);
  let release!: () => void, received!: () => void, fulfilled!: () => void;
  const completed = new Promise<void>((resolve) => {
    fulfilled = resolve;
  });
  const hold = new Promise<void>((resolve) => {
      release = resolve;
    }),
    started = new Promise<void>((resolve) => {
      received = resolve;
    });
  await page.route(
    "**/us-central1/getLearnerDashboard",
    async (route) => {
      if (!route.request().postDataJSON().data.eventCursor) {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      received();
      await hold;
      await route.fulfill({ response });
      fulfilled();
    },
    { times: 1 },
  );
  await page
    .getByRole("button", { name: "Load earlier activity", exact: true })
    .click();
  await started;
  await events(30, 35);
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(page.locator(".learner-history li")).toHaveCount(20);
  await expect(
    page
      .locator(".learner-history")
      .getByText(dsaProblems[34]!.title, { exact: true }),
  ).toBeVisible();
  release();
  await completed;
  await page.unroute("**/us-central1/getLearnerDashboard");
  await page
    .getByRole("button", { name: "Load earlier activity", exact: true })
    .click();
  await expect(page.locator(".learner-history li")).toHaveCount(35);
  for (let i = 0; i < 35; i++)
    await expect(
      page
        .locator(".learner-history")
        .getByText(dsaProblems[i]!.title, { exact: true }),
    ).toBeVisible();
  await expect(
    page.locator('.learner-history a[href^="/practice"]'),
  ).toHaveCount(0);
});

test("status conflicts load latest and uncertain practice retry keeps its command", async ({
  page,
}) => {
  await identity(page, `pp-status-retry-${Date.now()}@example.test`);
  const status = page.getByLabel(
    "Self-reported progress · Contains Duplicate",
    { exact: true },
  );
  await page.route(
    "**/us-central1/changeLearningProgress",
    (route) =>
      route.fulfill({
        status: 409,
        json: {
          error: {
            status: "ABORTED",
            message: "Another session changed progress",
          },
        },
      }),
    { times: 1 },
  );
  await status.selectOption("PRACTICED");
  const control = page
    .locator(".learner-status-control")
    .filter({ has: status });
  await expect(control.getByRole("alert")).toContainText("another session");
  await expect(
    control.getByRole("button", { name: "Retry", exact: true }),
  ).toHaveCount(0);
  // A failed recovery read must keep the stale revision locked.
  await page.route(
    "**/us-central1/getLearnerDashboard",
    (route) =>
      route.fulfill({
        status: 503,
        json: {
          error: { status: "UNAVAILABLE", message: "Held recovery failure" },
        },
      }),
    { times: 1 },
  );
  const latest = control.getByRole("button", {
    name: "Load latest progress",
    exact: true,
  });
  await latest.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "service is unavailable" }),
  ).toBeVisible();
  await expect(status).toBeDisabled();
  await expect(latest).toBeEnabled();
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let observed!: () => void;
  const requested = new Promise<void>((resolve) => {
    observed = resolve;
  });
  await page.route("**/us-central1/getLearnerDashboard", async (route) => {
    observed();
    await held;
    await route.continue();
  });
  await latest.click();
  await requested;
  await expect(status).toBeDisabled();
  await expect(latest).toBeDisabled();
  release();
  await expect(status).toBeEnabled();
  await page.unroute("**/us-central1/getLearnerDashboard");
  const ids: string[] = [];
  let first = true;
  await page.route("**/us-central1/changeLearningProgress", async (route) => {
    ids.push(route.request().postDataJSON().data.requestId);
    if (first) {
      first = false;
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await status.selectOption("PRACTICED");
  await expect(control.getByRole("alert")).toBeVisible();
  await control.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(status).toBeEnabled();
  await expect(status).toHaveValue("PRACTICED");
  expect(ids.length).toBe(2);
  expect(ids[0]).toBe(ids[1]);
  await page.unroute("**/us-central1/changeLearningProgress");
  await page.getByText("Saved topic progress", { exact: true }).click();
  const topic = page.getByLabel("Self-reported status · Arrays & Hashing", {
    exact: true,
  });
  await page.route(
    "**/us-central1/changeLearningProgress",
    (route) =>
      route.fulfill({
        status: 409,
        json: {
          error: {
            status: "ABORTED",
            message: "Another session changed progress",
          },
        },
      }),
    { times: 1 },
  );
  await topic.selectOption("REVIEWED");
  const row = topic.locator("..", {}).locator("..", {});
  await expect(row.getByRole("alert")).toBeVisible();
  await expect(
    row.getByRole("button", { name: "Retry", exact: true }),
  ).toHaveCount(0);
  let releaseTopic!: () => void;
  const topicHeld = new Promise<void>((resolve) => {
    releaseTopic = resolve;
  });
  let sawTopic!: () => void;
  const topicRequested = new Promise<void>((resolve) => {
    sawTopic = resolve;
  });
  await page.route("**/us-central1/getLearningProgress", async (route) => {
    sawTopic();
    await topicHeld;
    await route.continue();
  });
  await row
    .getByRole("button", { name: "Load latest progress", exact: true })
    .click();
  await topicRequested;
  await expect(topic).toBeDisabled();
  releaseTopic();
  await expect(topic).toBeEnabled();
  await page.unroute("**/us-central1/getLearningProgress");
  await topic.selectOption("REVIEWED");
  await expect(topic).toHaveValue("REVIEWED");
});
