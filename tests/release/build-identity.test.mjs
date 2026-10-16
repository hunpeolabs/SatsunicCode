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

test("pinned v1 serializer accepts only reviewed Auth generation and runtime", () => {
  const preload = path.resolve("scripts/release/firebase-build-identity.cjs");
  const source = `const assert=require('node:assert/strict');const api=require('firebase-tools/lib/gcp/cloudfunctions.js');
  const e={project:'satsuniccode',region:'us-central1',id:'observeGrowthDeletion',entryPoint:'observeGrowthDeletion',runtime:'nodejs22',platform:'gcfv1',serviceAccount:'release-runtime@satsuniccode.iam.gserviceaccount.com',minInstances:0,maxInstances:2,timeoutSeconds:60,eventTrigger:{eventType:'providers/firebase.auth/eventTypes/user.delete',eventFilters:{resource:'projects/satsuniccode'},retry:true}};
  const f=api.functionFromEndpoint(e,'https://synthetic.invalid/upload');
  assert.equal(f.buildServiceAccount,'${BUILD_SERVICE_ACCOUNT}');
  for(const patch of [{id:'other'},{maxInstances:20},{serviceAccount:'default'},{timeoutSeconds:120},{eventTrigger:{...e.eventTrigger,retry:false}}]) assert.throws(()=>api.functionFromEndpoint({...e,...patch}));
  process.stdout.write('PASS v1 serializer');`;
  strict.equal(
    execFileSync(process.execPath, ["--require", preload, "-e", source], {
      encoding: "utf8",
      timeout: 10000,
    }),
    "PASS v1 serializer",
  );
});

test("serializer rejects missing or rotated secret version before any deployment request", () => {
  const f = {
    buildConfig: { runtime: "nodejs22" },
    serviceConfig: {
      secretEnvironmentVariables: [
        {
          key: "FEEDCODE_GROWTH_CAPABILITY_KEY",
          secret: "FEEDCODE_GROWTH_CAPABILITY_KEY",
          projectId: "satsuniccode",
          version: "7",
        },
      ],
    },
  };
  strict.throws(() => adapter.bindSecretVersions(f), /SECRET_BINDING/);
  const unresolved = structuredClone(f);
  delete unresolved.serviceConfig.secretEnvironmentVariables[0].version;
  strict.throws(() => adapter.bindSecretVersions(unresolved), /SECRET_BINDING/);
  strict.throws(
    () =>
      adapter.bindSecretVersions(f, { FEEDCODE_GROWTH_CAPABILITY_KEY: "8" }),
    /SECRET_BINDING/,
  );
  strict.equal(
    adapter.bindSecretVersions(f, { FEEDCODE_GROWTH_CAPABILITY_KEY: "7" }),
    f,
  );
});
