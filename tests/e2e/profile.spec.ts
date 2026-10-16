import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "light");
    localStorage.setItem("satsuniccode.editor", "textarea");
  });
});

async function identity(page: Page, email: string) {
  await page.goto("/account");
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
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
}

test("pending command capacity preserves IDs and edits with deliberate browser reload recovery", async ({
  page,
}) => {
  test.setTimeout(120000);
  await identity(page, `pp-capacity-${Date.now()}@example.test`);
  await page.route("**/us-central1/changeLearningProgress", (route) =>
    route.request().postDataJSON().data.action === "activity"
      ? route.continue()
      : route.fulfill({
          status: 503,
          json: {
            error: {
              status: "UNAVAILABLE",
              message: "Synthetic unknown acknowledgement",
            },
          },
        }),
  );
  for (const vi of [false, true]) {
    await page.addInitScript((vi) => {
      localStorage.setItem("satsuniccode.locale", vi ? "vi" : "en");
      localStorage.setItem("satsuniccode.theme", vi ? "dark" : "light");
    }, vi);
    await page.goto(`/practice/contains-duplicate?lang=${vi ? "vi" : "en"}`);
    const select = page.locator(".learner-inline select");
    await expect(select).toBeVisible();
    const failed = await page.evaluate(async (repoRoot) => {
      const api = await import(
        // Use the existing re-export so Vite resolves the same HMR-versioned
        // learner module used by rendered controls, rather than a second map.
        /* @vite-ignore */ String("/src/features/community/api.ts")
      );
      const catalog = await import(
        /* @vite-ignore */ String(
          repoRoot + "/packages/domain/src/dsa-catalog.ts",
        )
      );
      // Settle navigation's logical command before filling all 50 slots.
      await api.changeProgress({
        action: "activity",
        path: "/practice/contains-duplicate",
      });
      const results = await Promise.allSettled(
        catalog.dsaProblems.slice(0, 50).map((p: { slug: string }) =>
          api.changeProgress({
            action: "practice",
            catalogVersion: "dsa-v1",
            slug: p.slug,
            status: "LEARNING",
            expectedRevision: 0,
          }),
        ),
      );
      return results.filter(
        (result) =>
          result.status === "rejected" &&
          result.reason.code === "functions/unavailable",
      ).length;
    }, repoViteRoot);
    expect(failed).toBe(50);
    await select.selectOption("PRACTICED");
    const message = vi
      ? "Quá nhiều thay đổi chưa xác nhận. Sao chép nội dung đang sửa rồi tải lại trang để kiểm tra dữ liệu đã lưu."
      : "Too many unconfirmed changes. Copy your edits, then reload this page to check saved data.";
    await expect(
      page.locator(".learner-inline").getByRole("alert"),
    ).toContainText(message);
    await expect(
      page
        .locator(".learner-inline")
        .getByRole("button", { name: vi ? "Thử lại" : "Retry", exact: true }),
    ).toHaveCount(0);
    await page.locator(".account-trigger").click();
    await page
      .getByRole("menuitem", { name: /My profile|Hồ sơ của tôi/, exact: true })
      .click();
    await page
      .getByRole("button", {
        name: vi ? "Chỉnh sửa hồ sơ" : "Edit profile",
        exact: true,
      })
      .click();
    const field = page.getByLabel(vi ? "Tên hiển thị" : "Display name", {
      exact: true,
    });
    const copied = vi ? "Nội dung được giữ" : "Edits kept before reload";
    await field.fill(copied);
    await page
      .getByRole("button", {
        name: vi ? "Lưu hồ sơ" : "Save profile",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
      message,
    );
    await expect(field).toHaveValue(copied);
    await expect(field).toBeEnabled();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: `docs/evidence/profile-progress-go-live-v2-capacity-${vi ? "vi-dark" : "en-light"}.png`,
    });
    // Exercise the browser's existing unsaved-input confirmation, not an
    // automatic product reload or private browser-storage backup.
    // A canceled native reload has no new document to wait for (Firefox
    // does not resolve page.reload's navigation wait after dismissal).
    const dismissed = page.waitForEvent("dialog");
    await page.evaluate(() => {
      setTimeout(() => window.location.reload(), 0);
    });
    const warning = await dismissed;
    expect(warning.type()).toBe("beforeunload");
    await warning.dismiss();
    await expect(field).toHaveValue(copied);
    await field.click();
    await Promise.all([
      page.waitForEvent("dialog").then(async (warning) => {
        expect(warning.type()).toBe("beforeunload");
        await warning.accept();
      }),
      page.reload({ waitUntil: "domcontentloaded" }),
    ]);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: vi ? "Chỉnh sửa hồ sơ" : "Edit profile",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: vi ? "Chỉnh sửa hồ sơ" : "Edit profile",
        exact: true,
      })
      .click();
    await field.fill(copied);
    await page
      .getByRole("button", {
        name: vi ? "Lưu hồ sơ" : "Save profile",
        exact: true,
      })
      .click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: vi ? "Đã lưu hồ sơ." : "Profile saved." }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: copied, exact: true }),
    ).toBeVisible();
  }
});

test("terminal learner activation is clear in both locales and hides futile retry; transient reads still recover", async ({
  page,
}) => {
  await identity(page, `pp-activation-${Date.now()}@example.test`);
  const terminal = async (route: import("@playwright/test").Route) =>
    route.fulfill({
      status: 400,
      json: {
        error: {
          status: "FAILED_PRECONDITION",
          message: "Learning not enabled",
          details: { reason: "LEARNER_NOT_ENABLED" },
        },
      },
    });
  await page.route("**/us-central1/getLearnerDashboard", terminal);
  await page.route("**/us-central1/getLearningProgress", terminal);
  for (const locale of ["en", "vi"])
    for (const dark of [false, true]) {
      await page.addInitScript(
        ({ locale, dark }) => {
          localStorage.setItem("satsuniccode.locale", locale);
          localStorage.setItem("satsuniccode.theme", dark ? "dark" : "light");
        },
        { locale, dark },
      );
      for (const path of ["/account", "/progress"]) {
        await page.goto(path);
        const message =
          locale === "vi"
            ? "Hồ sơ và tiến độ chưa khả dụng cho tài khoản này."
            : "Profile and progress are not available for this account.";
        await expect(
          page.getByRole("alert").filter({ hasText: message }).first(),
        ).toBeVisible();
        await expect(
          page.locator(".learner-notice").getByRole("button", {
            name: locale === "vi" ? "Thử lại" : "Retry",
            exact: true,
          }),
        ).toHaveCount(0);
        await expect(
          page.getByRole("button", { name: /Edit profile|Chỉnh sửa hồ sơ/ }),
        ).toHaveCount(0);
        for (const width of [390, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        await page.setViewportSize({ width: 390, height: 844 });
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
        if (path === "/progress")
          await page.screenshot({
            path: `docs/evidence/profile-progress-go-live-v2-terminal-${locale}-${dark ? "dark" : "light"}.png`,
            fullPage: true,
          });
      }
    }
  await page.unroute("**/us-central1/getLearnerDashboard", terminal);
  await page.unroute("**/us-central1/getLearningProgress", terminal);
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  const transient = (route: import("@playwright/test").Route) =>
    route.fulfill({
      status: 503,
      json: { error: { status: "UNAVAILABLE", message: "Transient failure" } },
    });
  await page.route("**/us-central1/getLearnerDashboard", transient);
  await page.goto("/account");
  await expect(page.locator(".learner-notice[role=alert]")).toContainText("service is unavailable");
  await page.unroute("**/us-central1/getLearnerDashboard", transient);
  await page.locator(".learner-notice").getByRole("button", { name: "Retry", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
});

test("terminal profile rejection retains edits and releases its command ID for a new save", async ({
  page,
}) => {
  await identity(page, `pp-activation-command-${Date.now()}@example.test`);
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Retained local input");
  const ids: string[] = [];
  await page.route("**/us-central1/changeLearnerProfile", async (route) => {
    ids.push(route.request().postDataJSON().data.requestId);
    if (ids.length === 1)
      await route.fulfill({
        status: 400,
        json: {
          error: {
            status: "FAILED_PRECONDITION",
            message: "Learning not enabled",
            details: { reason: "LEARNER_NOT_ENABLED" },
          },
        },
      });
    else await route.continue();
  });
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "Profile and progress are not available for this account.",
  );
  await expect(page.getByLabel("Display name", { exact: true })).toHaveValue(
    "Retained local input",
  );
  await expect(
    page.getByRole("button", { name: "Retry profile save", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toBeVisible();
  expect(ids).toHaveLength(2);
  expect(ids[0]).not.toBe(ids[1]);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Retained local input", exact: true }),
  ).toBeVisible();
});

test("lost profile acknowledgement stays uncertain through admission denial and replays the original receipt", async ({
  page,
}) => {
  await identity(page, `pp-uncertain-admission-${Date.now()}@example.test`);
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Reconciled original save");
  const ids: string[] = [];
  let replayedRevision: number | undefined;
  await page.route("**/us-central1/changeLearnerProfile", async (route) => {
    ids.push(route.request().postDataJSON().data.requestId);
    if (ids.length === 2) {
      await route.fulfill({
        status: 400,
        json: {
          error: {
            status: "FAILED_PRECONDITION",
            message: "Admission closed",
            details: { reason: "LEARNER_NOT_ENABLED" },
          },
        },
      });
      return;
    }
    const response = await route.fetch();
    if (ids.length === 1) await route.abort();
    else {
      replayedRevision = (await response.json()).result.revision;
      await route.fulfill({ response });
    }
  });
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  const retry = page.getByRole("button", {
    name: "Retry profile save",
    exact: true,
  });
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(
    page.getByRole("button", { name: "Close", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Display name", { exact: true })).toHaveValue(
    "Reconciled original save",
  );
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toHaveCount(0);
  await retry.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toBeVisible();
  expect(ids).toHaveLength(3);
  expect(new Set(ids).size).toBe(1);
  expect(replayedRevision).toBe(1);
  await page.goto("/progress");
  const status = page.getByLabel(
    "Self-reported progress · Contains Duplicate",
    { exact: true },
  );
  const control = page
    .locator(".learner-status-control")
    .filter({ has: status });
  const practiceIds: string[] = [];
  let practiceRevision: number | undefined;
  await page.route("**/us-central1/changeLearningProgress", async (route) => {
    practiceIds.push(route.request().postDataJSON().data.requestId);
    if (practiceIds.length === 2) {
      await route.fulfill({
        status: 403,
        json: {
          error: { status: "PERMISSION_DENIED", message: "Admission denied" },
        },
      });
      return;
    }
    const response = await route.fetch();
    if (practiceIds.length === 1) await route.abort();
    else {
      practiceRevision = (await response.json()).result.revision;
      await route.fulfill({ response });
    }
  });
  await status.selectOption("PRACTICED");
  const retryPractice = control.getByRole("button", {
    name: "Retry",
    exact: true,
  });
  await retryPractice.click();
  await expect(control.getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(status).toBeDisabled();
  await expect(retryPractice).toBeVisible();
  await retryPractice.click();
  await expect(status).toBeEnabled();
  await expect(status).toHaveValue("PRACTICED");
  expect(practiceIds).toHaveLength(3);
  expect(new Set(practiceIds).size).toBe(1);
  expect(practiceRevision).toBe(1);
});

test("profile save, validation, cancel, safe text, focus and a second isolated session", async ({
  page,
  browser,
}) => {
  const email = `pp-profile-${Date.now()}@example.test`;
  await identity(page, email);
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Synthetic learner");
  await page
    .getByLabel("About you")
    .fill("<script>alert('safe text')</script>");
  await page.getByLabel("Target role").fill("Software engineer");
  await page.getByLabel("Weekly goal").selectOption("3");
  await page.getByLabel("IANA timezone").fill("Invalid/zone");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("valid IANA timezone");
  await page.getByLabel("IANA timezone").fill("America/Chicago");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Profile saved." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Synthetic learner" }),
  ).toBeVisible();
  await expect(
    page.getByText("<script>alert('safe text')</script>", { exact: true }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Synthetic learner" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill("Discard this");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Synthetic learner" }),
  ).toBeVisible();
  const context = await browser.newContext(),
    other = await context.newPage();
  await other.goto("/account");
  await other.evaluate(
    async ({ repoRoot, argument: email }) => {
      const { auth, authReady } = await import(
        /* @vite-ignore */ String("/src/firebase.ts")
      );
      const { signInWithEmailAndPassword } = await import(
        /* @vite-ignore */ String(
          repoRoot + "/node_modules/firebase/auth/dist/esm/index.esm.js",
        )
      );
      await authReady;
      await signInWithEmailAndPassword(
        auth,
        email,
        "synthetic-emulator-only-123",
      );
    },
    { repoRoot: repoViteRoot, argument: email },
  );
  await expect(
    other.getByRole("heading", { name: "Synthetic learner" }),
  ).toBeVisible();
  await context.close();
  for (const width of [390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: "docs/evidence/profile-progress-v1-app-profile.jpg",
    fullPage: true,
  });
});

test("profile lost acknowledgement retries the original command, preserves edits on conflict", async ({
  page,
}) => {
  await identity(page, `pp-retry-${Date.now()}@example.test`);
  let first = true;
  const ids: string[] = [];
  await page.route("**/us-central1/changeLearnerProfile", async (route) => {
    ids.push(route.request().postDataJSON().data.requestId);
    if (first) {
      first = false;
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Acknowledged once");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Display name", { exact: true })).toHaveValue(
    "Acknowledged once",
  );
  await expect(page.getByLabel("Display name", { exact: true })).toBeDisabled();
  await page
    .getByRole("button", { name: "Retry profile save", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(ids.length).toBe(2);
  expect(ids[0]).toBe(ids[1]);
  await page.unroute("**/us-central1/changeLearnerProfile");
  // Await the acknowledged reload and scheduled native-dialog focus restoration.
  await expect(
    page.getByRole("heading", { name: "Acknowledged once", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page.getByLabel("Target role").fill("Keep this input");
  await page.evaluate(async () => {
    const api = await import(
      /* @vite-ignore */ String("/src/features/learner/api.ts")
    );
    const p = await api.getLearnerProfile();
    await api.saveLearnerProfile(
      {
        displayName: p.displayName,
        bio: "",
        targetRole: "Other session",
        weeklyDayGoal: null,
        timezone: p.timezone,
      },
      p.revision,
    );
  });
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("another session");
  await page.route(
    "**/us-central1/getLearnerProfile",
    (route) =>
      route.fulfill({
        status: 503,
        json: {
          error: {
            status: "UNAVAILABLE",
            message: "Recovery temporarily unavailable",
          },
        },
      }),
    { times: 1 },
  );
  const latest = page.getByRole("button", {
    name: "Load latest, keep my input",
  });
  await latest.click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("service is unavailable");
  await expect(
    page.getByRole("button", { name: "Save profile", exact: true }),
  ).toBeDisabled();
  await expect(latest).toBeEnabled();
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let observed!: () => void;
  const requested = new Promise<void>((resolve) => {
    observed = resolve;
  });
  await page.route("**/us-central1/getLearnerProfile", async (route) => {
    observed();
    await held;
    await route.continue();
  });
  await latest.click();
  await requested;
  await expect(
    page.getByRole("button", { name: "Save profile", exact: true }),
  ).toBeDisabled();
  release();
  await expect(
    page.getByRole("button", { name: "Save profile", exact: true }),
  ).toBeEnabled();
  await page.unroute("**/us-central1/getLearnerProfile");
  await expect(page.getByLabel("Target role")).toHaveValue("Keep this input");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(
    page.getByText("Keep this input", { exact: true }),
  ).toBeVisible();
});

test("account switch discards delayed private data and dirty edits guard navigation", async ({
  page,
}) => {
  await page.goto("/progress");
  await identity(page, `pp-switch-a-${Date.now()}@example.test`);
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill("Only account A");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Only account A" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page.getByLabel("Target role").fill("Unsaved role");
  const discardPrompt = page.waitForEvent("dialog");
  await page.evaluate(() => history.back());
  await (await discardPrompt).dismiss();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByLabel("Target role")).toHaveValue("Unsaved role");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let intercepted!: () => void;
  const started = new Promise<void>((resolve) => {
    intercepted = resolve;
  });
  await page.route(
    "**/us-central1/getLearnerDashboard",
    async (route) => {
      const response = await route.fetch();
      intercepted();
      await hold;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await started;
  await page.evaluate(async (repoRoot) => {
    const { auth } = await import(
      /* @vite-ignore */ String("/src/firebase.ts")
    );
    const { signOut } = await import(
      /* @vite-ignore */ String(
        repoRoot + "/node_modules/firebase/auth/dist/esm/index.esm.js",
      )
    );
    await signOut(auth);
  }, repoViteRoot);
  await expect(
    page.getByRole("heading", { name: "Only account A" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Continue with Google", exact: true }),
  ).toBeVisible();
  await page.evaluate(async (repoRoot) => {
    const fixture = await import(
      /* @vite-ignore */ String(
        repoRoot + "/tests/e2e/fixtures/emulator-identity.ts",
      )
    );
    await fixture.createSyntheticIdentity(
      `pp-switch-b-${Date.now()}@example.test`,
    );
  }, repoViteRoot);
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
  release();
  await expect(
    page.getByRole("heading", { name: "Only account A" }),
  ).toHaveCount(0);
  await expect(page.getByText("Unsaved role", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit profile", exact: true }),
  ).toBeVisible();
});

test("guest card stays centered with official logo across locale, theme, size and 200 percent text", async ({
  page,
}) => {
  for (const locale of ["en", "vi"])
    for (const dark of [false, true]) {
      await page.addInitScript(
        ({ locale, dark }) => {
          localStorage.setItem("satsuniccode.locale", locale);
          localStorage.setItem("satsuniccode.theme", dark ? "dark" : "light");
        },
        { locale, dark },
      );
      await page.goto("/progress");
      const card = page.locator(".learner-signin-card");
      await expect(card).toContainText(
        locale === "vi" ? "Lưu tiến độ của bạn" : "Save your progress",
      );
      const button = card.getByRole("button", {
        name: locale === "vi" ? "Tiếp tục với Google" : "Continue with Google",
        exact: true,
      });
      await expect(button.locator("img")).toHaveAttribute(
        "src",
        "/brand/google-g.png",
      );
      expect(
        await button
          .locator("img")
          .evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0),
      ).toBe(true);
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await button.focus();
      await expect(button).toBeFocused();
      for (const width of [390, 768, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const c = await card.boundingBox(),
          region = await page.locator(".learner-content").boundingBox();
        expect(
          Math.abs(c!.x + c!.width / 2 - region!.x - region!.width / 2),
        ).toBeLessThan(1);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: `docs/evidence/profile-progress-v1-guest-${locale}-${dark ? "dark" : "light"}.png`,
        fullPage: true,
      });
      // Text-only scaling proxy: double current text sizes without scaling icons or viewport.
      await page.locator(".learner-layout").evaluate((root) => {
        const nodes = Array.from(
          root.querySelectorAll<HTMLElement>("h1,h2,p,a,button"),
        );
        const sizes = nodes.map(
          (e) => parseFloat(getComputedStyle(e).fontSize) * 2,
        );
        nodes.forEach((e, i) => {
          e.style.fontSize = sizes[i] + "px";
        });
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await expect(button).toBeVisible();
      const launcher = page.locator('button[title="Ask Feedcode"]');
      const actionBox = (await button.boundingBox())!;
      const launcherBox = (await launcher.boundingBox())!;
      const overlaps =
        actionBox.x < launcherBox.x + launcherBox.width &&
        actionBox.x + actionBox.width > launcherBox.x &&
        actionBox.y < launcherBox.y + launcherBox.height &&
        actionBox.y + actionBox.height > launcherBox.y;
      expect(
        overlaps,
        "Google action must remain clear of the Ask launcher at 200% text",
      ).toBe(false);
      await expect(card.getByRole("heading", { level: 2 })).toBeVisible();
      expect(
        (await new AxeBuilder({ page }).include(".learner-layout").analyze())
          .violations,
      ).toEqual([]);
      await page.screenshot({
        path: `docs/evidence/profile-progress-v1-text200-${locale}-${dark ? "dark" : "light"}.png`,
        fullPage: true,
      });
    }
});

test("closing an unconfirmed save explains uncertainty and reload reconciles durable state", async ({
  page,
}) => {
  await identity(page, `pp-close-${Date.now()}@example.test`);
  await page.route(
    "**/us-central1/changeLearnerProfile",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Unconfirmed but saved");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  const prompt = page.waitForEvent("dialog");
  const cancel = page
    .getByRole("button", { name: "Close", exact: true })
    .click();
  const dialog = await prompt;
  expect(dialog.message()).toBe(
    "The save is unconfirmed. Close this form and check your profile later?",
  );
  await dialog.accept();
  await cancel;
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Profile saved.", { exact: true })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Unconfirmed but saved", exact: true }),
  ).toBeVisible();
});
