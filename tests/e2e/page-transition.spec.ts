import { test, expect } from "@playwright/test";
test("content transitions with stable shell and reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.locator(".site-header");
  await expect(header).toBeVisible();
  const before = await header.boundingBox();
  const originalHeader = await header.elementHandle();
  const navigation = page.getByRole("navigation", { name: "Product navigation" });
  await navigation.locator(".roadmap-nav > summary").click();
  await navigation.getByRole("link", { name: "DSA", exact: true }).click();
  await expect(page).toHaveURL(/\/roadmaps\/dsa$/);
  const content = page.locator(".page-transition");
  await expect(content).toBeVisible();
  await expect(content).toHaveCSS("animation-name", "page-enter");
  await expect(content).toHaveCSS("animation-duration", "0.15s");
  expect(
    await header.evaluate(
      (node, previous) => node === previous,
      originalHeader,
    ),
  ).toBe(true);
  expect((await header.boundingBox())!.width).toBe(before!.width);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(content).toHaveCSS("animation-name", "none");
});

// Slow first-load modules must never replace the account tab strip.
test("cold and rapid account navigation keeps tabs, focus, history and reduced motion", async ({
  page,
  context,
  browserName,
}) => {
  const fs = await import("node:fs/promises");
  const evidence =
    "docs/evidence/profile-progress-v1-navigation-" + browserName;
  await page.addInitScript(() => {
    localStorage.setItem("satsuniccode.locale", "en");
    localStorage.setItem("satsuniccode.theme", "light");
    (window as any).__ppPerf = { shifts: [], tasks: [] };
    for (const type of ["layout-shift", "longtask"]) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as any[]) {
          if (type === "layout-shift")
            (window as any).__ppPerf.shifts.push({
              value: e.value,
              input: e.hadRecentInput,
            });
          else (window as any).__ppPerf.tasks.push(e.duration);
        }
      }).observe({ type, buffered: true });
    }
  });
  if (browserName === "chromium") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.goto("/progress");
  await expect(
    page.getByRole("heading", { name: "Save your progress" }),
  ).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Account pages" });
  const original = await tabs.elementHandle();
  const baseline = await tabs.boundingBox();
  let release!: () => void;
  const delay = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/src/features/Account.tsx*", async (route) => {
    await delay;
    await route.continue();
  });
  await tabs.getByRole("link", { name: "Profile", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/account$/);
  // React Router keeps the previous resolved content during a suspended transition.
  // The shared navigation must remain usable; the outer shell must not fall back.
  await expect(page.locator("#main > p[role=status]")).toHaveCount(0);
  await expect(tabs).toBeVisible();
  expect(
    await tabs.evaluate((node, previous) => node === previous, original),
  ).toBe(true);
  expect((await tabs.boundingBox())!.y).toBe(baseline!.y);
  release();
  await expect(
    page.getByRole("heading", { name: "Your profile", exact: true }),
  ).toBeVisible();
  await page.unroute("**/src/features/Account.tsx*");
  await expect(
    tabs.getByRole("link", { name: "Profile", exact: true }),
  ).toBeFocused();
  const positions: number[] = [],
    timings: number[] = [];
  for (const label of [
    "Progress",
    "Saved problems",
    "Submissions",
    "Settings",
    "Profile",
    "Progress",
  ]) {
    const start = performance.now();
    await tabs.getByRole("link", { name: label, exact: true }).click();
    await expect(
      tabs.getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    positions.push((await tabs.boundingBox())!.y);
    timings.push(performance.now() - start);
    expect(
      await tabs.evaluate((node, previous) => node === previous, original),
    ).toBe(true);
    await expect(page.locator(".learner-content")).toHaveCSS(
      "transform",
      "none",
    );
  }
  expect(new Set(positions).size).toBe(1);
  // Dispatch successive real link clicks within a frame; only the final route may remain.
  await tabs.evaluate((nav) => {
    for (const path of [
      "/account",
      "/account/saved",
      "/settings",
      "/account/submissions",
      "/progress",
    ]) {
      (nav.querySelector(`a[href="${path}"]`) as HTMLAnchorElement).click();
    }
  });
  await expect(page).toHaveURL(/\/progress$/);
  await expect(
    page.getByRole("heading", { name: "Save your progress" }),
  ).toBeVisible();
  await expect(page.locator(".learner-content")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator(".learner-content")).toHaveCSS("opacity", "1");
  // Consecutive router transitions may coalesce; test deterministic history separately.
  await tabs.getByRole("link", { name: "Submissions", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/submissions$/);
  await tabs.getByRole("link", { name: "Progress", exact: true }).click();
  await expect(page).toHaveURL(/\/progress$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/account\/submissions$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/progress$/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".learner-content")).toHaveCSS(
    "animation-name",
    "none",
  );
  await page
    .getByRole("button", { name: "Continue with Google", exact: true })
    .click();
  await expect(page.locator(".satsunic-toast")).toContainText(
    "Google sign-in is unavailable in this environment.",
  );
  await expect(page).toHaveURL(/\/progress$/);
  const metrics = await page.evaluate(() => (window as any).__ppPerf);
  await fs.writeFile(
    evidence + ".json",
    JSON.stringify(
      {
        browserName,
        cpuThrottle: browserName === "chromium" ? 4 : 1,
        baseline: baseline!.y,
        positions,
        timingsMs: timings,
        ...metrics,
        limitations:
          "Local headless browser; click timings include test automation overhead; no physical-device frame-rate guarantee.",
      },
      null,
      2,
    ),
  );
});
