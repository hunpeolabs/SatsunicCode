const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit, firefox } = require("playwright");
const engine = process.argv[2] ?? "chromium";
const results = [];
const evidence = "docs/evidence/feedcode-growth-engagement-v2";
const screenshots = "output/playwright/feedcode-growth-implementation";
const near = (a, b) => assert.ok(Math.abs(a - b) < 2, `${a} != ${b}`);
(async () => {
  const browser = await { chromium, webkit, firefox }[engine].launch({
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    // Let route preloads and public configuration reads finish before the
    // localization matrix replaces the document; aborted imports during a
    // test-driven reload are not representative of the panel interaction.
    const goto = page.goto.bind(page);
    page.goto = async (...args) => {
      await page.waitForLoadState("networkidle");
      const response = await goto(...args);
      await page.waitForLoadState("networkidle");
      return response;
    };
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:6428/?lang=en", {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByRole("button", { name: "Turn off analytics", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Hide Ask Feedcode", exact: true })
      .click();
    const launch = () =>
      page.getByRole("button", { name: "Send feedback", exact: true });
    const dialog = page.getByRole("dialog");
    async function settled() {
      await page.evaluate(async () => {
        await Promise.all(
          document
            .querySelector("dialog")
            ?.getAnimations()
            .map((a) => a.finished.catch(() => {})) ?? [],
        );
      });
    }
    async function pauseNextMotion() {
      await page.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (...args) {
          const motion = animate.apply(this, args);
          if (this.id === "feedback-dialog") {
            motion.pause();
            Element.prototype.animate = animate;
          }
          return motion;
        };
      });
    }
    async function geometry(width, height) {
      await page.waitForFunction(() => {
        const panel = document.querySelector("dialog").getBoundingClientRect();
        const anchor = document
          .querySelector('button[aria-controls="feedback-dialog"]')
          .getBoundingClientRect();
        return Math.abs(anchor.top - panel.bottom - 12) < 2;
      });
      const boxes = await page.evaluate(() => {
        const d = document.querySelector("dialog"),
          b = document.querySelector('button[aria-controls="feedback-dialog"]');
        return {
          panel: d.getBoundingClientRect().toJSON(),
          anchor: b.getBoundingClientRect().toJSON(),
          scroll: d.scrollHeight,
          client: d.clientHeight,
        };
      });
      near(boxes.anchor.top - boxes.panel.bottom, 12);
      assert.ok(boxes.panel.left >= 11 && boxes.panel.top >= 11);
      assert.ok(
        boxes.panel.right <= width - 11 && boxes.panel.bottom <= height - 11,
      );
      near(
        boxes.panel.right,
        Math.max(12 + boxes.panel.width, boxes.anchor.right),
      );
      return boxes;
    }
    for (const [width, height] of [
      [1440, 1000],
      [390, 844],
      [320, 568],
      [667, 320],
    ]) {
      await page.setViewportSize({ width, height });
      await launch().click();
      await settled();
      const boxes = await geometry(width, height);
      await page
        .getByRole("textbox", { name: "Message", exact: true })
        .fill("Keep this feedback draft.");
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const axe = await page.evaluate(async () =>
        (
          await axe.run(document.querySelector("dialog"), {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map((x) => x.id),
      );
      assert.deepEqual(axe, []);
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press("Tab");
        assert.ok(
          await page.evaluate(
            () =>
              document
                .querySelector("dialog")
                .contains(document.activeElement) ||
              document.activeElement === document.body,
          ),
        );
      }
      await page.screenshot({
        path: `${screenshots}/anchor-${engine}-${width}x${height}.png`,
      });
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      assert.ok(await launch().evaluate((e) => document.activeElement === e));
      results.push({
        viewport: [width, height],
        boxes,
        axe,
        focus: true,
        keyboard: true,
      });
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    // Pause the real WAAPI animation at exact frames: origin and destination are physical boxes.
    await pauseNextMotion();
    await launch().evaluate((e) => {
      e.click();
    });
    const start = await page.evaluate(() => {
      const d = document.querySelector("dialog"),
        a = d.getAnimations()[0];
      if (!a) throw Error("Missing entrance animation");
      a.pause();
      a.currentTime = 0;
      return {
        box: d.getBoundingClientRect().toJSON(),
        anchor: document
          .querySelector('button[aria-controls="feedback-dialog"]')
          .getBoundingClientRect()
          .toJSON(),
        duration: a.effect.getTiming().duration,
      };
    });
    near(start.box.x, start.anchor.x);
    near(start.box.y, start.anchor.y);
    near(start.box.width, 48);
    near(start.box.height, 48);
    assert.equal(start.duration, 260);
    await page.evaluate(() => {
      const a = document.querySelector("dialog").getAnimations()[0];
      a.currentTime = 130;
    });
    const mid = await dialog.boundingBox();
    assert.ok(mid.width > 48 && mid.width <= 400);
    // Escape midway must reverse from the current frame, then clean up and return focus.
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert.ok(await launch().evaluate((e) => e === document.activeElement));
    await launch().click();
    await settled();
    assert.equal(
      await page
        .getByRole("textbox", { name: "Message", exact: true })
        .inputValue(),
      "Keep this feedback draft.",
    );
    await pauseNextMotion();
    await page
      .getByRole("button", { name: "Close", exact: true })
      .evaluate((e) => e.click());
    const exit = await page.evaluate(() => {
      const d = document.querySelector("dialog"),
        a = d.getAnimations()[0];
      a.pause();
      a.currentTime = 169.99;
      return {
        box: d.getBoundingClientRect().toJSON(),
        anchor: document
          .querySelector('button[aria-controls="feedback-dialog"]')
          .getBoundingClientRect()
          .toJSON(),
        duration: a.effect.getTiming().duration,
      };
    });
    near(exit.box.x, exit.anchor.x);
    near(exit.box.y, exit.anchor.y);
    near(exit.box.width, 48);
    assert.equal(exit.duration, 170);
    await page.evaluate(() =>
      document.querySelector("dialog").getAnimations()[0].play(),
    );
    await dialog.waitFor({ state: "detached" });
    results.push({
      motion: { start, mid, exit },
      interrupted: true,
      draftPreserved: true,
    });
    await launch().click();
    await settled();
    await page.setViewportSize({ width: 390, height: 844 });
    await geometry(390, 844);
    await page
      .getByRole("textbox", { name: "Message", exact: true })
      .evaluate((e) => (e.style.height = "360px"));
    await page.waitForTimeout(100);
    await geometry(390, 844);
    // A runtime preference change cancels nonessential motion, including a closing animation.
    await page
      .getByRole("button", { name: "Close", exact: true })
      .evaluate((e) => e.click());
    await page.emulateMedia({ reducedMotion: "reduce" });
    await dialog.waitFor({ state: "detached" });
    for (let i = 0; i < 3; i++) {
      await launch().click();
      assert.equal(await dialog.evaluate((e) => e.getAnimations().length), 0);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
    }
    results.push({
      resize: true,
      contentResize: true,
      liveReducedMotion: true,
      repeatedReducedMotion: true,
    });
    // Existing localized form regression on actual app, using its existing assertions.
    const matrix = new Function(
      "return (" +
        fs.readFileSync(path.join(evidence, "growth-form-matrix.js"), "utf8") +
        ")",
    )();
    results.push({ formMatrix: await matrix(page) });
    await launch().click();
    await dialog.evaluate((el) =>
      el
        .querySelectorAll("h2, label, select, textarea, button")
        .forEach((e) => {
          e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * 2}px`;
          e.style.lineHeight = "1.5";
        }),
    );
    await geometry(320, 900);
    assert.equal(
      await dialog.evaluate((el) => el.scrollWidth > el.clientWidth),
      false,
    );
    await page.getByRole("button", { name: "Later", exact: true }).click();
    await dialog.waitFor({ state: "detached" });
    results.push({ text200: true, scrolledClose: true });
    assert.deepEqual(errors, []);
    results.push({ uncaughtErrors: errors });
  } finally {
    await browser.close();
  }
})()
  .then(() => {
    console.log("PASS", engine);
  })
  .catch((e) => {
    results.push({ FAIL: e.stack });
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    fs.writeFileSync(
      path.join(evidence, `anchor-${engine}-results.json`),
      JSON.stringify(
        {
          at: new Date().toISOString(),
          environment:
            "Real local Vite app; no backend or provider qualification in this UI test",
          engine,
          results,
        },
        null,
        2,
      ),
    );
  });
