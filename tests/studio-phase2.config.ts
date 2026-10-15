import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: [
      "tests/integration/studio-phase2.test.ts",
      "tests/integration/community.test.ts",
    ],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
