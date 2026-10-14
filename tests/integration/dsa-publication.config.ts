import { defineConfig } from "vitest/config";
export default defineConfig({
  cacheDir: "/private/tmp/dsa-publication-backend-checks/integration-cache",
  test: { include: ["tests/integration/dsa-publication.test.ts"], fileParallelism: false, testTimeout: 30000, hookTimeout: 30000 },
});
