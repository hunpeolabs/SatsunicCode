import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const test = base.extend<{ origin: string; clock: { now: number } }>({
  clock: async ({}, use) => {
    await use({ now: Date.now() });
  },
  origin: async ({ clock }, use) => {
    const { createCapstone } = await import(
      new URL(
        "../../content/original/ai-builder/lab/capstone/server.mjs",
        import.meta.url,
      ).href
    );
    const dir = mkdtempSync(join(tmpdir(), "helpdesk-browser-"));
    const app = createCapstone({
      dbPath: join(dir, "lab.sqlite"),
      faults: true,
      now: () => clock.now,
    });
    try {
      await use(await app.start());
    } finally {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    }
  },
});
test("Firefox retry hitting a rate limit keeps the committed request unknown", async ({
  page,
  origin,
  clock,
}, info) => {
  test.skip(
    info.project.name !== "firefox",
    "Firefox automatic retry observation",
  );
  const statuses: number[] = [];
  page.on("response", (r) => {
    if (r.request().method() === "POST" && r.url().endsWith("/api/tickets"))
      statuses.push(r.status());
  });
  await page.goto(origin);
  await expect(page.locator("#signin")).toBeEnabled();
  await page.locator("#signin").click();
  await expect(page.locator("#workspace")).toBeVisible();
  for (let i = 0; i < 118; i++)
    expect((await page.request.get(origin + "/api/tickets")).status()).toBe(
      200,
    );
  const title = `Retry-rate-${Date.now()}`;
  await page.locator("#title").fill(title);
  await page.locator("#fault").click();
  try {
    await expect(page.locator("#status")).toContainText("Chưa rõ", {
      timeout: 12000,
    });
  } finally {
    clock.now += 60001; // Advance the fixture's window, preserving the real limit.
    const rows = await (await page.request.get(origin + "/api/tickets")).json();
    await test.info().attach("retry-rate-observation", {
      body: JSON.stringify({
        statuses,
        committed: rows.tickets.filter(
          (t: { title: string }) => t.title === title,
        ).length,
      }),
      contentType: "application/json",
    });
  }
  await expect(page.locator("#submit")).toBeDisabled();
  await page.locator("#reconcile").click();
  await expect(page.locator("#status")).toContainText("Đã lưu phiếu");
  await expect(
    page.locator("#tickets li").filter({ hasText: title }),
  ).toHaveCount(1);
});
for (const [locale, width] of [
  ["vi", 1280],
  ["en", 1280],
  ["vi", 320],
  ["en", 390],
] as const) {
  test.describe(`${locale} ${width}`, () => {
    test.use({ viewport: { width, height: 850 } });
    const signIn = async (
      page: import("@playwright/test").Page,
      origin: string,
    ) => {
      await page.goto(origin);
      await page.locator("#language").selectOption(locale);
      await expect(page.locator("#signin")).toBeEnabled();
      await page.locator("#signin").click();
      await expect(page.locator("#workspace")).toBeVisible();
    };
    test("confirmed save survives failed list refresh", async ({
      page,
      origin,
    }, info) => {
      await signIn(page, origin);
      const title = `Refresh-${locale}-${width}-${info.project.name}-${Date.now()}`;
      let failOnce = true;
      await page.route("**/api/tickets", async (route) => {
        if (route.request().method() === "GET" && failOnce) {
          failOnce = false;
          await route.abort("failed");
        } else await route.continue();
      });
      await page.locator("#title").fill(title);
      const committed = page.waitForResponse(
        (response) =>
          response.url() === origin + "/api/tickets" &&
          response.request().method() === "POST",
      );
      await page.locator("#submit").click();
      expect((await committed).status()).toBe(201);
      const stored = await (
        await page.request.get(origin + "/api/tickets")
      ).json();
      expect(
        stored.tickets.filter((t: { title: string }) => t.title === title),
      ).toHaveLength(1);
      await expect(page.locator("#status")).toContainText(
        locale === "vi" ? "Đã lưu phiếu" : "Ticket saved",
      );
      await expect(page.locator("#submit")).toBeEnabled();
      await expect(page.locator("#title")).toBeEnabled();
      await expect(page.locator("#title")).toHaveValue("");
      await page.screenshot({
        path: test
          .info()
          .outputPath(
            `saved-refresh-error-${locale}-${width}-${info.project.name}.png`,
          ),
      });
      await page.locator("#refresh").click();
      await expect(page.locator("#tickets")).toContainText(title);
      await page.screenshot({
        path: test
          .info()
          .outputPath(`refresh-${locale}-${width}-${info.project.name}.png`),
      });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    });
    test("confirmed receipt survives failed list refresh", async ({
      page,
      origin,
    }, info) => {
      await signIn(page, origin);
      const title = `Receipt-${locale}-${width}-${info.project.name}-${Date.now()}`;
      await page.locator("#title").fill(title);
      await page.locator("#fault").click();
      await expect(page.locator("#status")).toContainText(
        locale === "vi" ? "Chưa rõ" : "unknown",
      );
      await page.route("**/api/tickets", async (route) => {
        if (route.request().method() === "GET") await route.abort("failed");
        else await route.continue();
      });
      await page.locator("#reconcile").click();
      await expect(page.locator("#status")).toContainText(
        locale === "vi" ? "Đã lưu phiếu" : "Ticket saved",
      );
      await expect(page.locator("#submit")).toBeEnabled();
      await expect(page.locator("#title")).toHaveValue("");
      await page.screenshot({
        path: test
          .info()
          .outputPath(
            `receipt-refresh-error-${locale}-${width}-${info.project.name}.png`,
          ),
      });
      await page.unroute("**/api/tickets");
      await page.locator("#refresh").click();
      await expect(
        page.locator("#tickets li").filter({ hasText: title }),
      ).toHaveCount(1);
    });
    test("another tab cannot change the draft owner", async ({
      page,
      context,
      origin,
    }, info) => {
      await signIn(page, origin);
      const title = `Owner-${locale}-${width}-${info.project.name}-${Date.now()}`;
      await page.locator("#title").fill(title);
      const other = await context.newPage();
      await other.goto(origin);
      await expect(other.locator("#workspace")).toBeVisible();
      await other.locator("#signout").click();
      await other.locator("#owner").selectOption("nam");
      await other.locator("#signin").click();
      await expect(other.locator("#identity")).toContainText("nam");
      await page.locator("#submit").click();
      // The server's actual current cookie belongs to Nam. No write may occur.
      const stored = await (
        await other.request.get(origin + "/api/tickets")
      ).json();
      expect(
        stored.tickets.some((t: { title: string }) => t.title === title),
      ).toBe(false);
      await expect(page.locator("#login")).toBeVisible();
      await expect(page.locator("#status")).toContainText(
        locale === "vi" ? "Tài khoản đã đổi" : "Account changed",
      );
      await expect(page.locator("#title")).toHaveValue(title);
      await page.screenshot({
        path: test
          .info()
          .outputPath(
            `session-change-${locale}-${width}-${info.project.name}.png`,
          ),
      });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.locator("#signin").click();
      await expect(page.locator("#identity")).toContainText("mai");
      await expect(page.locator("#title")).toHaveValue(title);
      await other.close();
    });
    test("session discovery completes before interactive sign-in", async ({
      page,
      origin,
    }, info) => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      let requested!: () => void;
      const observed = new Promise<void>((resolve) => {
        requested = resolve;
      });
      await page.route("**/api/me", async (route) => {
        requested();
        await gate;
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: '{"error":"UNAUTHENTICATED"}',
        });
      });
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await observed;
      try {
        await expect(page.locator("#signin")).toBeDisabled();
      } finally {
        release();
      }
      await expect(page.locator("#signin")).toBeEnabled();
      await page.locator("#language").selectOption(locale);
      await page.locator("#signin").click();
      await expect(page.locator("#workspace")).toBeVisible();
      await expect(page.locator("#identity")).toContainText("mai");
      await page.screenshot({
        path: test
          .info()
          .outputPath(
            `initialization-${locale}-${width}-${info.project.name}.png`,
          ),
      });
    });
  });
}

test("POST deadline retains an unknown request until receipt readback", async ({
  page,
  origin,
}, info) => {
  await page.goto(origin);
  await expect(page.locator("#signin")).toBeEnabled();
  await page.locator("#signin").click();
  await expect(page.locator("#workspace")).toBeVisible();
  const title = `Deadline-${info.project.name}-${Date.now()}`;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/tickets", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await route.fetch(); // The real local DB commits first.
    await gate;
    await route.fulfill({ response }).catch(() => {}); // Client may have aborted.
  });
  try {
    await page.locator("#title").fill(title);
    await page.locator("#submit").click();
    await expect(page.locator("#status")).toContainText("Chưa rõ", {
      timeout: 12000,
    });
    await expect(page.locator("#title")).toHaveValue(title);
    await expect(page.locator("#submit")).toBeDisabled();
    await page.screenshot({
      path: test.info().outputPath(`post-timeout-${info.project.name}.png`),
    });
    await page.locator("#reconcile").click();
    await expect(page.locator("#status")).toContainText("Đã lưu phiếu");
    await expect(
      page.locator("#tickets li").filter({ hasText: title }),
    ).toHaveCount(1);
    await expect(page.locator("#submit")).toBeEnabled();
  } finally {
    release();
  }
});

test("initial session deadline releases sign-in without stale state", async ({
  page,
  origin,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/me", async (route) => {
    await gate;
    await route
      .fulfill({
        status: 401,
        contentType: "application/json",
        body: '{"error":"UNAUTHENTICATED"}',
      })
      .catch(() => {});
  });
  try {
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await expect(page.locator("#signin")).toBeDisabled();
    await expect(page.locator("#signin")).toBeEnabled({ timeout: 12000 });
    await expect(page.locator("#status")).toContainText("Chưa hoàn tất");
    await page.locator("#signin").click();
    await expect(page.locator("#workspace")).toBeVisible();
  } finally {
    release();
  }
});
