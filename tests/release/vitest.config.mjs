import { defineConfig, mergeConfig } from "vitest/config";
import original from "../../vitest.config.ts";
import path from "node:path";
import os from "node:os";

// Preserve existing test selection; give Linux CI a runner-local writable cache.
export default mergeConfig(
  original,
  defineConfig({ cacheDir: path.join(os.tmpdir(), "satsuniccode-ci-vitest") }),
);
