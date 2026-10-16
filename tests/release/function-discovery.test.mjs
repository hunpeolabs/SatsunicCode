import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { compiledFunctionEndpoints } from "../../scripts/release/package.mjs";
test("Gen1 endpoint discovery binds only the exact project and restores ambient state", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "function-discovery-"));
  const saved = Object.fromEntries(
    ["GCLOUD_PROJECT", "GOOGLE_CLOUD_PROJECT"].map((k) => [k, process.env[k]]),
  );
  try {
    for (const k of Object.keys(saved)) delete process.env[k];
    await fs.mkdir(path.join(root, "functions/lib/functions/src"), {
      recursive: true,
    });
    await fs.writeFile(path.join(root, "package.json"), "{}");
    await fs.writeFile(
      path.join(root, "functions/lib/functions/src/index.js"),
      `module.exports={nonFunction:42,observeGrowthDeletion:{get __endpoint(){if(process.env.GCLOUD_PROJECT!=='satsuniccode')throw Error('PROJECT_REQUIRED');return {platform:'gcfv1',eventTrigger:{eventFilters:{resource:'projects/'+process.env.GCLOUD_PROJECT}}};}}};`,
    );
    assert.deepEqual(compiledFunctionEndpoints(root), [
      [
        "observeGrowthDeletion",
        {
          platform: "gcfv1",
          eventTrigger: { eventFilters: { resource: "projects/satsuniccode" } },
        },
      ],
    ]);
    assert.equal(process.env.GCLOUD_PROJECT, undefined);
    process.env.GCLOUD_PROJECT = "satsuniccode";
    compiledFunctionEndpoints(root);
    assert.equal(process.env.GCLOUD_PROJECT, "satsuniccode");
    for (const k of Object.keys(saved)) {
      process.env[k] = "other-project";
      assert.throws(() => compiledFunctionEndpoints(root), /PROJECT_MISMATCH/);
      delete process.env[k];
    }
    assert.throws(() => compiledFunctionEndpoints(path.join(root, "missing")));
    assert.equal(process.env.GCLOUD_PROJECT, undefined);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await fs.rm(root, { recursive: true, force: true });
  }
});
