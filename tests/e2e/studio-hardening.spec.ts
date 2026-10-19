import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  blankStudioInput,
  publicationKey,
  type StudioPublication,
} from "../../packages/domain/src/studio";
import {
  registerStudioHooks,
  db,
  stamp,
  uid,
  project,
  roadmap,
  navItems,
  studioNavigation,
  navVisible,
  navigateStudio,
  projectWork,
  workId,
  work,
  responseLost,
  assertManagementReceipt,
} from "./studio-hardening-fixture";
registerStudioHooks();

test("mobile deep link, breakpoint, all destinations, keyboard and semantic table", async ({
  page,
  browserName,
}) => {
  const canvasReady = async (name: string) => {
    const canvas = page.locator(".studio-canvas");
    // Require loaded content, not just a heading or an absent loading indicator.
    const readyContent: Record<string, string> = {
      "Tổng quan": ".studio-metrics",
      "Biên tập DSA": 'input[type="file"]',
      "AI Builder": ".studio-curriculum",
      "Trang chủ": ".studio-site-fields",
      "Nhật ký & vận hành": ".studio-data-grid, .studio-table-wrap",
    };
    await expect(
      canvas.locator(readyContent[name] ?? ".studio-table-wrap").first(),
    ).toBeVisible();
    await expect(canvas.locator(".loading-state")).toHaveCount(0);
    await expect(
      canvas.getByRole("status").filter({
        hasText: /Đang tải|Đang mở|Đang cập nhật|Loading|Opening|Updating/,
      }),
    ).toHaveCount(0);
    await expect(canvas.getByRole("alert")).toHaveCount(0);
  };
  await canvasReady("Tổng quan");
  // macOS WebKit uses Option-Tab to include buttons in keyboard navigation.
  const optionTab = browserName === "webkit" && process.platform === "darwin";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio?view=audit");
  await expect(
    page.getByRole("heading", { name: "Nhật ký & vận hành", exact: true }),
  ).toBeVisible();
  await canvasReady("Nhật ký & vận hành");
  await navVisible(page);
  await page.getByRole("dialog").press("Escape");
  await page.setViewportSize({ width: 1280, height: 900 });
  await navVisible(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await navVisible(page);
  for (const name of navItems) {
    await navigateStudio(page, name);
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await canvasReady(name);
    await navVisible(page);
    await expect(
      (await studioNavigation(page)).getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-current", "page");
  }
  // The mobile menu is a modal: Escape restores focus to its trigger.
  await page.getByRole("dialog").press("Escape");
  const menu = page.getByRole("button", {
    name: "Mở menu Studio",
    exact: true,
  });
  await expect(menu).toBeFocused();
  await menu.press("Enter");
  await expect(
    page.getByRole("textbox", { name: "Tìm mục quản lý", exact: true }),
  ).toBeFocused();
  await page.getByRole("dialog").press("Escape");
  await menu.press(optionTab ? "Alt+Tab" : "Tab");
  await expect(
    page.getByRole("button", { name: "Đi đến một mục", exact: true }),
  ).toBeFocused();
  await page.keyboard.press(optionTab ? "Alt+Tab" : "Tab");
  await expect(
    page.getByRole("button", { name: "EN", exact: true }),
  ).toBeFocused();
  await page.keyboard.press(optionTab ? "Alt+Shift+Tab" : "Shift+Tab");
  await expect(
    page.getByRole("button", { name: "Đi đến một mục", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Nhật ký", exact: true }).click();
  await expect(page.getByRole("columnheader").first()).toBeAttached();
  await page.screenshot({
    path: test.info().outputPath(`studio-qa-mobile-playwright.png`),
    fullPage: false,
  });
});
test("axe WCAG AA on Studio modules, VI/EN light/dark", async ({ page }) => {
  const violations: unknown[] = [];
  for (const variant of [
    { width: 1280, lang: "vi", dark: false },
    { width: 390, lang: "vi", dark: false },
    { width: 390, lang: "en", dark: true },
  ]) {
    await page.setViewportSize({ width: variant.width, height: 900 });
    await page.goto("/studio?view=overview");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const language = page
      .locator(".studio-topbar")
      .getByRole("button", { name: /^(EN|VI)$/ });
    if ((await language.innerText()) !== (variant.lang === "vi" ? "EN" : "VI"))
      await language.click();
    const theme = page
      .locator(".studio-topbar")
      .getByRole("button", { name: /^(Tối|Dark|Sáng|Light)$/ });
    if (
      (await theme.innerText()) === (variant.lang === "vi" ? "Tối" : "Dark") &&
      variant.dark
    )
      await theme.click();
    if (
      (await theme.innerText()) ===
        (variant.lang === "vi" ? "Sáng" : "Light") &&
      !variant.dark
    )
      await theme.click();
    for (const [view, vi, en] of [
      ["overview", "Tổng quan", "Overview"],
      ["content", "Nội dung", "Content"],
      ["catalog", "Thư viện nguồn", "Source library"],
      ["review", "Duyệt & xuất bản", "Review & publish"],
      ["projects", "AI Builder", "AI Builder"],
      ["interviews", "Phỏng vấn", "Interviews"],
      ["community", "Công ty & đánh giá", "Companies & reviews"],
      ["salary", "Thu nhập", "Compensation"],
      ["support", "Hỗ trợ học viên", "Learner support"],
      ["site", "Trang chủ", "Homepage"],
      ["assets", "Tệp & nhập dữ liệu", "Files & imports"],
      ["access", "Đội ngũ", "Team"],
      ["audit", "Nhật ký & vận hành", "Activity & operations"],
    ] as const) {
      await navigateStudio(page, variant.lang === "vi" ? vi : en);
      await expect(page).toHaveURL(new RegExp(`[?&]view=${view}(?:&|$)`));
      await expect(
        page.locator(".studio-sidebar nav button[aria-current=page]"),
      ).toHaveText(variant.lang === "vi" ? vi : en);
      await expect(page.locator(".studio-canvas")).toBeVisible();
      await expect(
        page
          .locator(".studio-canvas")
          .getByRole("status")
          .filter({ hasText: /Đang tải|Loading/ }),
      ).toHaveCount(0);
      await expect(
        page.locator(".studio-canvas").getByRole("alert"),
      ).toHaveCount(0);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      if (result.violations.length)
        violations.push({
          variant,
          view,
          violations: result.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.map((n) => ({
              target: n.target,
              summary: n.failureSummary,
            })),
          })),
        });
    }
  }
  await test.info().attach("axe-findings", {
    body: JSON.stringify(violations, null, 2),
    contentType: "application/json",
  });
  expect(violations).toEqual([]);
});
test("axe WCAG AA on published project and roadmap readers, EN dark at390px", async ({
  page,
}) => {
  const violations: unknown[] = [];
  // The original composite test reached readers after the390px/EN/dark variant.
  await page.setViewportSize({ width: 390, height: 900 });
  await page
    .locator(".studio-topbar")
    .getByRole("button", { name: "EN", exact: true })
    .click();
  const theme = page
    .locator(".studio-topbar")
    .getByRole("button", { name: /^(Dark|Light)$/ });
  if ((await theme.innerText()) === "Dark") await theme.click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
  for (const p of [project, roadmap]) {
    await page.goto(`/published/${p.id}--1`);
    await expect(
      page.getByRole("heading", { name: p.input.title, exact: true }),
    ).toBeVisible();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    if (result.violations.length)
      violations.push({ reader: p.input.kind, violations: result.violations });
  }
  await test.info().attach("axe-findings", {
    body: JSON.stringify(violations, null, 2),
    contentType: "application/json",
  });
  expect(violations).toEqual([]);
});
test("project language change protects canceled draft and permits explicit discard", async ({
  page,
}) => {
  await projectWork(page);
  const checkbox = page.getByRole("checkbox", { name: "Mốc QA", exact: true });
  await checkbox.check();
  const dialogs: string[] = [];
  let accept = false;
  page.on("dialog", async (dialog) => {
    dialogs.push(dialog.message());
    if (accept) await dialog.accept();
    else await dialog.dismiss();
  });
  await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
  await expect(checkbox).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  expect(dialogs).toEqual(["Phần đang sửa chưa được lưu. Đổi ngôn ngữ?"]);
  accept = true;
  await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(checkbox).not.toBeChecked();
  expect(dialogs).toEqual([
    "Phần đang sửa chưa được lưu. Đổi ngôn ngữ?",
    "Phần đang sửa chưa được lưu. Đổi ngôn ngữ?",
  ]);
  // The accepted language switch must not authorize a later departure.
  await checkbox.check();
  accept = false;
  const currentUrl = page.url();
  await page
    .getByRole("link", { name: "Roadmaps", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(currentUrl);
  await expect(checkbox).toBeChecked();
  await expect
    .poll(() => dialogs.at(-1))
    .toBe("Your edits have not been saved. Leave this page?");
  expect(dialogs).toHaveLength(3);
  accept = true;
  await page
    .getByRole("link", { name: "Roadmaps", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/roadmaps(?:\?|$)/);
  await expect.poll(() => dialogs.length).toBe(4);
});
test("project offline before write then retry keeps exact intent and one durable revision", async ({
  page,
  context,
}) => {
  await projectWork(page);
  const checkbox = page.getByRole("checkbox", { name: "Mốc QA", exact: true });
  await checkbox.check();
  const before = await work();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Lưu tiến độ", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Đang mất kết nối");
  await expect(checkbox).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại", exact: true }),
  ).toHaveCount(0);
  await expect(checkbox).toBeChecked();
  expect((await work()).revision).toBe(before.revision);
  await context.setOffline(false);
  let submitted: any;
  await page.route("**/changeOwnProjectWork", async (route) => {
    submitted = route.request().postDataJSON().data;
    await route.continue();
  });
  await page.getByRole("button", { name: "Lưu tiến độ", exact: true }).click();
  await expect(page.getByText("Đã lưu.", { exact: true })).toBeVisible();
  await expect
    .poll(async () => (await work()).revision)
    .toBe(before.revision + 1);
  expect((await work()).milestoneIds).toEqual(["m1"]);
  await assertManagementReceipt(submitted.requestId, before.revision + 1);
});
test("project committed write with lost response retries receipt without duplicate revision or input edits", async ({
  page,
}) => {
  await projectWork(page);
  const checkbox = page.getByRole("checkbox", { name: "Mốc QA", exact: true });
  await checkbox.uncheck();
  const before = await work();
  let first: any, second: any;
  await page.route(
    "**/changeOwnProjectWork",
    async (route) => {
      first = route.request().postDataJSON().data;
      await responseLost(route);
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Lưu tiến độ", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại", exact: true }),
  ).toBeVisible();
  await expect(checkbox).toBeDisabled();
  expect((await work()).revision).toBe(before.revision + 1);
  await page.route(
    "**/changeOwnProjectWork",
    async (route) => {
      second = route.request().postDataJSON().data;
      await route.continue();
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Kiểm tra lại", exact: true }).click();
  await expect(page.getByText("Đã lưu.", { exact: true })).toBeVisible();
  expect(second).toEqual(first);
  expect((await work()).revision).toBe(before.revision + 1);
  await assertManagementReceipt(first.requestId, before.revision + 1);
});
test("roadmap pending and uncertain progress cannot be edited; lost response is idempotent", async ({
  page,
}) => {
  await page.goto(`/published/${roadmap.id}--1?lang=vi`);
  const checkbox = page.getByRole("checkbox", { name: "Bước QA", exact: true });
  await expect(checkbox).toBeEnabled();
  await checkbox.check();
  let request: any;
  await page.route(
    "**/changeOwnPublishedProgress",
    async (route) => {
      request = route.request().postDataJSON().data;
      await responseLost(route);
    },
    { times: 1 },
  );
  await page
    .getByRole("button", { name: "Tham gia lộ trình", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại", exact: true }),
  ).toBeVisible();
  await expect(checkbox).toBeDisabled();
  await page.getByRole("button", { name: "Kiểm tra lại", exact: true }).click();
  await expect(page.getByText("Đã lưu.", { exact: true })).toBeVisible();
  await expect(checkbox).toBeEnabled();
  await expect(checkbox).toBeChecked();
  await assertManagementReceipt(request.requestId, 1);
  expect(
    (
      await db.doc(`users/${uid}/studioEnrollments/${roadmap.id}--1`).get()
    ).data(),
  ).toMatchObject({
    revision: 1,
    nodeStatus: [{ id: "n1", status: "completed" }],
  });
});
test("import locks source/file/step during validation and uncertainty", async ({
  page,
}) => {
  await page.goto("/studio?view=assets");
  await page.getByRole("button", { name: "Nhập dữ liệu", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Nguồn & quyền sử dụng", exact: true })
    .fill("Dữ liệu giả tự tạo cho kiểm thử emulator");
  const input = blankStudioInput("lesson");
  Object.assign(input, {
    title: `Nhập ${stamp}`,
    slug: `${stamp}-import`,
    body: "Nội dung tự tạo",
    outcome: "Kiểm thử",
    rights: "Tự tạo cho QA",
  });
  await page
    .getByLabel("Tệp JSON · Tối đa 50 mục / 200 KiB", { exact: true })
    .setInputFiles({
      name: "qa.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify([{ id: `${stamp}-row`, input }])),
    });
  await page.route("**/dryRunStudioImport", responseLost, { times: 1 });
  await page.getByRole("button", { name: "Kiểm tra tệp", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Nguồn & quyền sử dụng", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByLabel("Tệp JSON · Tối đa 50 mục / 200 KiB", { exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "1 Chọn tệp", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Kiểm tra lại", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: input.title, exact: true }),
  ).toBeVisible();
});
test("editor confirmed save with failed detail read offers compare without replaying write", async ({
  page,
}) => {
  await page.goto("/studio?view=content");
  await page.locator(".studio-create-menu > summary").click();
  await page.getByRole("button", { name: "+ Bài học", exact: true }).click();
  await expect(page.locator('input[name="title"]')).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  const id = new URL(page.url()).searchParams.get("id")!;
  const title = `Lưu ${stamp}`;
  await page.locator('input[name="title"]').fill(title);
  let command: any;
  let writes = 0;
  await page.route("**/changeStudioContent", async (route) => {
    writes++;
    command = route.request().postDataJSON().data;
    await route.continue();
  });
  await page.route("**/getStudioContent", (route) => route.abort("failed"), {
    times: 1,
  });
  await page.getByRole("button", { name: "Lưu nháp", exact: true }).click();
  await expect(page.getByText("Đã lưu nháp.", { exact: true })).toBeVisible();
  await expect(
    page.getByText(
      "Thay đổi đã được lưu nhưng chưa tải lại được. Xem bản mới để tiếp tục.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Chưa lưu thay đổi", { exact: true }),
  ).toHaveCount(0);
  await page.screenshot({
    path: test.info().outputPath(`studio-qa-editor-recovery.png`),
    fullPage: true,
  });
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại yêu cầu", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('input[name="title"]')).toHaveValue(title);
  await expect(
    page.getByRole("button", { name: "Lưu nháp", exact: true }),
  ).toBeDisabled();
  expect((await db.doc(`studioContent/${id}`).get()).data()?.revision).toBe(
    command.expectedRevision + 1,
  );
  await page.locator('input[name="title"]').fill(title + " tiếp");
  await expect(
    page.getByText("Chưa lưu thay đổi", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Xem bản mới", exact: true }).click();
  await page
    .getByRole("button", { name: "Dùng bản đã lưu", exact: true })
    .click();
  await expect(page.locator('input[name="title"]')).toHaveValue(title);
  expect(writes).toBe(1);
});

test("slug project cancel protects draft when translated publication is absent", async ({
  page,
}) => {
  await projectWork(page);
  await page.goto(`/projects/${project.input.slug}?lang=vi`);
  const checkbox = page.getByRole("checkbox", { name: "Mốc QA", exact: true });
  await expect(checkbox).toBeVisible();
  await checkbox.setChecked(!(await checkbox.isChecked()));
  const selection = await checkbox.isChecked();
  let dialogs = 0;
  page.on("dialog", async (d) => {
    dialogs++;
    await d.dismiss();
  });
  await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(checkbox).toHaveJSProperty("checked", selection);
  expect(dialogs).toBe(1);
  expect(new URL(page.url()).pathname).toBe(`/projects/${project.input.slug}`);
  await expect(
    page.getByRole("heading", { name: project.input.title, exact: true }),
  ).toBeVisible();
});
test("project upload and submission cannot overlap or lose an artifact", async ({
  page,
}) => {
  await projectWork(page);
  await page.getByText("Nộp bài / nộp lại", { exact: true }).click();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page
    .getByRole("textbox", { name: "Repo bài làm (HTTPS)", exact: true })
    .fill("https://github.com/example/qa");
  await page
    .getByRole("textbox", {
      name: "Mã commit đầy đủ 40 hoặc 64 ký tự hex.",
      exact: true,
    })
    .fill("a".repeat(40));
  await page
    .getByRole("textbox", { name: "Mốc QA", exact: true })
    .fill("Minh chứng kiểm thử tự tạo");
  await page.getByLabel("Tệp · Tối đa 2 MiB", { exact: true }).setInputFiles({
    name: "qa.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Synthetic QA artifact"),
  });
  await page
    .getByRole("textbox", { name: "Nguồn & quyền sử dụng", exact: true })
    .fill("Tệp tự tạo cho QA");
  let releaseUpload!: () => void;
  const uploadGate = new Promise<void>((resolve) => {
    releaseUpload = resolve;
  });
  let assetId = "";
  await page.route("**/uploadStudioAsset", async (route) => {
    assetId = route.request().postDataJSON().data.id;
    const response = await route.fetch();
    await uploadGate;
    await route.fulfill({ response });
  });
  await page
    .getByRole("button", { name: "Tải lên & kiểm tra", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Nộp bài", exact: true }),
  ).toBeDisabled();
  releaseUpload();
  await expect(
    page.getByRole("paragraph").filter({ hasText: /^qa\.txt/ }),
  ).toBeVisible();
  let releaseSubmit!: () => void;
  const submitGate = new Promise<void>((resolve) => {
    releaseSubmit = resolve;
  });
  let submitted: any;
  await page.route("**/changeOwnProjectWork", async (route) => {
    submitted = route.request().postDataJSON().data;
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    await submitGate;
    await route.fulfill({ response });
  });
  await page.getByRole("button", { name: "Nộp bài", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Tải lên & kiểm tra", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByLabel("Tệp · Tối đa 2 MiB", { exact: true }),
  ).toBeDisabled();
  releaseSubmit();
  await expect(
    page.getByRole("paragraph").filter({ hasText: /^qa\.txt/ }),
  ).toHaveCount(0);
  expect(submitted.submission.assetIds).toEqual([assetId]);
  expect((await work()).revision).toBe(submitted.expectedRevision + 1);
  await assertManagementReceipt(
    submitted.requestId,
    submitted.expectedRevision + 1,
  );
});

test("project history pagination retains unsaved milestone selection", async ({
  page,
}) => {
  await projectWork(page);
  const batch = db.batch();
  for (let i = 0; i < 21; i++)
    batch.create(
      db.doc(
        `studioProjectAttempts/${stamp}-history-${String(i).padStart(2, "0")}`,
      ),
      {
        ownerUid: uid,
        workId: workId(),
        atMs: Date.now(),
        status: "submitted",
      },
    );
  await batch.commit();
  await page.reload();
  const checkbox = page.getByRole("checkbox", { name: "Mốc QA", exact: true });
  await expect(checkbox).toBeVisible();
  await checkbox.setChecked(!(await checkbox.isChecked()));
  const selection = await checkbox.isChecked();
  let releaseHistory!: () => void;
  let historyRequested!: () => void;
  const historyGate = new Promise<void>((resolve) => {
    releaseHistory = resolve;
  });
  const historyRequest = new Promise<void>((resolve) => {
    historyRequested = resolve;
  });
  await page.route(
    "**/getOwnProjectWork",
    async (route) => {
      const response = await route.fetch();
      historyRequested();
      await historyGate;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Trang sau", exact: true }).click();
  await historyRequest;
  try {
    await expect(
      page.getByRole("button", { name: "Trang sau", exact: true }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Trang trước", exact: true }),
    ).toBeDisabled();
  } finally {
    releaseHistory();
  }
  await expect(
    page.getByRole("button", { name: "Trang trước", exact: true }),
  ).toBeEnabled();
  await expect(checkbox).toHaveJSProperty("checked", selection);
  await page.getByRole("button", { name: "Trang trước", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Trang sau", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Trang trước", exact: true }),
  ).toBeDisabled();
  await expect(checkbox).toHaveJSProperty("checked", selection);
});

test("file-only project draft survives canceled slug language change", async ({
  page,
}) => {
  await projectWork(page);
  await page.goto(`/projects/${project.input.slug}?lang=vi`);
  await expect(
    page.getByRole("checkbox", { name: "Mốc QA", exact: true }),
  ).toBeVisible();
  await page.getByText("Nộp bài / nộp lại", { exact: true }).click();
  const file = page.getByLabel("Tệp · Tối đa 2 MiB", { exact: true });
  await file.setInputFiles({
    name: "unsaved-qa.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Synthetic local draft"),
  });
  const rights = page.getByRole("textbox", {
    name: "Nguồn & quyền sử dụng",
    exact: true,
  });
  await rights.fill("Tệp tự tạo chưa tải lên");
  let dialogs = 0;
  page.on("dialog", async (d) => {
    dialogs++;
    await d.dismiss();
  });
  await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
  expect(dialogs).toBe(1);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(rights).toHaveValue("Tệp tự tạo chưa tải lên");
  expect(await file.evaluate((e: HTMLInputElement) => e.files?.[0]?.name)).toBe(
    "unsaved-qa.txt",
  );
  await expect(
    page.getByRole("heading", { name: project.input.title, exact: true }),
  ).toBeVisible();
});

test("editor lost save response locks input and retries the original confirmed intent once", async ({
  page,
}) => {
  await page.goto("/studio?view=content");
  await page.locator(".studio-create-menu > summary").click();
  await page.getByRole("button", { name: "+ Bài học", exact: true }).click();
  const field = page.locator('input[name="title"]');
  await expect(field).toBeVisible();
  const id = new URL(page.url()).searchParams.get("id")!;
  const title = `Mất phản hồi ${stamp}`;
  await field.fill(title);
  let first: any, retry: any;
  await page.route(
    "**/changeStudioContent",
    async (route) => {
      first = route.request().postDataJSON().data;
      await responseLost(route);
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Lưu nháp", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại yêu cầu", exact: true }),
  ).toBeVisible();
  await expect(field).toBeDisabled();
  expect((await db.doc(`studioContent/${id}`).get()).data()?.revision).toBe(
    first.expectedRevision + 1,
  );
  await page.route(
    "**/changeStudioContent",
    async (route) => {
      retry = route.request().postDataJSON().data;
      await route.continue();
    },
    { times: 1 },
  );
  await page
    .getByRole("button", { name: "Kiểm tra lại yêu cầu", exact: true })
    .click();
  await expect(field).toBeEnabled();
  await expect(field).toHaveValue(title);
  expect(retry).toEqual(first);
  expect((await db.doc(`studioContent/${id}`).get()).data()?.revision).toBe(
    first.expectedRevision + 1,
  );
  await expect(
    page.getByText("Chưa lưu thay đổi", { exact: true }),
  ).toHaveCount(0);
});

test("community and compensation navigation resets kind, details and paging", async ({
  page,
}) => {
  const companyName = `QA company ${stamp}`;
  const salaryName = `QA salary ${stamp}`;
  const localId = `0000-${stamp}`;
  await db.doc(`companySuggestions/${localId}`).create({
    ownerUid: uid,
    revision: 1,
    status: "PENDING_MODERATION",
    input: { name: companyName, country: "VN", industry: "Software" },
  });
  await db.doc(`salarySubmissions/${localId}`).create({
    ownerUid: uid,
    revision: 1,
    status: "PENDING_MODERATION",
    companyName: salaryName,
    input: {
      companyId: localId,
      country: "VN",
      role: "SOFTWARE_ENGINEER",
      level: "MID",
      experience: "3_5",
      employmentType: "FULL_TIME",
      currency: "VND",
      basis: "GROSS",
      year: 2026,
      base: 30000000,
      period: "MONTH",
      payPeriods: 12,
      bonus: null,
      bonusKind: "ACTUAL",
      equity: null,
      equityKind: "ANNUAL_VESTED",
      signOn: null,
      acknowledged: true,
    },
  });
  const requests: any[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/listStudioCommunity"))
      requests.push(r.postDataJSON().data);
  });
  const nav = page.getByRole("navigation", {
    name: "Quản lý nội dung",
    exact: true,
  });
  await nav
    .getByRole("button", { name: "Công ty & đánh giá", exact: true })
    .click();
  await expect.poll(() => requests.at(-1)?.kind).toBe("company");
  await expect(page.locator(".studio-canvas").getByRole("status")).toHaveCount(
    0,
  );
  await page
    .getByRole("row")
    .filter({ hasText: companyName })
    .getByRole("button", { name: "Xem & quyết định", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Về danh sách", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(companyName, { exact: true })).toBeVisible();
  await nav.getByRole("button", { name: "Thu nhập", exact: true }).click();
  await expect.poll(() => requests.at(-1)?.kind).toBe("salary");
  expect(requests.at(-1).cursor).toBeUndefined();
  await expect(
    page
      .locator(".studio-canvas")
      .getByRole("heading", { name: "Thu nhập", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Về danh sách", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("row")
    .filter({ hasText: salaryName })
    .getByRole("button", { name: "Xem & quyết định", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Về danh sách", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(salaryName, { exact: true })).toBeVisible();
  await nav
    .getByRole("button", { name: "Công ty & đánh giá", exact: true })
    .click();
  await expect.poll(() => requests.at(-1)?.kind).toBe("company");
  expect(requests.at(-1).cursor).toBeUndefined();
  await expect(
    page.getByRole("button", { name: "Về danh sách", exact: true }),
  ).toHaveCount(0);
});
test("project queue tab resets its cursor and assignment selection", async ({
  page,
}) => {
  const requests: any[] = [];
  // Isolate pagination identity from the amount of synthetic data in the shared emulator.
  await page.route("**/listProjectAttempts", async (route) => {
    const data = route.request().postDataJSON().data;
    requests.push(data);
    await route.fulfill({
      json: {
        result: {
          items: [],
          cursor: data.assignedOnly ? null : "qa-dispatch-page2",
        },
      },
    });
  });
  await page.goto("/studio?view=projects");
  await page.getByRole("button", { name: "Phân công", exact: true }).click();
  await page.getByRole("button", { name: "Trang sau", exact: true }).click();
  await expect.poll(() => requests.at(-1)?.cursor).toBe("qa-dispatch-page2");
  await page.getByRole("button", { name: "Bài cần chấm", exact: true }).click();
  await expect.poll(() => requests.at(-1)?.assignedOnly).toBe(true);
  expect(requests.at(-1).cursor).toBeUndefined();
  await expect(
    page.getByRole("button", { name: "Trang trước", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Phân công", exact: true }).click();
  await expect.poll(() => requests.at(-1)?.assignedOnly).toBe(false);
  expect(requests.at(-1).cursor).toBeUndefined();
});
test("reviewer-only activity makes no unauthorized or hidden-tab requests", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route("**/getStudioCapabilities", async (route) => {
    const response = await route.fetch(),
      json = await response.json();
    json.result.editorial = null;
    json.result.management.permissions = ["site-review"];
    await route.fulfill({ response, json });
  });
  page.on("request", (r) => {
    if (r.url().includes(":5001/")) calls.push(r.url().split("/").at(-1)!);
  });
  await page.goto("/studio?view=audit");
  await expect(
    page.getByText("Bạn chưa có quyền xem nhật ký của mục nào.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(calls).not.toContain("listStudioAudit");
  expect(calls).not.toContain("getStudioOperations");
  // Vite development runs the root effect twice under StrictMode; label consumers add no reads.
  expect(calls.filter((x) => x === "getStudioCapabilities")).toHaveLength(2);
});
test("project and lab direct links honor URL language over preference", async ({
  page,
}) => {
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.goto(`/projects/${project.input.slug}?lang=vi`);
  await expect(
    page.getByRole("heading", { name: project.input.title, exact: true }),
  ).toBeVisible();
  await page.goto(`/projects/${project.input.slug}?lang=invalid`);
  await expect(
    page.getByRole("heading", { name: "Project not found", exact: true }),
  ).toBeVisible();
  const lab = {
    ...project,
    id: `${stamp}-lab`,
    input: {
      ...project.input,
      kind: "lab",
      slug: `${stamp}-lab`,
      title: `Lab ${stamp}`,
    },
  };
  await db
    .doc(
      `publicStudioContent/${publicationKey(lab.input as StudioPublication["input"])}`,
    )
    .set(lab);
  await page.goto(`/projects/${lab.input.slug}?lang=vi`);
  await expect(
    page.getByRole("heading", { name: lab.input.title, exact: true }),
  ).toBeVisible();
  await page.goto(`/projects/${lab.input.slug}?lang=en`);
  await expect(
    page.getByRole("heading", { name: "Project not found", exact: true }),
  ).toBeVisible();
});
test("team access uses four steps, validates and preserves canceled navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio?view=access");
  await page
    .getByRole("button", { name: "Đề xuất đổi quyền", exact: true })
    .click();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Chọn tài khoản khác bạn để tiếp tục.",
  );
  await expect(
    page.getByRole("textbox", { name: "Email hoặc mã tài khoản", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Email hoặc mã tài khoản", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("textbox", { name: "Email hoặc mã tài khoản", exact: true })
    .fill("studio-reviewer@example.test");
  await page
    .getByRole("button", { name: "Tìm tài khoản", exact: true })
    .click();
  await expect(
    page.getByText("Studio reviewer", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Đã lưu.", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Việc được làm", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Việc được làm", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Lý do", exact: true })
    .fill("Đề xuất kiểm thử với dữ liệu giả");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Kiểm tra trước khi gửi", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Kiểm tra trước khi gửi", exact: true }),
  ).toBeFocused();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath("studio-opt-team-mobile.png"),
    fullPage: true,
  });
  page.once("dialog", (d) => d.dismiss());
  await navigateStudio(page, "Tổng quan");
  await expect(
    page.getByRole("heading", { name: "Kiểm tra trước khi gửi", exact: true }),
  ).toBeVisible();
  let submitted: any, beforeGrant: any;
  await page.route(
    "**/proposeStudioAccess",
    async (route) => {
      submitted = route.request().postDataJSON().data;
      beforeGrant = (
        await db.doc(`studioManagementAccess/${submitted.targetUid}`).get()
      ).data();
      await responseLost(route);
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Gửi đề xuất", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Kiểm tra lại", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Gửi đề xuất", exact: true }),
  ).toBeDisabled();
  expect(
    (await db.doc(`studioAccessRequests/${submitted.requestId}`).get()).data()
      ?.status,
  ).toBe("pending");
  await page.getByRole("button", { name: "Kiểm tra lại", exact: true }).click();
  await expect(
    page.getByText("Đã gửi đề xuất.", { exact: true }),
  ).toBeVisible();
  const proposal = (
    await db.doc(`studioAccessRequests/${submitted.requestId}`).get()
  ).data()!;
  expect(proposal.revision).toBe(1);
  expect(proposal.grant).toEqual(submitted.grant);
  expect(
    (
      await db.doc(`studioManagementAccess/${submitted.targetUid}`).get()
    ).data(),
  ).toEqual(beforeGrant);
});

test("management tabs load only visible authorized resources and share labels", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes(":5001/")) calls.push(r.url().split("/").at(-1)!);
  });
  await page.goto("/studio?view=access");
  await expect(
    page.getByRole("columnheader", { name: "Tài khoản", exact: true }),
  ).toBeAttached();
  expect(calls).toContain("listStudioStaff");
  expect(calls).not.toContain("listStudioAccessRequests");
  await page
    .getByRole("button", { name: "Yêu cầu duyệt", exact: true })
    .click();
  await expect
    .poll(() => calls.includes("listStudioAccessRequests"))
    .toBe(true);
  const before = calls.filter((x) => x === "getStudioCapabilities").length;
  const nav = page.getByRole("navigation", {
    name: "Quản lý nội dung",
    exact: true,
  });
  await nav
    .getByRole("button", { name: "Nhật ký & vận hành", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Trạng thái môi trường", exact: true }),
  ).toBeVisible();
  expect(calls).not.toContain("listStudioAudit");
  await nav
    .getByRole("button", { name: "Tệp & nhập dữ liệu", exact: true })
    .click();
  await expect.poll(() => calls.includes("listStudioAssets")).toBe(true);
  expect(calls).not.toContain("listStudioImports");
  expect(calls.filter((x) => x === "getStudioCapabilities")).toHaveLength(
    before,
  );
});

test("account change hides previous management scope while capabilities load", async ({
  page,
}) => {
  let switching = false;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/getStudioCapabilities", async (route) => {
    const changed = switching;
    if (changed) await gate;
    const response = await route.fetch();
    const body = await response.json();
    body.result.editorial = null;
    if (changed) body.result.management.permissions = ["site-review"];
    await route.fulfill({ response, json: body });
  });
  await page.goto("/studio?view=access");
  await expect(
    page.getByRole("heading", {
      name: "Đội ngũ & quyền truy cập",
      exact: true,
    }),
  ).toBeVisible();
  switching = true;
  await page.evaluate(async () => {
    const appModule = "/src/firebase.ts";
    const source = await fetch(appModule).then((r) => r.text());
    const sdkModule = source.match(
      /from\s+["']([^"']*firebase_auth[^"']+)["']/,
    )?.[1];
    if (!sdkModule) throw Error("Local Vite Auth module not found");
    const { auth, isEmulator } = await import(appModule);
    if (!isEmulator || auth.app.options.projectId !== "demo-satsuniccode")
      throw Error("Emulator required");
    const { signInWithEmailAndPassword } = await import(sdkModule);
    await signInWithEmailAndPassword(
      auth,
      "studio-reviewer@example.test",
      "local-studio-test-123",
    );
  });
  await expect(page.getByRole("status")).toHaveText("Đang mở Studio…");
  await expect(
    page.getByRole("heading", {
      name: "Đội ngũ & quyền truy cập",
      exact: true,
    }),
  ).toHaveCount(0);
  release();
  await expect(page.getByRole("alert")).toHaveText(
    "Bạn chưa có quyền mở mục này.",
  );
  await expect(
    page
      .getByRole("navigation", { name: "Quản lý nội dung", exact: true })
      .getByRole("button", { name: "Đội ngũ", exact: true }),
  ).toHaveCount(0);
});

test("compact desktop table keeps action labels readable and scrolls with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 880, height: 1000 });
  await page.goto("/studio?view=access");
  const table = page.getByRole("region", { name: "Bảng dữ liệu", exact: true });
  await expect(
    table.getByRole("columnheader", { name: "Tài khoản", exact: true }),
  ).toBeAttached();
  await expect
    .poll(() =>
      table
        .locator("tbody button")
        .evaluateAll(
          (buttons) =>
            buttons.length > 0 &&
            buttons.every(
              (b) =>
                b.getBoundingClientRect().width >= 120 &&
                b.getBoundingClientRect().height < 100,
            ),
        ),
    )
    .toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(await table.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
    true,
  );
  await table.focus();
  await expect(table).toBeFocused();
  await table.press("ArrowRight");
  await expect
    .poll(() => table.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await table.press("ArrowLeft");
  await expect.poll(() => table.evaluate((el) => el.scrollLeft)).toBe(0);
  await navigateStudio(page, "Tổng quan");
  await page.locator(".studio-publication-details > summary").click();
  await page.getByText("Xem số liệu", { exact: true }).click();
  await expect(
    page.getByRole("columnheader", { name: "Ngày · UTC", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
