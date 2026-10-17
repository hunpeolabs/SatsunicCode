const path = require("node:path");
const { repo, assertAllocation, PROCESS_TIMEOUT_MS } = require("./runtime.cjs");
const { getLane } = require("./inventory.cjs");
const name = process.env.FEEDCODE_E2E_LANE,
  browser = process.env.FEEDCODE_E2E_BROWSER;
const lane = getLane(name, browser),
  allocation = assertAllocation(process.env.FEEDCODE_E2E_ALLOCATION, "lane");
module.exports = {
  testDir: path.join(repo, "tests/e2e"),
  testMatch: lane.specs,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: true,
  // Leave one minute for reporter flush before the process owner deadline.
  globalTimeout: PROCESS_TIMEOUT_MS - 60000,
  timeout: 180000,
  expect: { timeout: 45000 },
  use: {
    baseURL:
      name === "projects-data"
        ? "http://127.0.0.1:5344"
        : "http://127.0.0.1:5173",
    headless: true,
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: browser, use: { browserName: browser } }],
  outputDir: path.join(allocation, "playwright-output"),
  reporter: [
    ["list"],
    [
      "json",
      {
        outputFile: path.join(
          allocation,
          process.env.FEEDCODE_E2E_DISCOVERY === "1"
            ? "discovery.json"
            : "results.json",
        ),
      },
    ],
  ],
};
