/* Uses the repository's installed Playwright and matching installed browsers. */
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const engine = process.argv[2],
  scope = process.argv[3] ?? "all";
assert.ok(["webkit", "firefox", "chromium"].includes(engine));
assert.ok(["all", "form", "hardening", "privacy"].includes(scope));
const pw = require("playwright"),
  root = path.resolve("docs/evidence/feedcode-growth-engagement-v2"),
  results = [];
(async () => {
  const browser = await pw[engine].launch({ headless: true });
  try {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage();
    page.setDefaultTimeout(30000);
    // Finish public-config reads and lazy preloads before replacing the page.
    // This avoids test-driven navigation aborts masquerading as app errors.
    const goto = page.goto.bind(page);
    page.goto = async (...args) => {
      await page.waitForLoadState("networkidle");
      const response = await goto(...args);
      await page.waitForLoadState("networkidle");
      return response;
    };
    await page.goto("http://127.0.0.1:6428/?lang=en", {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByRole("button", { name: "Turn off analytics", exact: true })
      .click();
    const scripts =
      scope === "privacy"
        ? [
            "growth-consent-browser.js",
            "growth-attribution-browser.js",
            "growth-permission-browser.js",
          ]
        : scope === "hardening"
          ? ["growth-form-hardening.js"]
          : scope === "form"
            ? ["growth-form-matrix.js"]
            : [
                "growth-form-matrix.js",
                "growth-real-feedback-flow.js",
                "growth-studio-browser.js",
                "growth-achievements-browser.js",
              ];
    for (const file of scripts) {
      const start = performance.now();
      const run = new Function(
        "return (" + fs.readFileSync(path.join(root, file), "utf8") + ")",
      )();
      console.log("START", engine, file);
      const result = await run(page);
      results.push({
        file,
        status: "PASS",
        durationMs: performance.now() - start,
        result,
      });
      console.log("PASS", engine, file);
    }
  } finally {
    await Promise.race([
      browser.close(),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
  }
})()
  .catch((e) => {
    results.push({ status: "FAIL", reason: e.message });
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() =>
    fs.writeFileSync(
      path.join(root, `${engine}-${scope}-browser-results.json`),
      JSON.stringify(
        {
          at: new Date().toISOString(),
          engine,
          library: require("playwright/package.json").version,
          environment:
            "real local Vite app + demo Firebase callables; synthetic users/data; scheduled reports invoked locally",
          results,
        },
        null,
        2,
      ),
    ),
  );
