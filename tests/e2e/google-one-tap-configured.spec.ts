import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const configuredOrigin = process.env.GOOGLE_TEST_ORIGIN;
test(configuredOrigin
  ? "configured origin loads real GIS; no OAuth success claim"
  : "local Google adapter loads once; no OAuth success claim", async ({
  page,
}) => {
  const origin = configuredOrigin ?? "http://127.0.0.1:5173";
  expect(new URL(origin).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  if (origin === "http://localhost:5173") {
    await page.goto("http://127.0.0.1:5173/settings?local=1");
    await expect(page).toHaveURL("http://localhost:5173/settings?local=1");
  }
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (!configuredOrigin) {
    // Exercise the real script loader with a deterministic provider fixture.
    // No credential callback or Firebase sign-in is invoked by this fixture.
    await page.route("https://accounts.google.com/gsi/client", (route) => route.fulfill({
      contentType: "application/javascript",
      body: `window.__gisFixture = {initializations: [], prompts: 0};
        window.google = {accounts: {id: {
          initialize: o => window.__gisFixture.initializations.push(o.client_id),
          prompt: () => window.__gisFixture.prompts++,
          cancel: () => {}, disableAutoSelect: () => {}
        }}};`,
    }));
  }
  const gis = page.waitForResponse(
    (r) => r.url() === "https://accounts.google.com/gsi/client",
  );
  await page.goto(`${origin}/`);
  if (!configuredOrigin) {
    await expect(page.locator('script[src="https://accounts.google.com/gsi/client"]')).toHaveCount(0);
    await page.evaluate(async () => {
      const adapter = await import(/* @vite-ignore */ String("/src/google-one-tap.ts"));
      const syntheticAuth = { app: { options: { projectId: "satsuniccode" } }, emulatorConfig: null };
      const stop = await adapter.startGoogleOneTap(syntheticAuth, "295420145391-local-fixture.apps.googleusercontent.com", () => {
        throw Error("Unexpected fixture adapter error");
      });
      stop();
    });
    expect(await page.evaluate(() => (window as any).__gisFixture)).toEqual({
      initializations: ["295420145391-local-fixture.apps.googleusercontent.com"], prompts: 1,
    });
  }
  expect((await gis).status()).toBe(200);
  await expect(
    page.locator('script[src="https://accounts.google.com/gsi/client"]'),
  ).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toHaveCount(0);
  const navigation = page.locator(".primary-nav");
  await navigation.locator(".roadmap-nav > summary").click();
  await navigation.getByRole("link", { name: "DSA", exact: true }).click();
  await expect(
    page.locator('script[src="https://accounts.google.com/gsi/client"]'),
  ).toHaveCount(1);
  await page.goto(`${origin}/settings`);
  await expect(
    page.getByRole("heading", { name: "Settings", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("GOOGLE CONFIGURATION REQUIRED"),
  ).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Show Google prompt again" }),
  ).toHaveCount(0);
  await expect(
    page.locator("input[type=email],input[type=password]"),
  ).toHaveCount(0);
  await expect(
    page.getByText("Signed in to your learning account."),
  ).not.toBeVisible();
  expect(errors).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: "docs/evidence/google-one-tap-entry-v10.png",
    fullPage: true,
  });
});
