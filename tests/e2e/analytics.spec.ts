import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
// Exercise real UI and real telemetry state machine; substitute only the provider adapter.
const fixture = `
import {createAnalytics, acquisition, analyticsRoute, consentKey} from "/src/analytics.ts?analytics-test-original";
export {acquisition, analyticsRoute, consentKey};
export const analyticsConfigured = true;
window.__analyticsEvents = [];
window.__analyticsCollections = [];
export const analytics = createAnalytics(async () => ({
 collection: v => window.__analyticsCollections.push(v), consent: () => {}, defaults: () => {},
 event: (name, params) => window.__analyticsEvents.push({name, params})
}), true, window.location.origin);
export const trackAction = (name, value) => analytics.track(name, value);
export const trackOutcome = (name, value) => analytics.track(name, value);
`;
test.beforeEach(async ({ page }) => {
  await page.route("**/src/analytics.ts*", async (route) => {
    if (route.request().url().includes("analytics-test-original"))
      return route.continue();
    await route.fulfill({
      contentType: "application/javascript",
      body: fixture,
    });
  });
});
const events = (page: import("@playwright/test").Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __analyticsEvents: { name: string; params: Record<string, string> }[];
        }
      ).__analyticsEvents,
  );
for (const choice of ["granted", "denied"] as const) {
  test(`${choice} hides analytics controls immediately and after reload`, async ({
    page,
  }) => {
    await page.goto("/?utm_source=google&utm_medium=cpc&utm_campaign=launch");
    await expect(page.locator("#analytics-choice")).toBeVisible();
    expect(await events(page)).toEqual([]);
    const button = page
      .locator("#analytics-choice button")
      .nth(choice === "granted" ? 1 : 0);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".analytics-preferences")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        localStorage.getItem("feedcode.analytics-consent.v2"),
      ),
    ).toBe(choice);
    if (choice === "granted") {
      await expect.poll(async () => (await events(page)).length).toBe(1);
      expect((await events(page))[0]!.params).toMatchObject({
        campaign_source: "google",
        campaign_name: "launch",
      });
    } else expect(await events(page)).toEqual([]);
    await page.reload();
    await expect(page.locator(".site-footer")).toBeVisible();
    await expect(page.locator(".analytics-preferences")).toHaveCount(0);
    if (choice === "granted")
      await expect.poll(async () => (await events(page)).length).toBe(1);
    else expect(await events(page)).toEqual([]);
  });
}
test("mobile English expanded text, denied storage and offline choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    Storage.prototype.setItem = () => {
      throw Error("blocked storage");
    };
  });
  await page.goto("/");
  await page.locator("#analytics-choice").evaluate((el) => {
    (el as HTMLElement).style.fontSize = "200%";
  });
  await expect(page.locator("#analytics-choice")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".ai/local/analytics-hide-v1/mobile.png",
    fullPage: false,
  });
  await page.context().setOffline(true);
  await page.locator("#analytics-choice button").nth(0).click();
  await expect(
    page.locator(".analytics-preferences [role=status]"),
  ).toBeVisible();
  await expect(page.locator(".analytics-preferences button")).toHaveCount(0);
  expect(await events(page)).toEqual([]);
  await page.context().setOffline(false);
});
test("preferences persist on reload; private routes suppress events; cross-tab revocation", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#analytics-choice button").nth(1).click();
  await page.reload();
  await expect(page.locator("#analytics-choice")).toHaveCount(0);
  await expect.poll(async () => (await events(page)).length).toBe(1);
  await page.goto("/account/access?code=private");
  await expect(page.locator(".analytics-preferences")).toHaveCount(0);
  expect(await events(page)).toEqual([]);
  await page.evaluate(() => {
    localStorage.setItem("feedcode.analytics-consent.v2", "denied");
    window.dispatchEvent(
      new StorageEvent("storage", { key: "feedcode.analytics-consent.v2" }),
    );
  });
  expect(await events(page)).toEqual([]);
});

test("Vietnamese desktop choice and native accessibility", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "vi");
    localStorage.setItem("satsuniccode.theme", "light");
  });
  await page.goto("/?lang=vi");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator("#analytics-title")).toHaveText(
    "Cho phép phân tích sử dụng?",
  );
  const results = await new AxeBuilder({ page })
    .include(".analytics-preferences")
    .analyze();
  expect(results.violations).toEqual([]);
  await page.screenshot({
    path: ".ai/local/analytics-hide-v1/desktop-vi.png",
    fullPage: false,
  });
  await page.locator("#analytics-choice button").nth(0).click();
  await expect(page.locator(".analytics-preferences")).toHaveCount(0);
});
test("Google-unconfigured emulator keeps first-party consent and never loads Google tracking", async ({
  page,
}) => {
  await page.unroute("**/src/analytics.ts*");
  const requests: string[] = [];
  page.on("request", (r) => {
    if (/google-analytics|googletagmanager/.test(r.url()))
      requests.push(r.url());
  });
  await page.goto("/");
  await expect(page.locator(".site-footer")).toBeVisible();
  // Growth measurement is enabled in emulators independently of Google Analytics.
  await expect(page.locator("#analytics-choice")).toBeVisible();
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Turn off analytics", exact: true }).click();
  await expect(page.locator(".analytics-preferences")).toHaveCount(0);
  expect(requests).toEqual([]);
});

test("mobile navigation records the activated destination", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#analytics-choice button").nth(1).click();
  await page.locator(".menu-toggle").click();
  await page.locator(".mobile-nav .roadmap-nav summary").click();
  await page.locator(".mobile-nav a[href='/roadmaps/dsa']").click();
  await expect(page).toHaveURL(/\/roadmaps\/dsa$/);
  await expect
    .poll(async () =>
      (await events(page)).some(
        (e) =>
          e.name === "navigation" && e.params.destination_route === "/roadmaps/:track",
      ),
    )
    .toBe(true);
});

for (const theme of ["dark", "light"] as const) {
  test(`Feedcode consent palette and equal choices in ${theme} theme`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((value) => {
      localStorage.setItem("satsuniccode.theme", value);
      localStorage.setItem("satsuniccode.locale", "en");
    }, theme);
    await page.goto("/");
    const panel = page.locator("#analytics-choice");
    await expect(panel).toHaveCSS("background-color", "rgb(17, 30, 32)");
    await expect(panel).toHaveCSS("color", "rgb(242, 247, 245)");
    const buttons = panel.getByRole("button");
    for (const button of await buttons.all()) {
      await expect(button).toHaveCSS("background-color", "rgb(17, 30, 32)");
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await buttons.first().focus();
    await expect(buttons.first()).toHaveCSS(
      "outline-color",
      "rgb(101, 231, 194)",
    );
    const results = await new AxeBuilder({ page })
      .include(".analytics-preferences")
      .analyze();
    expect(results.violations).toEqual([]);
    await page.screenshot({
      path: `.ai/local/analytics-style-v1/mobile-${theme}.png`,
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({
      path: `.ai/local/analytics-style-v1/desktop-${theme}.png`,
    });
  });
}
