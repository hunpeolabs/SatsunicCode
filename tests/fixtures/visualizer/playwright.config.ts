import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const root = fileURLToPath(new URL("../../../", import.meta.url));
process.env.VISUALIZER_APP_ORIGIN = "http://127.0.0.1:28861";
process.env.VISUALIZER_FIXTURE_PORT = "28862";
export default defineConfig({
  testDir: join(root, "tests/e2e"),
  testMatch: "live-algorithm-visualizer.spec.ts",
  timeout: 45000,
  expect: { timeout: 12000 },
  workers: 1,
  use: { headless: true, serviceWorkers: "block" },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  reporter: [["list"]],
  outputDir: "/private/tmp/feedcode-visualizer-browser-results",
  webServer: {
    // Serve a compiled snapshot so concurrent development/HMR cannot reset an acceptance test.
    command: `${join(root, "node_modules/node/bin/node")} ${join(root, "node_modules/vite/bin/vite.js")} build && ${join(root, "node_modules/node/bin/node")} ${join(root, "tests/fixtures/visualizer/serve-built.mjs")}`,
    cwd: join(root, "apps/web"),
    url: process.env.VISUALIZER_APP_ORIGIN,
    reuseExistingServer: false,
  },
});
