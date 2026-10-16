import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { builderStages } from "../../packages/domain/src/ai-builder-catalog";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const test = base.extend<{ capstoneOrigin: string }>({
  capstoneOrigin: async ({}, use) => {
    const { createCapstone } = await import(
      new URL(
        "../../content/original/ai-builder/lab/capstone/server.mjs",
        import.meta.url,
      ).href
    );
    const dir = mkdtempSync(join(tmpdir(), "feedcode-capstone-browser-"));
    const app = createCapstone({
      dbPath: join(dir, "lab.sqlite"),
      faults: true,
    });
    try {
      await use(await app.start());
    } finally {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    }
  },
});
const { workshops: builderWorkshops } = JSON.parse(
  readFileSync(
    new URL(
      "../../content/original/ai-builder/curriculum.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as typeof import("../../content/original/ai-builder/curriculum.json");
test.beforeEach(async ({ page }) => {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !["127.0.0.1", "localhost"].includes(url.hostname)
    )
      await route.abort("blockedbyclient");
    else await route.continue();
  });
});
for (const [locale, width, theme] of [
  ["vi", 1280, "dark"],
  ["en", 1280, "light"],
  ["vi", 390, "light"],
  ["en", 320, "dark"],
] as const)
  test(`${locale} ${width} ${theme}: all nodes and workshop disclosures`, async ({
    page,
  }, info) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(
      ({ locale, theme }) => {
        localStorage.setItem("satsuniccode.locale", locale);
        localStorage.setItem("satsuniccode.theme", theme);
      },
      { locale, theme },
    );
    await page.setViewportSize({ width, height: 900 });
    await page.goto(locale === "vi" ? "/projects?lang=vi" : "/projects");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator(".ab-map")).toBeVisible();
    await expect(page.locator(".ab-graph-node")).toHaveCount(14);
    await expect(
      page.getByRole("button", { name: "List", exact: true }),
    ).toHaveCount(0);
    await expect(page.locator("#existing-projects-title")).toBeVisible();
    await page.screenshot({
      path: test
        .info()
        .outputPath(`map-${locale}-${width}-${info.project.name}.png`),
    });
    for (const stage of builderStages) {
      await page.goto(
        "/projects?stage=" + stage.id + (locale === "vi" ? "&lang=vi" : ""),
      );
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".ab-lesson")).toHaveCount(3);
      await page
        .getByRole("tab", {
          name: locale === "vi" ? "Thực hành" : "Practice",
          exact: true,
        })
        .click();
      for (const workshop of builderWorkshops.filter(
        (w) => w.nodeId === stage.id,
      )) {
        const detail = page.getByTestId("ab-workshop-" + workshop.id);
        await detail.locator(":scope > summary").click();
        await expect(detail.locator(":scope > ol > li")).toHaveCount(3);
        await expect(detail.locator(":scope > ol")).toContainText(
          workshop.steps[0]![locale],
        );
        await detail.locator(":scope > details > summary").click();
        await expect(detail.locator(":scope > details > ul > li")).toHaveCount(
          3,
        );
        await expect(detail.locator(":scope > details")).toContainText(
          workshop.cases[0]!.expected[locale],
        );
      }
      if (Number(stage.n) >= 6 && Number(stage.n) <= 12) {
        const capstone = page.getByTestId("ab-capstone");
        await capstone.locator(":scope > summary").click();
        await expect(capstone).toContainText(
          "node capstone/server.mjs --faults",
        );
      }
      const download = dialog.getByRole("link", {
        name: locale === "vi" ? "Tải bộ thực hành" : "Download practice files",
      });
      await expect(download).toHaveAttribute(
        "href",
        /ai-builder-curriculum-v3/,
      );
      if (stage.id === "quality") {
        await page.screenshot({
          path: test
            .info()
            .outputPath(`practice-${locale}-${width}-${info.project.name}.png`),
        });
        const a11y = await new AxeBuilder({ page })
          .include(".ab-dialog")
          .analyze();
        expect(a11y.violations).toEqual([]);
      }
      await expect(page.locator("vite-error-overlay")).toHaveCount(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      expect(
        await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      ).toBe(true);
      await page
        .getByRole("tab", {
          name: locale === "vi" ? "Nguồn" : "Sources",
          exact: true,
        })
        .click();
      const urls = await dialog
        .locator(".ab-sources a")
        .evaluateAll((es) => es.map((e) => (e as HTMLAnchorElement).href));
      expect(new Set(urls).size).toBe(urls.length);
      expect(urls.length).toBeGreaterThan(2);
    }
    expect(errors).toEqual([]);
  });
test("keyboard disclosures, prompt, download and session checks", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("satsuniccode.locale", "en"),
  );
  await page.goto("/projects?stage=quality");
  const practice = page.getByRole("tab", { name: "Practice", exact: true });
  await practice.focus();
  await page.keyboard.press("Enter");
  const summary = page
    .getByTestId("ab-workshop-A02")
    .locator(":scope > summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("ab-workshop-A02")).toHaveAttribute("open", "");
  await page.getByRole("tab", { name: "Prompt", exact: true }).click();
  await expect(page.getByTestId("ab-prompt")).toContainText(
    "Do not read secrets",
  );
  const response = await page.request.get("/downloads/ai-builder-lab.zip");
  expect(response.status()).toBe(200);
  expect(
    (await response.body()).equals(
      readFileSync(
        new URL(
          "../../apps/web/public/downloads/ai-builder-lab.zip",
          import.meta.url,
        ),
      ),
    ),
  ).toBe(true);
  await page.getByRole("tab", { name: "Self-check", exact: true }).click();
  const check = page.locator(".ab-checks input").first();
  await check.check();
  await page.reload();
  await page.getByRole("tab", { name: "Self-check", exact: true }).click();
  await expect(check).not.toBeChecked();
});
for (const [locale, width] of [
  ["vi", 1280],
  ["en", 390],
] as const)
  test(`capstone ${locale} ${width}: UI → API → DB, unknown readback and owner boundary`, async ({
    page,
    capstoneOrigin,
  }, info) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(capstoneOrigin);
    await page.locator("#language").selectOption(locale);
    await page
      .getByRole("button", {
        name: locale === "vi" ? "Đăng nhập" : "Sign in",
        exact: true,
      })
      .click();
    await expect(page.locator("#workspace")).toBeVisible();
    const title = `Printer-${locale}-${info.project.name}-${Date.now()}`;
    await page.locator("#title").fill("   ");
    await page.locator("#submit").click();
    await expect(page.locator("#status")).toContainText(
      locale === "vi" ? "1–80" : "1–80",
    );
    await page.locator("#title").fill(title);
    await page.locator("#fault").click();
    await expect(page.locator("#status")).toContainText(
      locale === "vi" ? "Chưa rõ" : "unknown",
    );
    await expect(page.locator("#title")).toHaveValue(title);
    await expect(page.locator("#submit")).toBeDisabled();
    await page.locator("#reconcile").click();
    await expect(page.locator("#status")).toContainText(
      locale === "vi" ? "Đã lưu" : "saved",
    );
    await expect(
      page.locator("#tickets li").filter({ hasText: title }),
    ).toHaveCount(1);
    await page.reload();
    await expect(
      page.locator("#tickets li").filter({ hasText: title }),
    ).toHaveCount(1);
    const id = await page
      .locator("#tickets li")
      .filter({ hasText: title })
      .getAttribute("data-id");
    await page.locator("#language").selectOption(locale);
    await page.screenshot({
      path: test
        .info()
        .outputPath(`capstone-${locale}-${width}-${info.project.name}.png`),
    });
    const a11y = await new AxeBuilder({ page }).analyze();
    expect(a11y.violations).toEqual([]);
    await page.locator("#signout").click();
    await page.locator("#owner").selectOption("nam");
    await page.locator("#signin").click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#tickets")).not.toContainText(title);
    const denied = await page.request.get(
      capstoneOrigin + "/api/tickets/" + id,
    );
    expect(denied.status()).toBe(404);
    expect(await denied.text()).not.toContain(title);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  });

test("capstone session expiry and quota messages preserve input and offer recovery", async ({
  page,
  capstoneOrigin,
}) => {
  await page.goto(capstoneOrigin);
  await page.locator("#language").selectOption("en");
  await page.locator("#signin").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await page.locator("#title").fill("Keep this draft");
  await page.route("**/api/tickets", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "UNAUTHENTICATED" }),
    }),
  );
  await page.locator("#submit").click();
  await expect(page.locator("#login")).toBeVisible();
  await expect(page.locator("#status")).toHaveText("Sign in to continue.");
  await page.unroute("**/api/tickets");
  await page.locator("#signin").click();
  await expect(page.locator("#title")).toHaveValue("Keep this draft");
  await page.route("**/api/tickets", (route) =>
    route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: "LAB_QUOTA" }),
    }),
  );
  await page.locator("#submit").click();
  await expect(page.locator("#status")).toContainText("fresh database");
  await expect(page.locator("#title")).toHaveValue("Keep this draft");
});

for (const locale of ["vi", "en"] as const)
  test(`capstone ${locale} account change clears prior data even when the new read fails`, async ({
    page,
    capstoneOrigin,
  }, info) => {
    await page.setViewportSize({
      width: locale === "vi" ? 1280 : 320,
      height: 850,
    });
    await page.goto(capstoneOrigin);
    await page.locator("#language").selectOption(locale);
    await page.locator("#signin").click();
    await expect(page.locator("#workspace")).toBeVisible();
    const saved = "Mai-only-" + Date.now();
    await page.locator("#title").fill(saved);
    await page.locator("#submit").click();
    await expect(page.locator("#tickets")).toContainText(saved);
    await page.locator("#title").fill("Mai private draft");
    await page.route("**/api/tickets", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "UNAUTHENTICATED" }),
      }),
    );
    await page.locator("#submit").click();
    await expect(page.locator("#login")).toBeVisible();
    await page.unroute("**/api/tickets");
    await page.locator("#owner").selectOption("nam");
    await expect(page.locator("#account-note")).toContainText(
      locale === "vi" ? "bản nháp" : "draft",
    );
    await page.screenshot({
      path: test
        .info()
        .outputPath(`account-warning-${locale}-${info.project.name}.png`),
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.route("**/api/tickets", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "UNAVAILABLE" }),
      }),
    );
    await page.locator("#signin").click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#title")).toHaveValue("");
    await expect(page.locator("#identity")).toContainText("nam");
    await expect(page.locator("#tickets li")).toHaveCount(0);
    await expect(page.locator("#tickets")).not.toContainText(saved);
  });
