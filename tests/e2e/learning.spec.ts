import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const stamp = Date.now();
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith("English default")) return;
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "vi");
    localStorage.setItem("satsuniccode.editor", "textarea");
    localStorage.setItem("feedcode.analytics-consent.v2", "denied");
  });
});
async function syntheticIdentity(
  page: import("@playwright/test").Page,
  email: string,
) {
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
}
test("homepage track previews, composer draft/minimize, locale and responsive keyboard", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?lang=vi");
  await expect(page).toHaveTitle(/Feedcode/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Chọn lộ trình",
  );
  await page.getByRole("radio", { name: "Kỹ sư AI", exact: true }).check();
  await expect(page.locator("#selected-roadmap")).toHaveAttribute("data-roadmap", "ai-engineer");
  await page.goto("/roadmaps/ai-engineer?lang=vi");
  await expect(
    page.locator('.track-roadmap[data-roadmap="ai-engineer"] .dsa-canvas'),
  ).toBeVisible();
  await page.goto("/?lang=vi");
  await page.getByRole("textbox", { name: "Hỏi Ask Feedcode", exact: true }).fill("Giải thích sliding window");
  await page.getByRole("button", { name: "Ẩn Ask Feedcode" }).click();
  await page.getByRole("button", { name: "Mở Ask Feedcode", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Hỏi Ask Feedcode", exact: true })).toHaveValue(
    "Giải thích sliding window",
  );
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(
    "chưa có câu trả lời hoặc lịch sử được lưu",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Hỏi Ask Feedcode", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Đổi ngôn ngữ" }).click();
  await expect(page.getByRole("textbox", { name: "Ask Feedcode a question", exact: true })).toBeVisible();
  await page.screenshot({
    path: "docs/evidence/homepage-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Toggle light/dark theme" }).click();
  await page.screenshot({
    path: "docs/evidence/homepage-dark.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: "Send question" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "docs/evidence/homepage-mobile.png",
    fullPage: true,
  });
  const a11y = await new AxeBuilder({ page }).analyze();
  expect(a11y.violations).toEqual([]);
  expect(errors).toEqual([]);
});
test("Synthetic emulator identity (not Google OAuth) → enrollment → next action → save draft → refresh → independent user isolation", async ({
  page,
  browser,
}) => {
  await page.goto("/settings?lang=vi");
  await syntheticIdentity(page, `learner-${stamp}@example.test`);
  await expect(
    page.getByRole("button", { name: "Tài khoản Google", exact: true }),
  ).toBeVisible();
  await page.goto("/roadmaps/dsa?lang=vi");
  await page.getByRole("button", { name: "Bắt đầu lộ trình", exact: true }).click();
  await expect(page.locator(".satsunic-toast-content p")).toContainText(
    "Đã lưu lộ trình DSA",
  );
  await page.getByRole("button", { name: "Bắt đầu lộ trình", exact: true }).click();
  await expect(page.locator(".satsunic-toast-content p")).toContainText(
    "Đã lưu lộ trình DSA",
  );
  await page.goto("/progress?lang=vi");
  // Finish both account reads before leaving this successful learning journey.
  await expect(page.locator(".learner-overview").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mở lại nhanh", exact: true })).toBeVisible();
  await expect(page.locator("main .loading-state")).toHaveCount(0);
  await expect(page.locator('main .learner-notice[role="alert"]')).toHaveCount(0);
  // Practice remains directly addressable, but is intentionally absent from navigation.
  await expect(page.locator('a[href^="/practice"]')).toHaveCount(0);
  await page.goto("/practice/peak-requests?lang=vi");
  await page
    .getByLabel("Mã của bạn", { exact: true })
    .fill("// private draft A\nfunction peakRequests(){ return 123; }");
  await page.getByRole("button", { name: "Đồng bộ bản nháp", exact: true }).click();
  await expect(page.locator(".workspace-cloud-draft").getByRole("status")).toContainText("Đã đồng bộ");
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).toHaveValue(/private draft A/);
  await page
    .getByRole("button", { name: "Kiểm tra khả năng chấm", exact: true })
    .click();
  await expect(page.locator(".satsunic-toast-content p")).toContainText(
    "Mã chưa được chạy hoặc chấm",
  );
  await page.screenshot({
    path: "docs/evidence/practice-draft.png",
    fullPage: true,
  });
  const other = await browser.newContext();
  await other.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "vi");
    localStorage.setItem("satsuniccode.editor", "textarea");
    localStorage.setItem("feedcode.analytics-consent.v2", "denied");
  });
  const b = await other.newPage();
  await b.goto("/settings?lang=vi");
  await syntheticIdentity(b, `other-${stamp}@example.test`);
  await expect(
    b.getByRole("button", { name: "Tài khoản Google", exact: true }),
  ).toBeVisible();
  await b.goto("/practice/peak-requests?lang=vi");
  await expect(b.getByRole("textbox", { name: "Mã của bạn", exact: true })).not.toHaveValue(/private draft A/);
  await other.close();
  await page.goto("/settings?lang=vi");
  await page
    .getByRole("button", { name: "Tài khoản Google", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Đăng xuất", exact: true }).click();
  await page.goto("/practice/peak-requests?lang=vi");
  await expect(page.getByRole("textbox", { name: "Mã của bạn", exact: true })).not.toHaveValue(/private draft A/);
});
test("DSA full reference graph, topic drawer, sets and workspace tabs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/roadmaps/dsa?lang=vi&source=e2e-topic");
  await expect(page.locator(".dsa-topic")).toHaveCount(18);
  await page.getByRole("button", { name: "Hai con trỏ", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL(/topic=Two/);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  expect(new URL(page.url()).searchParams.get("source")).toBe("e2e-topic");
  await expect(
    page.getByRole("dialog").getByRole("heading", { level: 2 }),
  ).toContainText("Hai con trỏ");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  expect(new URL(page.url()).searchParams.get("source")).toBe("e2e-topic");
  expect(new URL(page.url()).searchParams.has("topic")).toBe(false);
  await page.getByRole("button", { name: "Phóng to", exact: true }).click();
  await page.getByRole("button", { name: "Đặt lại sơ đồ" }).click();
  await page.selectOption("#dsa-set", "blind75");
  await expect(page.locator(".dsa-ring")).toContainText("/75");
  await page.selectOption("#dsa-set", "all");
  await expect(page.locator(".dsa-ring")).toContainText("/450");
  await page.selectOption("#dsa-set", "neetcode150");
  await page.screenshot({
    path: "docs/evidence/roadmap-graph.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Mảng & bảng băm", exact: true })
    .click();
  await expect(page.getByRole("dialog").locator("tbody tr")).toHaveCount(9);
  await page.screenshot({
    path: "docs/evidence/roadmap-topic-drawer.png",
    fullPage: true,
  });
  const topicDialog = page.getByRole("dialog");
  await expect(topicDialog.getByRole("cell", { name: "Contains Duplicate", exact: true })).toBeVisible();
  // Practice remains directly addressable; NavigationLink renders its titles as text.
  await expect(topicDialog.locator('a[href^="/practice/"]')).toHaveCount(0);
  await page.goto("/practice/contains-duplicate?lang=vi");
  await expect(page).toHaveURL(/practice\/contains-duplicate/);
  await expect(
    page.getByRole("tab", { name: "Đề bài", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Bài nộp", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText(
    "Đăng nhập để xem bài nộp",
  );
  await expect(page.getByRole("button", { name: "Chạy", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Nộp bài", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Chạy", exact: true }))
    .toHaveAccessibleDescription("Bài này chưa hỗ trợ chạy hoặc nộp mã.");
  await page.getByRole("tab", { name: "Đề bài", exact: true }).click();
  await page.screenshot({
    path: "docs/evidence/reference-workspace.png",
    fullPage: true,
  });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto("/practice?lang=vi");
  await page.getByLabel("Tìm bài tập").fill("không có bài này");
  await expect(page.getByRole("status").first()).toContainText(
    "Không có bài tập khớp",
  );
  await page.getByLabel("Tìm bài tập").fill("");
  await expect(
    page.getByText("Đỉnh lưu lượng yêu cầu", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Kỹ sư AI", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sắp ra mắt...", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "DSA & Phỏng vấn lập trình" }).click();
  await page.screenshot({
    path: "docs/evidence/practice-catalog.png",
    fullPage: true,
  });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test("all target viewports and bundled Monaco editor fallback", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?lang=vi");
  for (const width of [1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(page.getByRole("textbox", { name: "Hỏi Ask Feedcode", exact: true })).toBeVisible();
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/practice/peak-requests?lang=vi");
  await page.getByRole("button", { name: "Mở Monaco Editor" }).click();
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 30000,
  });
  await page.screenshot({
    path: "docs/evidence/practice-monaco.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Dùng ô nhập mã" }).click();
  await expect(page.getByLabel("Mã của bạn", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("clean navigation, footer credit and Google-only availability", async ({
  page,
}) => {
  await page.goto("/?lang=vi");
  await expect(page.locator(".footer-brand")).toContainText("HunpeoLabs");
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    "href",
    "/brand/feedcode/favicon.svg",
  );
  for (const icon of await page.locator(".feedcode-logo:visible").all()) {
    await expect(icon).toHaveJSProperty("complete", true);
    expect(
      await icon.evaluate((el) => (el as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
  }
  const iconResponse = await page.request.get("/brand/feedcode/favicon.svg");
  expect(iconResponse.ok()).toBeTruthy();
  expect(iconResponse.headers()["content-type"]).toContain("image/svg+xml");
  const header = page.locator(".clean-header");
  await expect(header).toHaveCSS("position", "fixed");
  await page.evaluate(() => window.scrollTo(0, 180));
  await expect(header).toHaveClass(/is-compact/);
  await expect(header).toHaveCSS("min-height", "50px");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).not.toHaveClass(/is-compact/);
  await expect(header).toHaveCSS("min-height", "58px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(header).toHaveCSS("transition-duration", "0s");

  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.locator(".menu-toggle");
  await expect(menu).toHaveAccessibleName("Menu — mở điều hướng");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  const mobileNavigation = page.getByRole("navigation", { name: "Điều hướng di động" });
  await mobileNavigation.locator(".roadmap-nav > summary").click();
  await mobileNavigation.getByRole("link", { name: "DSA", exact: true }).click();
  await expect(page).toHaveURL(/roadmaps\/dsa\?lang=vi$/);
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await page.goto("/settings?lang=vi");
  await expect(
    page.getByRole("heading", { name: "Cài đặt", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("input[type=email],input[type=password]"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: "docs/evidence/google-one-tap-availability.png",
    fullPage: true,
  });
});

test("track switcher: four matching graphs with explore links and native keyboard", async ({
  page,
}) => {
  await page.goto("/?lang=vi");
  const choices = page.getByRole("radio");
  await expect(choices).toHaveCount(4);
  await expect(choices.nth(0)).toBeChecked();
  await choices.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(choices.nth(1)).toBeChecked();
  const slugs = [
    "dsa",
    "ai-engineer",
    "cybersecurity",
    "system-design",
  ];
  for (let i = 0; i < slugs.length; i++) {
    await choices.nth(i).check();
    await expect(page.locator("#selected-roadmap")).toHaveAttribute("data-roadmap", slugs[i]!);
    await expect(page.locator(".home-dsa-node")).toHaveCount(i === 0 ? 18 : 20);
  }
  await expect(page.locator(".track-explore")).toHaveCount(4);
  for (const slug of slugs) {
    await expect(page.locator(`.track-explore[href^="/roadmaps/${slug}"]`)).toHaveAttribute("aria-label", /Khám phá lộ trình/);
  }
  await expect(page.getByText("Choose your direction", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Chọn hướng đi của bạn", { exact: true })).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await choices.nth(0).check();
  await page.screenshot({
    path: "docs/evidence/track-switcher-mobile.png",
    fullPage: true,
  });
});

test("English default and persistent language without mixed route labels", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.removeItem("satsuniccode.locale"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Choose your path",
  );
  await expect(
    page.getByRole("radio", { name: "AI Engineer", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(
    page.getByRole("radio", { name: "Kỹ sư AI", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("radio", { name: "An ninh mạng", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Company Reviews", exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.getByRole("button", { name: "Đổi ngôn ngữ" }).click();
  await page.goto("/practice");
  await expect(page.getByLabel("Search challenges")).toBeVisible();
  await expect(page.getByText("Dễ", { exact: true })).toHaveCount(0);
});

test("owner bookmark persists after Firebase ack and stays isolated across users", async ({
  page,
  browser,
}) => {
  await page.goto("/settings?lang=vi");
  await syntheticIdentity(page, `bookmark-${stamp}@example.test`);
  await page.goto("/practice/contains-duplicate?lang=vi");
  const star = page.getByRole("button", {
    name: "Đánh dấu bài tập",
    exact: true,
  });
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  const ctx = await browser.newContext();
  await ctx.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "vi"),
  );
  const other = await ctx.newPage();
  await other.goto("/settings?lang=vi");
  await syntheticIdentity(other, `bookmark-other-${stamp}@example.test`);
  await other.goto("/practice/contains-duplicate?lang=vi");
  await expect(
    other.getByRole("button", { name: "Đánh dấu bài tập", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await ctx.close();
});
