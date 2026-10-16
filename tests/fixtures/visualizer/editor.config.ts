import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testMatch: "workspace-editor-experience.spec.ts",
  outputDir: "/private/tmp/dsa-editor-v4/results",
});
