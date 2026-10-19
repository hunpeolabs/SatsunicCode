const path = require("node:path");
const { repo, assertAllocation, PROCESS_TIMEOUT_MS } = require("./runtime.cjs");
const { getLane } = require("./inventory.cjs");
const name = process.env.FEEDCODE_E2E_LANE,
  browser = process.env.FEEDCODE_E2E_BROWSER;
const lane = getLane(name, browser),
  allocation = assertAllocation(process.env.FEEDCODE_E2E_ALLOCATION, "lane");
const studioSegment = process.env.FEEDCODE_E2E_STUDIO_SEGMENT;
const remainingBrowser = Number(process.env.FEEDCODE_E2E_BROWSER_BUDGET_MS);
if (
  studioSegment &&
  (!require("./studio-segments.cjs").isStudioLane(name) ||
    !require("./studio-segments.cjs").LANES[name].groups.includes(
      studioSegment,
    ) ||
    !Number.isSafeInteger(remainingBrowser) ||
    remainingBrowser < 1 ||
    remainingBrowser > 540000)
)
  throw Error("INVALID_STUDIO_BROWSER_BUDGET");
module.exports = {
  testDir: path.join(repo, "tests/e2e"),
  testMatch: lane.specs,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: true,
  // Leave one minute for reporter flush before the process owner deadline.
  globalTimeout: studioSegment ? remainingBrowser : PROCESS_TIMEOUT_MS - 60000,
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
  outputDir: studioSegment
    ? path.join(
        allocation,
        "studio-segments",
        studioSegment,
        "playwright-output",
      )
    : path.join(allocation, "playwright-output"),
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
