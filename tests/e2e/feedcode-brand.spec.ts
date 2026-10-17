import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const locale of ["vi", "en"]) {
  for (const theme of ["dark", "light"]) {
    for (const width of [390, 768, 1440]) {
      test(`Feedcode ${locale} ${theme} ${width}`, async ({
        page,
      }, testInfo) => {
        await page.setViewportSize({ width, height: 900 });
        await page.addInitScript(
          ({ locale, theme }) => {
            localStorage.setItem("satsuniccode.locale", locale);
            localStorage.setItem("satsuniccode.theme", theme);
          },
          { locale, theme },
        );
        await page.goto(`/?lang=${locale}`);
        await expect(page).toHaveTitle(locale === "vi"
          ? "Feedcode — Học lập trình theo lộ trình"
          : "Feedcode — Learn programming with a roadmap");
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.locator("body")).toHaveAttribute("data-theme", theme);
        const logo = page.locator(".site-header .feedcode-logo:visible");
        await expect(logo).toHaveCount(1);
        await expect(
          page.locator(".site-footer .feedcode-logo:visible"),
        ).toHaveCount(1);
        await expect(page.locator(".site-header .brand")).toHaveAccessibleName(
          /Feedcode/,
        );
        await expect(page.locator(".site-footer .brand")).toHaveAccessibleName(
          "Feedcode",
        );
        expect(
          await logo.evaluate((el) => (el as HTMLImageElement).naturalWidth),
        ).toBeGreaterThan(0);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        expect(
          await page.evaluate(
            () => getComputedStyle(document.documentElement).backgroundColor,
          ),
        ).toBe(theme === "dark" ? "rgb(12, 21, 23)" : "rgb(242, 247, 245)");
        const violations = (await new AxeBuilder({ page }).analyze())
          .violations;
        await testInfo.attach("accessibility", {
          body: JSON.stringify(violations, null, 2),
          contentType: "application/json",
        });
        expect(violations).toEqual([]);
        await page.screenshot({
          path: `docs/evidence/feedcode-brand-v1/${(testInfo.project.use.browserName ?? "chromium") === "chromium" ? "" : `${testInfo.project.use.browserName}-`}home-${locale}-${theme}-${width}.png`,
          fullPage: true,
        });
      });
    }
  }
}

test("new visitors see dark; existing light preference and locale survive navigation and reload", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Toggle light/dark theme" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Change language" }).click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.goto("/practice?lang=vi");
  await expect(page.locator("body")).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".site-header .brand")).toHaveAccessibleName(
    "Feedcode — trang chủ",
  );
});

for (const theme of ["light", "dark"]) {
  for (const width of [390, 1440]) {
    test(`shared identity across existing routes ${theme} ${width}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((theme) => {
        localStorage.setItem("satsuniccode.locale", "vi");
        localStorage.setItem("satsuniccode.theme", theme);
      }, theme);
      for (const route of [
        "/roadmaps/dsa",
        "/practice",
        "/companies",
        "/salaries",
        "/account",
        "/progress",
        "/studio",
      ]) {
        await page.goto(`${route}?lang=vi`);
        await expect(page.locator("main h1").first()).toBeVisible();
        await page.locator(".page-transition, .learner-route").evaluate(async (el) => {
          await Promise.all(
            el.getAnimations().map((animation) => animation.finished),
          );
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          route,
        ).toBe(true);
        expect(await page.locator("main").innerText(), route).not.toMatch(
          /SatsunicCode|Ask Satsunic/,
        );
        expect(
          (await new AxeBuilder({ page }).analyze()).violations,
          route,
        ).toEqual([]);
        await page.screenshot({
          path: `docs/evidence/feedcode-brand-v1/${(testInfo.project.use.browserName ?? "chromium") === "chromium" ? "" : `${testInfo.project.use.browserName}-`}route-${route.slice(1).replaceAll("/", "-")}-${theme}-${width}.png`,
          fullPage: true,
        });
      }
    });
  }
}

test("identity assets load without a domain cutover", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator('meta[name="application-name"]')).toHaveAttribute(
    "content",
    "Feedcode",
  );
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    "content",
    "Feedcode",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://feedcode.me/');
  for (const file of [
    "favicon.svg",
    "favicon-32.png",
    "favicon.ico",
    "apple-touch-icon.png",
    "feedcode-lockup-dark.svg",
    "feedcode-lockup-light.svg",
    "feedcode-social-1200x630.png",
  ]) {
    const response = await request.get(`/brand/feedcode/${file}`);
    expect(response.ok(), file).toBe(true);
    expect((await response.body()).length, file).toBeGreaterThan(0);
  }
});
