import test from "node:test";
import strict from "node:assert/strict";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { BUILD_SERVICE_ACCOUNT } from "../../scripts/release/runtime.mjs";
const require = createRequire(import.meta.url);
const adapter = require("../../scripts/release/firebase-build-identity.cjs");
test("build adapter preserves config and rejects cross-project/runtime/identity overrides", () => {
  const original = {
    name: "projects/satsuniccode/locations/us-central1/functions/test",
    buildConfig: {
      runtime: "nodejs22",
      entryPoint: "test",
      source: { fixture: true },
    },
    serviceConfig: { fixture: true },
  };
  const bound = adapter.bindBuildIdentity(original);
  strict.equal(bound.buildConfig.serviceAccount, BUILD_SERVICE_ACCOUNT);
  strict.deepEqual(bound.buildConfig.source, original.buildConfig.source);
  strict.deepEqual(bound.serviceConfig, original.serviceConfig);
  strict.equal(original.buildConfig.serviceAccount, undefined);
  strict.throws(
    () =>
      adapter.bindBuildIdentity({
        ...original,
        name: original.name.replace("satsuniccode", "other"),
      }),
    /UNTRUSTED/,
  );
  strict.throws(
    () =>
      adapter.bindBuildIdentity({
        ...original,
        buildConfig: { runtime: "python312" },
      }),
    /UNTRUSTED/,
  );
  strict.throws(
    () =>
      adapter.bindBuildIdentity({
        ...original,
        buildConfig: { ...original.buildConfig, serviceAccount: "editor" },
      }),
    /UNREVIEWED/,
  );
});
test("Node preload injects dedicated build identity into real pinned CLI serializer", () => {
  const preload = path.resolve("scripts/release/firebase-build-identity.cjs");
  const source = `const api=require('firebase-tools/lib/gcp/cloudfunctionsv2.js');
  const f=api.functionFromEndpoint({project:'satsuniccode',region:'us-central1',id:'test',entryPoint:'test',runtime:'nodejs22',platform:'gcfv2',httpsTrigger:{}});
  process.stdout.write(JSON.stringify({builder:f.buildConfig.serviceAccount,name:f.name}));`;
  const result = JSON.parse(
    execFileSync(process.execPath, ["--require", preload, "-e", source], {
      encoding: "utf8",
      timeout: 10000,
    }),
  );
  strict.equal(result.builder, BUILD_SERVICE_ACCOUNT);
  strict.equal(
    result.name,
    "projects/satsuniccode/locations/us-central1/functions/test",
  );
});
