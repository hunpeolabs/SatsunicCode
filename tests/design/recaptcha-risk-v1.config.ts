import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";

// Isolated design proxy: no application runtime, emulator, provider or billing I/O.
export default defineConfig({
  testDir: ".",
  testMatch: "recaptcha-risk-v1.spec.ts",
  timeout: 45_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  // Bound browser demand on the workstation shared with other active tasks.
  workers: 1,
  retries: 0,
  outputDir: "/private/tmp/recaptcha-risk-v1-test-results",
  reporter: [
    ["line"],
    ["json", { outputFile: fileURLToPath(new URL("../../docs/evidence/recaptcha-risk-v1-hardening-tests.json", import.meta.url)) }],
  ],
  use: { baseURL: "http://127.0.0.1:4399", headless: true },
  webServer: {
    command: "python3 -m http.server 4399 --bind 127.0.0.1 --directory docs/design",
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    url: "http://127.0.0.1:4399/recaptcha-risk-v1.html",
    reuseExistingServer: false,
    timeout: 15_000,
    stdout: "ignore",
    stderr: "pipe",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
