import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "studio-hardening.spec.ts",
  workers: 1,
  timeout: 180000,
  expect: { timeout: 30000 },
  use: {
    baseURL: "http://127.0.0.1:5173",
    headless: true,
    screenshot: "only-on-failure",
  },
  outputDir: "/private/tmp/studio-browser-results",
  reporter: [
    ["list"],
    ["json", { outputFile: "/private/tmp/studio-browser-results.json" }],
  ],
});
