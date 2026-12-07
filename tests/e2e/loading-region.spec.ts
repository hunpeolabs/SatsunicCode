import { repoDirectory, webBuildDirectory } from "./fixtures/repo-paths";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { isAbsolute, relative, resolve } from "node:path";
import { readFile, realpath } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createDiscoveryHandler } from "../../functions/src/discovery/handler";

const fixture =
  "/@fs" + resolve("tests/e2e/fixtures/loading-region/index.html");
const evidence = resolve("output/playwright/feedcode-loading-implementation");
const overlay = (page: Page) => page.locator(".loading-region__overlay");
// Companies is a true lazy route; Projects is also imported by the roadmap fallback.
async function openCompanyRoute(page: Page, name: string) {
  const menu = page.locator(".primary-nav .more-nav:not(.roadmap-nav)");
  if (!(await menu.evaluate(element => (element as HTMLDetailsElement).open)))
    await menu.locator("summary").click();
  await menu.getByRole("link", { name, exact: true }).click();
}
async function start(page: Page, locale = "vi") {
  await page.addInitScript(
    (value) => localStorage.setItem("satsuniccode.locale", value),
    locale,
  );
  await page.goto(fixture);
  await expect(page.getByRole("status")).toHaveText(
    locale === "vi" ? "Đang tải…" : "Loading…",
  );
}
async function centered(page: Page, scope: "page" | "component") {
  const capsule = await page.locator(".loading-capsule").boundingBox();
  const owner =
    scope === "component"
      ? await page.getByTestId("region").boundingBox()
      : { x: 0, y: 0, ...page.viewportSize()! };
  expect(capsule).not.toBeNull();
  expect(owner).not.toBeNull();
  expect(
    Math.abs(capsule!.x + capsule!.width / 2 - owner!.x - owner!.width / 2),
  ).toBeLessThan(2);
  expect(
    Math.abs(capsule!.y + capsule!.height / 2 - owner!.y - owner!.height / 2),
  ).toBeLessThan(2);
}

test("live VI/EN label changes during pending without resetting motion or draft", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  await start(page);
  await page.getByLabel("Draft").fill("code stays editable");
  await page.clock.fastForward(5100);
  await expect(overlay(page)).toHaveAttribute("data-loading-quiet", "true");
  await page.getByRole("button", { name: "Language", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Loading…");
  await expect(page.getByRole("status")).toHaveAttribute("lang", "en");
  await expect(overlay(page)).toHaveAttribute("data-loading-quiet", "true");
  await expect(page.getByLabel("Draft")).toHaveValue("code stays editable");
  await page.getByRole("button", { name: "Language", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Đang tải…");
  expect(errors).toEqual([]);
  await page.screenshot({
    path: `${evidence}/${info.project.name}-component-vi.png`,
    fullPage: true,
  });
});

test("component blur stays in its parent and Cancel remains usable", async ({
  page,
}, info) => {
  await start(page, "en");
  await centered(page, "component");
  await expect(page.getByTestId("blur-content")).toHaveCSS(
    "filter",
    "blur(4px)",
  );
  await expect(page.getByTestId("independent")).toHaveCSS("filter", "none");
  await expect(page.locator(".loading-capsule")).toHaveCSS("filter", "none");
  await expect(page.getByRole("status")).toHaveCount(1);
  await page.getByLabel("Draft").fill("preserved after cancel");
  const button = page.getByRole("button", { name: "Cancel", exact: true });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(overlay(page)).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.getByTestId("blur-content")).toHaveCSS("filter", "none");
  await expect(page.getByLabel("Draft")).toHaveValue("preserved after cancel");
  await page.getByRole("button", { name: "Pending", exact: true }).click();
  await page.getByRole("button", { name: "Fail read", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Read unavailable. Retry.");
  await expect(overlay(page)).toHaveCount(0);
  await page.screenshot({
    path: `${evidence}/${info.project.name}-error-recovery.png`,
    fullPage: true,
  });
});

test("page overlay centers in viewport, uses one 4px backdrop and follows language", async ({
  page,
}, info) => {
  await start(page);
  await page.getByRole("button", { name: "Scope", exact: true }).click();
  await expect(overlay(page)).toHaveAttribute("data-loading-scope", "page");
  await centered(page, "page");
  await expect(overlay(page)).toHaveCSS("backdrop-filter", "blur(4px)");
  await expect(page.getByTestId("blur-content")).toHaveCSS("filter", "none");
  await page.getByRole("button", { name: "Language", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Loading…");
  await page.screenshot({
    path: `${evidence}/${info.project.name}-page-en.png`,
    fullPage: true,
  });
});

test("dark/light, narrow and tablet layouts stay bounded with reduced motion", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await centered(page, "component");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(page.locator(".loading-capsule__track > span")).toHaveCSS(
      "animation-name",
      "none",
    );
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await expect(page.locator(".loading-capsule")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await expect(page.locator(".loading-capsule__track > span")).toHaveCSS(
    "background-color",
    "rgb(8, 118, 93)",
  );
  const violations = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violations).toEqual([]);
  await page.screenshot({
    path: `${evidence}/${info.project.name}-mobile-light-vi.png`,
    fullPage: true,
  });
});

test("StrictMode, repeat and unmount restore state and start a fresh pending timer", async ({
  page,
}) => {
  await page.clock.install();
  await start(page, "en");
  for (let n = 0; n < 4; n++) {
    await page.getByRole("button", { name: "Pending", exact: true }).click();
    await expect(overlay(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Pending", exact: true }).click();
    await expect(page.getByRole("status")).toHaveCount(1);
  }
  await page.getByRole("button", { name: "Mount", exact: true }).click();
  await expect(overlay(page)).toHaveCount(0);
  await page.clock.fastForward(6000);
  await page.getByRole("button", { name: "Mount", exact: true }).click();
  await expect(overlay(page)).toHaveAttribute("data-loading-quiet", "false");
  await page.clock.fastForward(5100);
  await expect(overlay(page)).toHaveAttribute("data-loading-quiet", "true");
});

test("hidden tab pauses motion and the loader survives storage denial in English", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("storage denied");
    };
    Storage.prototype.setItem = () => {
      throw new Error("storage denied");
    };
  });
  await page.goto(fixture);
  await expect(page.getByRole("status")).toHaveText("Loading…");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(overlay(page)).toHaveAttribute("data-loading-quiet", "true");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(overlay(page)).toHaveAttribute("data-loading-quiet", "false");
  await page.getByRole("button", { name: "Language", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Đang tải…");
});

test("actual app bootstrap uses saved VI before the React entry arrives", async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "vi"),
  );
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/src/main.tsx", async (route) => {
    await hold;
    await route.continue();
  });
  const navigating = page.goto("/", { waitUntil: "commit" });
  await navigating;
  await expect(page.locator("[data-loading-label]")).toHaveText("Đang tải…");
  await expect(page.locator("[data-loading-label]")).toHaveAttribute(
    "lang",
    "vi",
  );
  await page.screenshot({
    path: `${evidence}/${info.project.name}-startup-vi.png`,
    fullPage: true,
  });
  release();
  await expect(page.locator("[data-loading-bootstrap]")).toHaveCount(0);
  await expect(page.locator("#main h1")).toBeVisible();
});

test("language switch cancels pending route; the next navigation loads in the new language", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "vi");
    localStorage.setItem("satsuniccode.theme", "dark");
  });
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/src/features/Companies.tsx*", async (route) => {
    await hold;
    await route.continue();
  });
  try {
    await page.goto("/?lang=vi");
    await expect(page.locator("#main h1")).toBeVisible();
    await openCompanyRoute(page, "Đánh giá công ty");
    await expect(overlay(page)).toHaveAttribute("data-loading-scope", "page");
    await expect(page.locator(".loading-capsule")).toHaveText("Đang tải…");
    await page.getByRole("button", { name: "Đổi ngôn ngữ", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveURL(/\/$/);
    await expect(overlay(page)).toHaveCount(0);
    await expect(page.locator("#main h1")).toBeVisible();
    await openCompanyRoute(page, "Company Reviews");
    await expect(page.locator(".loading-capsule")).toHaveText("Loading…");
    await page.screenshot({
      path: `${evidence}/${info.project.name}-actual-route-en.png`,
      fullPage: false,
    });
    release();
    await expect(
      page.locator(".loading-region__overlay[data-loading-scope=page]"),
    ).toHaveCount(0);
    await expect(page.locator("#main h1")).toBeVisible();
  } finally {
    release();
  }
});

test("built discovery startup is localized while the production entry is held", async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "vi"),
  );
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  const dist = await realpath(webBuildDirectory);
  const shell = JSON.parse(
    await readFile(resolve(dist, "discovery-shell.json"), "utf8"),
  );
  expect(shell.version).toBe(1);
  expect(createHash("sha256").update(shell.template).digest("hex")).toBe(shell.sha256);
  const unexpectedStoreRead = async (): Promise<never> => {
    throw new Error("Unexpected public store access in startup fixture");
  };
  const render = createDiscoveryHandler({
    site: async () => null,
    publication: unexpectedStoreRead,
    version: unexpectedStoreRead,
    company: unexpectedStoreRead,
    page: unexpectedStoreRead,
    ids: unexpectedStoreRead,
  }, () => shell);
  const startup = await render("GET", "/?lang=vi");
  expect(startup.status).toBe(200);
  let entryHeld = false;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:5173") return route.abort();
    if (url.pathname === "/") {
      return route.fulfill({ status: startup.status, headers: startup.headers, body: startup.body });
    }
    const path = url.pathname.slice(1);
    if (/^assets\/index-.*\.js$/.test(path)) {
      entryHeld = true;
      await hold;
    }
    try {
      const asset = await realpath(resolve(dist, path));
      const inside = relative(dist, asset);
      if (!inside || inside === ".." || inside.startsWith("../") || isAbsolute(inside)) {
        return route.abort();
      }
      const body = await readFile(asset);
      const contentType = path.endsWith(".js")
        ? "application/javascript"
        : path.endsWith(".css")
          ? "text/css"
          : path.endsWith(".svg")
            ? "image/svg+xml"
            : path.endsWith(".html")
              ? "text/html"
              : "application/octet-stream";
      await route.fulfill({ body, contentType });
    } catch {
      await route.abort();
    }
  });
  try {
    await page.goto("/?lang=vi", { waitUntil: "commit" });
    await expect.poll(() => entryHeld).toBe(true);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.locator("#main h1")).toHaveText("Feedcode — Học lập trình theo lộ trình");
    await expect(page.locator(".primary-nav")).toHaveCount(0);
    await expect(page.locator("[data-loading-bootstrap]")).toHaveCount(0);
    // This existing, non-sensitive file would be readable if a double-slash
    // URL could reset resolve() to an absolute path outside the build.
    expect(await page.evaluate(async (outside) => {
      try {
        await fetch(`${location.origin}/${outside}`);
        return false;
      } catch {
        return true;
      }
    }, resolve(repoDirectory, "package.json"))).toBe(true);
    // Firefox screenshot capture can await the held production module; the
    // selected-locale assertion above runs before releasing it on every engine.
    if (info.project.name === "chromium")
      await page.screenshot({
        path: `${evidence}/${info.project.name}-built-startup-vi.png`,
        fullPage: false,
      });
  } finally {
    release();
  }
  await expect(page.locator("[data-loading-bootstrap]")).toHaveCount(0);
  await expect(page.locator(".primary-nav")).toBeVisible();
  await expect(page.locator("#main h1")).toBeVisible();
});

test("navigation away from a slow route removes its loading without awaiting the chunk", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/src/features/Companies.tsx*", async (route) => {
    await hold;
    await route.continue();
  });
  try {
    await page.goto("/");
    await expect(page.locator("#main h1")).toBeVisible();
    await openCompanyRoute(page, "Company Reviews");
    await expect(overlay(page)).toHaveAttribute("data-loading-scope", "page");
    await page.locator(".site-header .brand").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(overlay(page)).toHaveCount(0);
    await expect(page.locator("#main h1")).toBeVisible();
  } finally {
    release();
  }
});

test("actual recoverable editor keeps textarea writable and localized through a failed chunk", async ({
  page,
}, info) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/src/features/CodeEditor.tsx*", async (route) => {
    await hold;
    await route.abort();
  });
  try {
    await start(page, "en");
    await page.getByRole("button", { name: "Editor", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Loading editor…");
    await page
      .getByLabel("Your source code")
      .fill("code typed while editor loads");
    await expect(page.getByLabel("Your source code")).toHaveCSS(
      "filter",
      "none",
    );
    await page.getByRole("button", { name: "Language", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Đang tải editor…");
    await expect(page.getByLabel("Mã của bạn")).toHaveValue(
      "code typed while editor loads",
    );
  } finally {
    release();
  }
  await expect(page.getByRole("status")).toContainText("Chưa tải được editor");
  await expect(page.locator(".loading-capsule")).toHaveCount(0);
  await expect(page.getByLabel("Mã của bạn")).toHaveValue(
    "code typed while editor loads",
  );
  await page.screenshot({
    path: `${evidence}/${info.project.name}-editor-recovery-vi.png`,
    fullPage: true,
  });
});
