import { test, expect, type Page, type Route } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { localizedPath } from "../../packages/domain/src/discovery/policy";
import { builderVersion } from "../../packages/domain/src/ai-builder-catalog";
import { mkdirSync, readFileSync } from "node:fs";
const out =
  process.env.AI_BUILDER_SCREENSHOTS ??
  "docs/evidence/ai-builder/content-v2/screenshots";
mkdirSync(out, { recursive: true });
const externalAttempts = new WeakMap<
  Page,
  { origin: string; path: string; blocked: Promise<void> }[]
>();
test.beforeEach(async ({ page }) => {
  externalAttempts.set(page, []);
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !["127.0.0.1", "localhost"].includes(url.hostname)
    ) {
      const attempt = {
        origin: url.origin,
        path: url.pathname,
        blocked: route.abort("blockedbyclient"),
      };
      externalAttempts.get(page)!.push(attempt);
      await attempt.blocked;
    } else await route.continue();
  });
});
test.afterEach(async ({ page, browserName }, info) => {
  const attempts = externalAttempts.get(page)!;
  await Promise.all(attempts.map((attempt) => attempt.blocked));
  const isKnownHelper = (attempt: { origin: string; path: string }) =>
    (browserName === "webkit" &&
      attempt.origin === "https://apis.google.com" &&
      attempt.path === "/js/api.js") ||
    (["http://www.google.com", "https://www.google.com"].includes(
      attempt.origin,
    ) &&
      attempt.path === "/images/cleardot.gif");
  expect(
    attempts.filter((attempt) => !isKnownHelper(attempt)),
    "Unexpected external network attempts",
  ).toEqual([]);
  if (attempts.length)
    info.annotations.push({
      type: "blocked-sdk-network",
      description: `${attempts.length} Firebase SDK helper/probe requests blocked before external I/O (exact api.js/cleardot.gif paths); no query or payload recorded.`,
    });
});

test("bundled curriculum stays quiet and update failures retain recovery", async ({ page }) => {
  const failCurriculum = async (route: Route) => {
    if ((route.request().postData() || "").includes("/publicCurricula/ai-builder"))
      await route.abort();
    else await route.fallback();
  };
  await page.route("**/*", failCurriculum);
  await page.goto("/projects");
  const note = page.locator(".ab-note");
  await expect(note).toContainText("Updates could not load. You can keep learning.");
  await expect(note).not.toHaveText(/^\s*0/);
  await expect(page.getByText("Using the curriculum bundled with this app.", { exact: true })).toHaveCount(0);
  await expect(page.locator(".ab-map")).toBeVisible();
  await page.unroute("**/*", failCurriculum);
  await page.getByRole("button", { name: "Retry update", exact: true }).click();
  await expect(note).toHaveCount(0);
  await expect(page.locator(".ab-map")).toBeVisible();
});

for (const locale of ["vi", "en"] as const)
  for (const width of [1280, 320])
    test(`${locale} ${width}: roadmap load failure keeps recovery visible and can reload`, async ({
      page,
    }) => {
      await page.addInitScript((locale) => {
        localStorage.setItem("satsuniccode.locale", locale);
      }, locale);
      await page.setViewportSize({ width, height: 900 });
      const moduleUrl =
        /\/(?:src\/features\/AiBuilderRoadmap\.tsx|assets\/AiBuilderRoadmap-[^/]+\.js)(?:\?.*)?$/;
      await page.route(moduleUrl, (route) => route.abort("failed"));
      await page.goto(`/projects?keep=1&lang=${locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(
        page.getByRole("heading", {
          name:
            locale === "vi"
              ? "Chưa tải được AI Builder"
              : "Could not load AI Builder",
          exact: true,
        }),
      ).toBeVisible();
      await expect(page.locator("#existing-projects")).toHaveCount(0);
      await expect(page.locator(".site-footer")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      await page.screenshot({
        path: `${out}/recovery-${locale}-${width}.png`,
        fullPage: true,
      });
      await page.unroute(moduleUrl);
      await page
        .getByRole("button", {
          name: locale === "vi" ? "Thử tải lại AI Builder" : "Retry AI Builder",
          exact: true,
        })
        .click();
      await expect(page.locator(".ab-map")).toBeVisible();
      await expect(page.locator("#existing-projects")).toHaveCount(0);
      await expect(page).toHaveURL(/keep=1/);
      const home = localizedPath("/", locale);
      await page.getByRole("banner").locator(`a[href="${home}"]`).click();
      await expect(page).toHaveURL((url) => url.pathname + url.search === home);
      await expect(page.locator(".ai-builder")).toHaveCount(0);
      await page.goBack();
      await expect(page.locator(".ab-map")).toBeVisible();
      await expect(page.locator(".ab-map")).toHaveCSS("position", "relative");
      await expect(page.locator("#existing-projects")).toHaveCount(0);
      await expect(page).toHaveURL(/keep=1/);
    });
test("failed retries stay bounded without the removed projects library", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  const moduleUrl =
    /\/(?:src\/features\/AiBuilderRoadmap\.tsx|assets\/AiBuilderRoadmap-[^/]+\.js)(?:\?.*)?$/;
  const manualRequests: string[] = [];
  page.on("request", (request) => {
    if (!moduleUrl.test(request.url())) return;
    const nonce = new URL(request.url()).searchParams.get("ab-retry");
    if (nonce) manualRequests.push(nonce);
  });
  const fail = (route: import("@playwright/test").Route) =>
    route.abort("failed");
  await page.route(moduleUrl, fail);
  await page.goto("/projects?keep=bounded");
  await expect(
    page.getByRole("heading", {
      name: "Could not load AI Builder",
      exact: true,
    }),
  ).toBeVisible();
  expect(manualRequests).toHaveLength(0);
  for (let attempt = 1; attempt <= 3; attempt++) {
    await page
      .getByRole("button", { name: "Retry AI Builder", exact: true })
      .click();
    // Firefox can request the original preload and import separately.
    // Count actual manual retries, one fresh nonce and request per click.
    await expect.poll(() => manualRequests.length).toBe(attempt);
    expect(new Set(manualRequests).size).toBe(attempt);
    await expect(page.locator("#existing-projects")).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: attempt < 3 ? "Retry AI Builder" : "Reload page",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page).toHaveURL(/keep=bounded/);
  }
  expect(manualRequests).toHaveLength(3);
  await page.unroute(moduleUrl, fail);
  await page.getByRole("button", { name: "Reload page", exact: true }).click();
  const map = page.locator(".ab-map");
  const retry = page.getByRole("button", {
    name: "Retry AI Builder",
    exact: true,
  });
  await expect(map.or(retry)).toBeVisible();
  // Older WebKit retains the original poisoned preload even across a document reload.
  if (await retry.isVisible()) await retry.click();
  await expect(map).toBeVisible();
  await expect(page.locator("#existing-projects")).toHaveCount(0);
  await expect(page).toHaveURL(/keep=bounded/);
});
test("stylesheet failure reloads before rendering the roadmap", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  const stylesheet =
    /\/(?:src\/features\/AiBuilderRoadmap\.css|assets\/AiBuilderRoadmap-[^/]+\.css)(?:\?.*)?$/;
  const fail = (route: import("@playwright/test").Route) =>
    route.abort("failed");
  await page.route(stylesheet, fail);
  await page.goto("/projects?keep=styles");
  await expect(
    page.getByRole("heading", {
      name: "Could not load AI Builder",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("#existing-projects")).toHaveCount(0);
  await page.unroute(stylesheet, fail);
  const map = page.locator(".ab-map");
  const recovery = page.getByRole("button", {
    name: /^(Retry AI Builder|Reload page)$/,
  });
  for (let action = 0; action < 4 && !(await map.isVisible()); action++) {
    await recovery.click();
    await expect(map.or(recovery)).toBeVisible();
  }
  await expect(map).toBeVisible();
  await expect(map).toHaveCSS("position", "relative");
  await expect(page.locator("#existing-projects")).toHaveCount(0);
  await expect(page).toHaveURL(/keep=styles/);
  expect(
    await page
      .locator('link[rel="stylesheet"]')
      .evaluateAll((links) =>
        links
          .filter((link) =>
            /\/AiBuilderRoadmap-[\w-]+\.css$/.test(
              new URL((link as HTMLLinkElement).href).pathname,
            ),
          )
          .every((link) => !!(link as HTMLLinkElement).sheet),
      ),
  ).toBe(true);
});
// Journey: projects → roadmap → lesson/practice/prompt/check/references → close → legacy catalog.
for (const locale of ["vi", "en"] as const)
  for (const width of [1440, 390])
    for (const theme of ["light", "dark"]) {
      test(`${locale} ${width} ${theme}: fourteen stages and responsive states`, async ({
        page,
        browserName,
      }, info) => {
        const errors: string[] = [];
        let abortedEmulatorStreams = 0;
        page.on("pageerror", (e) => {
          // Keep local Firestore stream access-control errors visible as environment evidence.
          // Their cause and legacy live-data behavior are outside this roadmap check.
          if (
            browserName === "webkit" &&
            /^\/127\.0\.0\.1:8080\/google\.firestore\.v1\.Firestore\/Listen\/channel\?.+ due to access control checks\.$/.test(
              e.message,
            )
          )
            abortedEmulatorStreams += 1;
          else errors.push(e.message);
        });
        await page.addInitScript(
          ({ locale, theme }) => {
            localStorage.setItem("satsuniccode.locale", locale);
            localStorage.setItem("satsuniccode.theme", theme);
          },
          { locale, theme },
        );
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/projects?lang=${locale}`);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(
          page.getByRole("heading", {
            level: 1,
            name:
              locale === "vi" ? "Lộ trình AI Builder" : "AI Builder Roadmap",
          }),
        ).toBeVisible();
        await expect(
          page.locator(`.site-footer a[href="${localizedPath("/projects", locale)}"]`),
        ).toHaveAccessibleName("AI Builder");
        if (width === 390) {
          await page.locator(".menu-toggle").click();
          await expect(
            page.locator(`#mobile-nav a[href="${localizedPath("/projects", locale)}"]`),
          ).toHaveAccessibleName("AI Builder");
          await page.locator(`#mobile-nav a[href="${localizedPath("/projects", locale)}"]`).click();
        } else
          await expect(
            page.locator(`.primary-nav a[href="${localizedPath("/projects", locale)}"]`),
          ).toHaveAccessibleName("AI Builder");
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        ).toBe(true);
        await expect(page.locator("#existing-projects")).toHaveCount(0);
        await expect(page.locator(".page-transition")).toHaveCSS(
          "opacity",
          "1",
        );
        expect(
          (await new AxeBuilder({ page }).include(".ai-builder").analyze())
            .violations,
        ).toEqual([]);
        await page.screenshot({
          path: `${out}/${info.project.name}-${locale}-${width}-${theme}-roadmap.png`,
          fullPage: true,
        });
        await expect(page.locator(".ab-map .ab-node")).toHaveCount(14);
        await expect(
          page.locator(
            ".ab-view, .ab-list, .ab-capstone, #ab-client, #ab-experience",
          ),
        ).toHaveCount(0);
        const tools = page.getByRole("group", {
          name: locale === "vi" ? "Công cụ" : "Tool",
          exact: true,
        });
        await expect(tools.getByRole("button")).toHaveCount(2);
        await expect(
          tools.getByRole("button", { name: "Claude Code", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        for (const button of await tools.getByRole("button").all()) {
          const bounds = (await button.boundingBox())!;
          expect(bounds.height).toBeGreaterThanOrEqual(44);
          expect(bounds.width).toBeGreaterThan(80);
        }
        await page.locator("#ab-search").fill("ĐẦU");
        await expect(
          page
            .locator(".ab-map .ab-node")
            .filter({ has: page.locator(".ab-number", { hasText: "07" }) }),
        ).toHaveCount(1);
        await page.locator("#ab-search").fill("zzzzzz");
        await expect(page.locator(".ab-empty")).toBeVisible();
        await page
          .getByRole("button", {
            name: locale === "vi" ? "Xóa bộ lọc" : "Clear filters",
          })
          .click();
        await page.locator("#ab-phase").selectOption("6");
        await expect(page.locator(".ab-map .ab-node")).toHaveCount(2);
        await page.locator("#ab-phase").selectOption("all");
        for (let n = 1; n <= 14; n++) {
          const stage = String(n).padStart(2, "0");
          const node = page
            .locator(".ab-map .ab-node")
            .filter({ has: page.locator(".ab-number", { hasText: stage }) });
          await node.focus();
          await page.keyboard.press("Enter");
          await expect(page.locator(".ab-dialog")).toBeVisible();
          await expect(page.locator("#ab-stage-title")).toBeFocused();
          await expect(page.locator(".ab-lesson")).toHaveCount(3);
          if (n === 3)
            expect(
              (await new AxeBuilder({ page }).include(".ab-dialog").analyze())
                .violations,
            ).toEqual([]);
          await page
            .getByRole("tab", {
              name: locale === "vi" ? "Thực hành" : "Practice",
              exact: true,
            })
            .click();
          await expect(page.locator(".ab-lab-download")).toBeVisible();
          await expect(page.locator(".ab-lab-download")).toHaveAttribute(
            "href",
            `/downloads/ai-builder-lab.zip?v=${builderVersion}`,
          );
          expect(
            await page.locator(".ab-steps li").count(),
          ).toBeGreaterThanOrEqual(3);
          await expect(page.locator(".ab-panel > details")).toHaveCount(2);
          await page.locator(".ab-panel summary").first().click();
          await expect(
            page.locator(".ab-panel details").first(),
          ).toHaveAttribute("open", "");
          if (n === 7)
            expect(
              (await new AxeBuilder({ page }).include(".ab-dialog").analyze())
                .violations,
            ).toEqual([]);
          if ([3, 7, 8, 9, 10, 11, 12, 13, 14].includes(n))
            await expect(page.getByTestId("ab-lab-command")).toContainText(
              "node --test",
            );
          await page.getByRole("tab", { name: "Prompt", exact: true }).click();
          await expect(page.getByTestId("ab-prompt")).toContainText(
            "CLAUDE.md",
          );
          await expect(page.getByTestId("ab-prompt")).toContainText(
            n <= 4
              ? locale === "vi"
                ? "Không sửa tệp."
                : "Do not edit files."
              : locale === "vi"
                ? "Chỉ sửa trong bản lab riêng:"
                : "Edit only in the separate lab copy:",
          );
          await page
            .getByRole("tab", {
              name: locale === "vi" ? "Tự kiểm tra" : "Self-check",
              exact: true,
            })
            .click();
          await page.locator(".ab-checks input").first().check();
          await expect(page.locator(".ab-checks input").first()).toBeChecked();
          await page
            .getByRole("tab", {
              name: locale === "vi" ? "Nguồn" : "Sources",
              exact: true,
            })
            .click();
          await expect(page.locator(".ab-sources a").first()).toHaveAttribute(
            "rel",
            "noopener noreferrer",
          );
          if (n === 3) {
            await page
              .getByRole("tab", {
                name: locale === "vi" ? "Thực hành" : "Practice",
                exact: true,
              })
              .click();
            await page.screenshot({
              path: `${out}/${info.project.name}-${locale}-${width}-${theme}-setup.png`,
              fullPage: false,
            });
          }
          expect(
            await page
              .locator(".ab-dialog")
              .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          ).toBe(true);
          await page
            .getByRole("button", {
              name: locale === "vi" ? "Đóng chặng" : "Close stage",
            })
            .click();
          await expect(page.locator(".ab-dialog")).not.toBeVisible();
          await expect(node).toBeFocused();
        }
        await tools.getByRole("button", { name: "Codex", exact: true }).click();
        await expect(
          tools.getByRole("button", { name: "Codex", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(
          tools.getByRole("button", { name: "Claude Code", exact: true }),
        ).toHaveAttribute("aria-pressed", "false");
        await page.locator(".ab-map .ab-node").first().focus();
        await page.keyboard.press("Enter");
        await page.getByRole("tab", { name: "Prompt", exact: true }).click();
        await expect(page.getByTestId("ab-prompt")).toContainText("AGENTS.md");
        await page
          .getByRole("tab", {
            name: locale === "vi" ? "Tự kiểm tra" : "Self-check",
            exact: true,
          })
          .click();
        await expect(page.locator(".ab-checks input").first()).toBeChecked();
        await page.reload();
        await expect(page.locator(".ab-dialog")).toBeVisible();
        await page
          .getByRole("tab", {
            name: locale === "vi" ? "Tự kiểm tra" : "Self-check",
            exact: true,
          })
          .click();
        await expect(
          page.locator(".ab-checks input").first(),
        ).not.toBeChecked();
        await page.keyboard.press("Escape");
        if (abortedEmulatorStreams)
          info.annotations.push({
            type: "local-emulator-transport",
            description: `${abortedEmulatorStreams} WebKit Firestore Listen stream access-control errors; roadmap behavior passed. Legacy live-data transport is not verified by this test.`,
          });
        expect(errors).toEqual([]);
      });
    }
test("deep links, history, tab keyboard, clipboard failure, offline and text expansion", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "light");
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("denied")) },
    });
  });
  await page.goto("/projects?stage=setup&keep=1");
  await expect(page.locator(".ab-dialog")).toBeVisible();
  await page.getByRole("tab", { name: "Learn", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Practice", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("End");
  await expect(
    page.getByRole("tab", { name: "Sources", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Home");
  await page.getByRole("tab", { name: "Prompt", exact: true }).click();
  await page.getByRole("button", { name: "Copy prompt", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Could not copy." }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/keep=1/);
  expect(new URL(page.url()).searchParams.has("stage")).toBe(false);
  await page.goto("/projects?stage=missing");
  await expect(
    page.getByText("This link does not match a stage. Choose a stage below."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear invalid link" }).click();
  await page
    .getByRole("button", { name: "Start stage 01", exact: false })
    .click();
  await page.goBack();
  await expect(page.locator(".ab-dialog")).not.toBeVisible();
  await page.goForward();
  await expect(page.locator(".ab-dialog")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".ab-dialog")).toBeVisible();
  expect(
    await page.evaluate(() => !!document.activeElement?.closest(".ab-dialog")),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await page.context().setOffline(true);
  await page
    .getByRole("button", { name: "Start stage 01", exact: false })
    .click();
  await expect(page.locator(".ab-lesson")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await page.context().setOffline(false);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Start stage 01", exact: false })
    .click();
  await expect(page.locator(".ab-dialog")).toBeVisible();
  expect(
    await page
      .locator(".ab-dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  // Enlarge actual rendered fonts, including fixed-pixel labels, rather than only the root font.
  await page.evaluate(() => {
    const sizes = [
      ...document.querySelectorAll<HTMLElement>(".ai-builder, .ai-builder *"),
    ].map((el) => [el, parseFloat(getComputedStyle(el).fontSize)] as const);
    for (const [el, size] of sizes) el.style.fontSize = `${size * 2}px`;
  });
  await expect(page.locator(".ab-panel")).toHaveCSS("font-size", "28px");
  expect(
    await page
      .locator(".ab-dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  const geometry = await page.locator(".ab-dialog").evaluate((dialog) => {
    const header = dialog.querySelector<HTMLElement>(".ab-dialog-head")!;
    const title = dialog.querySelector<HTMLElement>("#ab-stage-title")!;
    const close = dialog.querySelector<HTMLElement>(".ab-close")!;
    const panel = dialog.getBoundingClientRect();
    const button = close.getBoundingClientRect();
    return {
      headerFits: header.scrollWidth <= header.clientWidth + 1,
      titleFits: title.scrollWidth <= title.clientWidth + 1,
      closeInside: button.left >= panel.left && button.right <= panel.right + 1,
      closeWidth: button.width,
      closeHeight: button.height,
    };
  });
  expect(geometry.headerFits).toBe(true);
  expect(geometry.titleFits).toBe(true);
  expect(geometry.closeInside).toBe(true);
  expect(geometry.closeWidth).toBeGreaterThanOrEqual(44);
  expect(geometry.closeHeight).toBeGreaterThanOrEqual(44);
  await page.screenshot({
    path: `${out}/text-expansion-320.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Close stage", exact: true }).click();
  await expect(page.locator(".ab-dialog")).not.toBeVisible();
  expect(new URL(page.url()).searchParams.has("stage")).toBe(false);
});
test("map zoom, pan, keyboard and filter preserve the return context", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "light");
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/projects");
  const map = page.getByRole("region", { name: "AI Builder map" });
  await expect(map).toBeVisible();
  const before = await page.locator(".ab-map-controls output").textContent();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect(page.locator(".ab-map-controls output")).not.toHaveText(before!);
  await map.focus();
  const scaleBeforeKey = await page
    .locator(".ab-map-controls output")
    .textContent();
  await page.keyboard.press("+");
  await expect(page.locator(".ab-map-controls output")).not.toHaveText(
    scaleBeforeKey!,
  );
  // Zooming around the canvas center can move stage 01 offscreen. Pan back before opening it.
  await page.keyboard.press("0");
  await expect(page.locator(".ab-map-controls output")).toHaveText("60%");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  const zoom = await page.locator(".ab-map-controls output").textContent();
  await page.locator("#ab-search").fill("01");
  await expect(page.locator(".ab-map .ab-node")).toHaveCount(1);
  await expect(page.locator('.ab-main > p[role="status"]').first()).toHaveText(
    "1 stage",
  );
  await page.locator(".ab-map .ab-node").click();
  await expect(page.locator(".ab-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".ab-dialog")).not.toBeVisible();
  await expect(page.locator("#ab-search")).toHaveValue("01");
  await expect(page.locator(".ab-map-controls output")).toHaveText(zoom!);
  await page.locator("#ab-search").fill("");
  for (let i = 0; i < 5; i++)
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  const world = page.locator(".ab-map-world");
  const position = await world.getAttribute("style");
  await map.scrollIntoViewIfNeeded();
  // Locate an exposed canvas point: zoom controls can scroll the old fixed point offscreen.
  const point = await map.evaluate((el) => {
    const r = el.getBoundingClientRect();
    for (let y = Math.max(r.top + 80, 80); y < Math.min(r.bottom - 80, innerHeight - 80); y += 40)
      for (let x = r.left + 20; x < Math.min(r.right - 20, innerWidth - 20); x += 40) {
        const hit = document.elementFromPoint(x, y);
        if (hit && el.contains(hit) && !hit.closest(".canvas-controls")) return { x, y };
      }
    throw Error("No exposed map surface for native drag");
  });
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x, point.y - 60, { steps: 8 });
  await page.mouse.up();
  await expect(world).not.toHaveAttribute("style", position!);
  await map.focus();
  const preKey = await world.getAttribute("style");
  await page.keyboard.press("ArrowRight");
  await expect(world).not.toHaveAttribute("style", preKey!);
  const panned = await world.getAttribute("style");
  await page.keyboard.press("ArrowDown");
  await expect(world).not.toHaveAttribute("style", panned!);
  await page.keyboard.press("0");
  await expect(page.locator(".ab-map-controls output")).toHaveText("60%");
  const resetPosition = await world.evaluate((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { x: m.e, y: m.f };
  });
  expect(resetPosition).toEqual({ x: 0, y: 0 });
});
test("download contains the generated starter, not an HTML fallback", async ({
  page,
}) => {
  await page.goto("/projects?stage=build");
  await page
    .getByRole("tab", { name: /Thực hành|Practice/, exact: true })
    .click();
  const event = page.waitForEvent("download");
  await page.locator(".ab-lab-download").click();
  const download = await event;
  expect(download.suggestedFilename()).toBe("mini-helpdesk-starter.zip");
  expect(await download.failure()).toBeNull();
  const path = await download.path();
  expect(path).not.toBeNull();
  const data = readFileSync(path!);
  expect(data.readUInt32LE(0)).toBe(0x04034b50);
  expect(
    data.equals(readFileSync("apps/web/public/downloads/ai-builder-lab.zip")),
  ).toBe(true);
  await expect(page.locator(".ab-dialog")).toBeVisible();
});

test("clipboard success in Chromium", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Clipboard permissions differ by browser",
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/projects?stage=prompt");
  await page.getByRole("tab", { name: "Prompt", exact: true }).click();
  await page
    .getByRole("button", { name: /Copy prompt|Sao chép prompt/, exact: true })
    .click();
  const value = await page.evaluate(() => navigator.clipboard.readText());
  expect(value).toContain("CLAUDE.md");
});
test("DSA gestures: wheel zoom, node drag cancellation and touch pinch", async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
  });
  await page.goto("/projects");
  const canvas = page.locator(".ab-map"),
    world = page.locator(".ab-map-world");
  const matrix = () =>
    world.evaluate((el) => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return { x: m.e, y: m.f, z: m.a };
    });
  await canvas.evaluate((el) =>
    el.dispatchEvent(
      new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: 30,
        deltaY: 60,
      }),
    ),
  );
  await expect.poll(async () => (await matrix()).x).toBe(-30);
  const old = await matrix();
  await canvas.evaluate((el) =>
    el.dispatchEvent(
      new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: -40,
        clientX: el.getBoundingClientRect().left + 180,
        clientY: el.getBoundingClientRect().top + 160,
      }),
    ),
  );
  await expect.poll(async () => (await matrix()).z).toBeGreaterThan(old.z);
  await page.getByRole("button", { name: "Reset graph", exact: true }).click();
  await expect.poll(async () => (await matrix()).z).toBeCloseTo(0.6, 5);
  const node = page.locator(".ab-map .ab-node").first();
  const b = (await node.boundingBox())!;
  const beforeMouseFocus = await matrix();
  await page.mouse.move(b.x + 20, b.y + 15);
  await page.mouse.down();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  expect(await matrix()).toEqual(beforeMouseFocus);
  await page.mouse.move(b.x + 60, b.y + 45, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator(".ab-dialog")).not.toBeVisible();
  await node.click();
  await expect(page.locator(".ab-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".ab-dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Reset graph", exact: true }).click();
  if (browserName === "chromium") {
    // Browser-dispatched touches validate handlers, not physical-device behavior.
    await page.evaluate(() => window.scrollTo(0, 0));
    const box = (await canvas.boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setTouchEmulationEnabled", {
      enabled: true,
      maxTouchPoints: 2,
    });
    const send = (
      type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
      points: { id: number; x: number; y: number }[],
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p) => ({
          ...p,
          x: p.x + box.x,
          y: p.y + box.y,
        })),
      });
    await send("touchStart", [
      { id: 51, x: 100, y: 100 },
      { id: 52, x: 200, y: 100 },
    ]);
    await send("touchMove", [
      { id: 51, x: 100, y: 100 },
      { id: 52, x: 260, y: 100 },
    ]);
    await expect.poll(async () => (await matrix()).z).toBeCloseTo(0.96, 2);
    await send("touchCancel", []);
    await cdp.detach();
  }
});

test("pending copy does not report success for another stage", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: () =>
          new Promise<void>((resolve) => {
            (window as unknown as { finishCopy: () => void }).finishCopy =
              resolve;
          }),
      },
    });
  });
  await page.goto("/projects?stage=prompt");
  await page.getByRole("tab", { name: "Prompt", exact: true }).click();
  await page.getByRole("button", { name: "Copy prompt", exact: true }).click();
  await page.getByRole("button", { name: "Close stage", exact: true }).click();
  await page.getByRole("button", { name: "Start stage 01" }).click();
  await page.getByRole("tab", { name: "Prompt", exact: true }).click();
  await page.evaluate(() =>
    (window as unknown as { finishCopy: () => void }).finishCopy(),
  );
  await expect(page.getByText("Prompt copied.", { exact: true })).toHaveCount(
    0,
  );
});

test("map-only keyboard journey reveals all 14 stages at 320px", async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/projects");
  const canvas = page.getByRole("region", { name: "AI Builder map" });
  const nodes = canvas.locator(".ab-node");
  await expect(nodes).toHaveCount(14);
  await canvas.focus();
  await page.keyboard.press("+");
  await expect(page.locator(".ab-map-controls output")).toHaveText("72%");
  // Safari's default macOS setting uses Option-Tab to include buttons.
  const nextControl = browserName === "webkit" ? "Alt+Tab" : "Tab";
  for (let n = 0; n < 14; n++) {
    const node = nodes.nth(n);
    await page.keyboard.press(nextControl);
    await expect(node).toBeFocused();
    await expect
      .poll(async () => {
        const b = (await node.boundingBox())!;
        const c = (await canvas.boundingBox())!;
        return (
          b.x >= c.x &&
          b.x + b.width <= c.x + c.width &&
          b.y >= c.y &&
          b.y + b.height <= c.y + c.height
        );
      })
      .toBe(true);
    await page.keyboard.press("Enter");
    await expect(page.locator(".ab-dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(node).toBeFocused();
    await expect(page.locator(".ab-map-controls output")).toHaveText("72%");
  }
  for (let n = 0; n < 3; n++) await page.keyboard.press(nextControl);
  await expect(
    page.getByRole("button", { name: "Reset graph", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ab-map-controls output")).toHaveText("60%");
  await expect
    .poll(() =>
      page.locator(".ab-map-world").evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return { x: m.e, y: m.f };
      }),
    )
    .toEqual({ x: 0, y: 0 });
});
