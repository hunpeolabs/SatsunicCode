import { repoViteRoot } from "./fixtures/repo-paths";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const cases = [
  [320, "vi", "dark"],
  [320, "en", "light"],
  [390, "vi", "dark"],
  [390, "vi", "light"],
  [390, "en", "dark"],
  [390, "en", "light"],
  [768, "vi", "dark"],
  [768, "en", "light"],
  [1100, "vi", "dark"],
  [1100, "en", "light"],
  [1101, "vi", "dark"],
  [1280, "en", "light"],
  [1440, "vi", "dark"],
] as const;
const destinations = [
  "/roadmaps/dsa",
  "/roadmaps/ai-engineer",
  "/roadmaps/cybersecurity",
  "/roadmaps/system-design",
  "/projects",
  "/interview-board",
  "/companies",
  "/salaries",
];

async function start(
  page: Page,
  width = 390,
  locale = "en",
  theme = "dark",
  height = 900,
  path = "/",
) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(
    ({ locale, theme }) => {
      // Navigation geometry is tested after the separate consent decision.
      localStorage.setItem("feedcode.analytics-consent.v2", "denied");
      if (!localStorage.getItem("satsuniccode.locale"))
        localStorage.setItem("satsuniccode.locale", locale);
      if (!localStorage.getItem("satsuniccode.theme"))
        localStorage.setItem("satsuniccode.theme", theme);
    },
    { locale, theme },
  );
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}lang=${locale}`);
  await expect(page.locator(".site-header .brand")).toBeVisible();
  // Resolve the real consent overlay before measuring and operating navigation.
  const decline = page.getByRole("button", { name: /^(Turn off analytics|Tắt phân tích)$/ });
  if (await decline.isVisible()) await decline.click();
}
async function settled(page: Page) {
  await page.locator(".site-header").evaluate(async (root) => {
    await Promise.all(
      root
        .getAnimations({ subtree: true })
        .map((a) => a.finished.catch(() => {})),
    );
  });
}
async function checkAxe(page: Page) {
  await settled(page);
  const violations = (
    await new AxeBuilder({ page }).include(".site-header").analyze()
  ).violations;
  expect(violations).toEqual([]);
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
async function tabForward(page: Page, browserName: string) {
  // Safari's default macOS traversal uses Option-Tab; do not alter OS settings.
  // https://support.apple.com/en-gb/guide/safari/cpsh003/mac
  await page.keyboard.press(
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab",
  );
}

for (const [width, locale, theme] of cases) {
  test(`navigation ${width} ${locale} ${theme}`, async ({ page }, info) => {
    await start(page, width, locale, theme);
    const trigger = page.locator(".menu-toggle"),
      panel = page.locator("#mobile-nav");
    await checkAxe(page);
    await noOverflow(page);
    if (width <= 1100) {
      await expect(trigger).toBeVisible();
      await expect(page.locator(".primary-nav")).toBeHidden();
      await expect(panel).toHaveAttribute("inert", "");
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(trigger).toHaveText(""); // The human-approved expanded control is X only.
      await expect(trigger).toHaveAccessibleName(
        locale === "vi" ? "Đóng menu điều hướng" : "Close navigation menu",
      );
      await expect(panel).toHaveAttribute("aria-hidden", "false");
      // Measure final layout after the short reveal; fractional transforms can
      // otherwise make a 56px row's DOMRect height differ by a rounding epsilon.
      await settled(page);
      await expect(panel.locator(".roadmap-nav summary")).toBeVisible();
      await expect(panel.locator("nav a:visible")).toHaveCount(4);
      await panel.locator(".roadmap-nav summary").click();
      await expect(panel.locator("nav a")).toHaveCount(8);
      expect(
        await panel
          .locator("nav a")
          .evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
      ).toEqual(
        destinations.map((path) =>
          locale === "vi" ? `${path}?lang=vi` : path,
        ),
      );
      const rows = await panel.locator("nav a").evaluateAll((links) =>
        links.map((a) => ({
          x: a.getBoundingClientRect().x,
          y: a.getBoundingClientRect().y,
          height: a.getBoundingClientRect().height,
        })),
      );
      expect(new Set(rows.slice(0, 4).map((r) => r.x)).size).toBe(1);
      expect(new Set(rows.slice(4).map((r) => r.x)).size).toBe(1);
      expect(rows.every((r) => r.height >= 56)).toBe(true);
      expect(rows.every((r, i) => i === 0 || r.y > rows[i - 1]!.y)).toBe(true);
      const bounds = await page.locator(".site-header").boundingBox();
      expect(bounds?.x).toBe(0);
      expect(bounds?.width).toBe(width);
      await checkAxe(page);
      await noOverflow(page);
      await page.screenshot({
        path: `output/playwright/feedcode-mobile-nav-v1/${info.project.name}-open-${width}-${locale}-${theme}.png`,
      });
      await trigger.click();
      await expect(panel).toHaveAttribute("inert", "");
      await expect(trigger).toContainText("Menu");
    } else {
      await expect(trigger).toBeHidden();
      await expect(page.locator(".primary-nav")).toBeVisible();
      const boxes = await page
        .locator(".site-header > .brand, .primary-nav, .header-tools")
        .evaluateAll((els) =>
          els.map((e) => ({
            x: e.getBoundingClientRect().x,
            right: e.getBoundingClientRect().right,
          })),
        );
      expect(boxes[0]!.right).toBeLessThanOrEqual(boxes[1]!.x);
      expect(boxes[1]!.right).toBeLessThanOrEqual(boxes[2]!.x);
      await page.screenshot({
        path: `output/playwright/feedcode-mobile-nav-v1/${info.project.name}-desktop-${width}-${locale}-${theme}.png`,
      });
    }
  });
}

test("keyboard, Escape, outside pointer/focus and rapid reversal", async ({
  page,
  browserName,
}) => {
  await start(page);
  const trigger = page.locator(".menu-toggle"),
    panel = page.locator("#mobile-nav");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await settled(page);
  await expect(trigger).toBeFocused();
  await tabForward(page, browserName);
  await expect(panel.locator(".roadmap-nav summary")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(panel).toHaveAttribute("inert", "");
  await tabForward(page, browserName);
  expect(
    await panel.evaluate((el) => el.contains(document.activeElement)),
  ).toBe(false);
  await trigger.click();
  const box = (await panel.boundingBox())!;
  await page.mouse.click(10, box.y + box.height + 12);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await page.locator("main a").first().focus();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  for (let n = 0; n < 6; n++) await trigger.click({ delay: 0 });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("aria-hidden", "true");
});

test("link navigation, history and desktop resize dismiss without hidden focus", async ({
  page,
}) => {
  await start(page);
  const trigger = page.locator(".menu-toggle"),
    panel = page.locator("#mobile-nav");
  await trigger.click();
  await panel.locator(".roadmap-nav summary").click();
  await panel.getByRole("link", { name: "DSA", exact: true }).click();
  await expect(page).toHaveURL(/\/roadmaps\/dsa(?:\?lang=en)?$/);
  await expect(
    page.getByRole("region", { name: "DSA graph", exact: true }),
  ).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await panel.locator(".roadmap-nav summary").click();
  await expect(
    panel.getByRole("link", { name: "DSA", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.goBack();
  await expect(page.locator(".hero")).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await panel.locator(".roadmap-nav summary").focus();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(trigger).toBeHidden();
  expect(
    await panel.evaluate((el) => el.contains(document.activeElement)),
  ).toBe(false);
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("mobile settings use existing preferences through reload and navigation", async ({
  page,
}) => {
  await start(page);
  await page.locator(".menu-toggle").click();
  await page
    .getByRole("button", {
      name: "Toggle light/dark theme, currently Dark",
      exact: true,
    })
    .click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await page
    .getByRole("button", {
      name: "Change language, currently English",
      exact: true,
    })
    .click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await checkAxe(page);
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.locator(".menu-toggle").click();
  await page
    .locator("#mobile-nav")
    .getByRole("link", { name: "AI Builder", exact: true })
    .click();
  await expect(page).toHaveURL(/\/projects(?:\?lang=vi)?$/);
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
});

test("short screens, doubled navigation text and reduced motion remain operable", async ({
  page,
}) => {
  await start(page, 320, "vi", "dark", 360);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addStyleTag({
    content:
      ".mobile-nav a{font-size:30px}.mobile-nav-settings button{font-size:26px}.mobile-nav-settings small{font-size:22px}",
  });
  await page.locator(".menu-toggle").click();
  const panel = page.locator("#mobile-nav");
  expect(
    await panel.evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
  const settings = panel.locator("button").last();
  await settings.scrollIntoViewIfNeeded();
  const rect = await settings.boundingBox();
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(361);
  await settings.click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await noOverflow(page);
  await page.keyboard.press("Escape");
  await expect(page.locator(".menu-toggle")).toBeFocused();
});

test("isolated emulator account control fits320 and mutually dismisses navigation", async ({
  page,
  browserName,
}, info) => {
  await start(page, 320);
  await page.evaluate(
    async ({ repoRoot, argument: email }) => {
      const fixture = await import(
        /* @vite-ignore */ String(
          repoRoot + "/tests/e2e/fixtures/emulator-identity.ts",
        )
      );
      await fixture.createSyntheticIdentity(email);
      await fixture.setSyntheticProfile(
        "Navigation synthetic learner with a long display name",
      );
    },
    {
      repoRoot: repoViteRoot,
      argument: `brand-nav-${info.project.name}-${Date.now()}@example.test`,
    },
  );
  const account = page.locator(".site-header .account-trigger"),
    trigger = page.locator(".menu-toggle");
  await expect(account).toBeVisible();
  await account.click();
  await expect(account).toHaveAttribute("aria-expanded", "true");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(account).toHaveAttribute("aria-expanded", "false");
  if (browserName === "webkit" && process.platform === "darwin") {
    // Native macOS button traversal depends on the user's Keyboard Navigation
    // preference (off on this host). Verify keyboard activation without changing it.
    info.annotations.push({
      type: "platform",
      description:
        "WebKit/macOS account activation uses explicit focus; native button Tab traversal is governed by the host preference, not asserted here.",
    });
    await account.focus();
  } else {
    await tabForward(page, browserName);
    await expect(account).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(account).toHaveAttribute("aria-expanded", "true");
  const rect = await page
    .locator(".site-header .account-popover")
    .boundingBox();
  expect(rect!.x).toBeGreaterThanOrEqual(0);
  expect(rect!.x + rect!.width).toBeLessThanOrEqual(320);
  await noOverflow(page);
  await checkAxe(page);
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
});

for (const configured of [false, true]) {
  test(`navigation config ${configured ? "custom labels and long text" : "unavailable fallback"}`, async ({
    page,
  }) => {
    const navigation = [
      {
        path: "/roadmaps",
        label: {
          vi: "Lộ trình",
          en: "Advanced software development roadmaps and engineering practice",
        },
      },
      {
        path: "/projects",
        label: { vi: "Sản phẩm tùy chỉnh", en: "Custom projects" },
      },
    ];
    await page.route(
      /\/src\/studio\/PublicSiteConfig\.tsx(?:\?.*)?$/,
      (route) =>
        route.fulfill({
          contentType: "application/javascript",
          body: `export function usePublicSiteConfig(){return ${configured ? JSON.stringify({ navigation }) : "null"}}; export function SiteConfigPreview(){return null}`,
        }),
    );
    await start(page, 320, "en", "dark", 900, "/companies");
    await page.locator(".menu-toggle").click();
    const summary = page.locator("#mobile-nav .roadmap-nav summary");
    await expect(summary).toHaveAccessibleName(configured ? navigation[0]!.label.en : "Roadmaps");
    await summary.click();
    const links = page.locator("#mobile-nav nav a");
    if (configured) {
      await expect(links).toHaveCount(7);
      await expect(links.nth(0)).toHaveText("DSA");
      await expect(links.nth(4)).toHaveText("Custom projects");
      await expect(links.nth(4)).toHaveAttribute("href", "/projects");
    } else {
      await expect(links).toHaveCount(8);
      await expect(links.nth(4)).toHaveText("AI Builder");
    }
    await noOverflow(page);
    await checkAxe(page);
  });
}
