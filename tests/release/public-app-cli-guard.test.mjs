import test from "node:test";
import strict from "node:assert/strict";
import { createRequire } from "node:module";
import { runtimeContractFor } from "../../scripts/release/runtime.mjs";
const require = createRequire(import.meta.url),
  {
    validatePublicPlan,
    verifyExistingInvoker,
  } = require("../../scripts/release/public-app-cli-guard.cjs");
function fixture() {
  const ids = [
    "dispatchDsaExecutionV1",
    "recoverDsaExecutionsV1",
    ...Array.from({ length: 74 }, (_, i) => `handler${i}`),
  ];
  return {
    m: { functions: ids.map((id) => ({ id })) },
    plan: {
      regionalChangesets: {
        us: {
          endpointsToCreate: [],
          endpointsToDelete: [],
          endpointsToSkip: [],
          endpointsToUpdate: ids.map((id) => ({
            endpoint: {
              id,
              project: "satsuniccode",
              region: "us-central1",
              serviceAccount: runtimeContractFor(id).serviceAccount,
            },
          })),
        },
      },
    },
  };
}
test("exact 76 update-only plan passes, creates/deletes/recreates/skips/identity drift fail before writes", () => {
  const { m, plan } = fixture();
  strict.equal(validatePublicPlan(plan, m), plan);
  for (const change of [
    (p) => p.regionalChangesets.us.endpointsToCreate.push({}),
    (p) => p.regionalChangesets.us.endpointsToDelete.push({}),
    (p) => p.regionalChangesets.us.endpointsToSkip.push({}),
    (p) => p.regionalChangesets.us.endpointsToUpdate.pop(),
    (p) =>
      (p.regionalChangesets.us.endpointsToUpdate[0].deleteAndRecreate = true),
    (p) =>
      (p.regionalChangesets.us.endpointsToUpdate[0].endpoint.serviceAccount =
        "other"),
    (p) => (p.rolesToRemove = ["role"]),
  ]) {
    const p = structuredClone(plan);
    change(p);
    strict.throws(() => validatePublicPlan(p, m));
  }
});
test("existing public and worker invokers are GET-only; mismatch never writes or widens", async () => {
  for (const [id, invoker, members] of [
    ["handler", ["public"], ["allUsers"]],
    [
      "recoverdsaexecutionsv1",
      ["release-runner-runtime@satsuniccode.iam.gserviceaccount.com"],
      [
        "serviceAccount:release-runner-runtime@satsuniccode.iam.gserviceaccount.com",
      ],
    ],
  ]) {
    let reads = 0;
    const read = async () => {
      reads++;
      return {
        etag: "e",
        version: 3,
        bindings: [{ role: "roles/run.invoker", members }],
      };
    };
    strict.deepEqual(
      await verifyExistingInvoker(
        "satsuniccode",
        `projects/satsuniccode/locations/us-central1/services/${id}`,
        invoker,
        read,
      ),
      { readOnly: true },
    );
    strict.equal(reads, 1);
    await strict.rejects(
      verifyExistingInvoker(
        "satsuniccode",
        `projects/satsuniccode/locations/us-central1/services/${id}`,
        invoker,
        async () => ({ etag: "e", bindings: [] }),
      ),
      /NO_WRITE/,
    );
  }
  let reads = 0;
  await strict.rejects(
    verifyExistingInvoker("other", "other", ["public"], async () => reads++),
  );
  strict.equal(reads, 0);
  await strict.rejects(
    verifyExistingInvoker(
      "satsuniccode",
      "projects/satsuniccode/locations/us-central1/services/dispatchdsaexecutionv1",
      ["public"],
      async () => reads++,
    ),
    /DECLARATION/,
  );
  strict.equal(reads, 0);
});
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { syntheticCandidate } from "./fixtures.mjs";
import { payloadDigest } from "../../scripts/release/core.mjs";
test("actual pinned Node preload hooks real CLI plan, serializer and read-only invoker adapter without cloud access", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "public-cli-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const m = await syntheticCandidate(root),
    { m: inventory } = fixture();
  m.functions = inventory.functions.map(({ id }) => ({
    id,
    region: "us-central1",
    runtime: runtimeContractFor(id),
  }));
  m.payloadHash = payloadDigest(m);
  await writeFile(path.join(root, "manifest.json"), JSON.stringify(m));
  const code = `(async()=>{const run=require('firebase-tools/lib/gcp/run.js'),planner=require('firebase-tools/lib/deploy/functions/release/planner.js'),api=require('firebase-tools/lib/gcp/cloudfunctionsv2.js');
 const ids=JSON.parse(process.env.TEST_IDS),endpoints=Object.fromEntries(ids.map(id=>[id,{id,project:'satsuniccode',region:'us-central1',platform:'gcfv2',runtime:'nodejs22',entryPoint:id,serviceAccount:require('./scripts/release/runtime.mjs').runtimeContractFor(id).serviceAccount,httpsTrigger:{},hash:'new'}]));
 const backend={endpoints:{'us-central1':endpoints},environmentVariables:{}};
 const have={endpoints:{'us-central1':Object.fromEntries(Object.entries(endpoints).map(([id,e])=>[id,{...e,hash:'old',state:'ACTIVE'}]))},environmentVariables:{}};
 const plan=await planner.createDeploymentPlan({projectId:'satsuniccode',codebase:'default',wantBackend:backend,haveBackend:have});
 let denied=false;try{await run.setInvokerCreate('satsuniccode','service',['public']);}catch(e){denied=e.message==='PUBLIC_APP_INVOKER_CREATE_DENIED';}
 let gets=0;run.getIamPolicy=async()=>{gets++;return{etag:'e',bindings:[{role:'roles/run.invoker',members:['allUsers']}]};};
 const checked=await run.setInvokerUpdate('satsuniccode','projects/satsuniccode/locations/us-central1/services/handler',['public']);
 const f=api.functionFromEndpoint({project:'satsuniccode',region:'us-central1',id:'handler',entryPoint:'handler',runtime:'nodejs22',platform:'gcfv2',httpsTrigger:{},environmentVariables:{STUDIO_ENABLED:'true',LEARNER_PROGRESS_ENABLED:'true',LEARNER_PROGRESS_ACCESS_MODE:'public'}});
 process.stdout.write(JSON.stringify({updates:Object.values(plan.regionalChangesets).flatMap(g=>g.endpointsToUpdate).length,denied,gets,checked,env:f.serviceConfig.environmentVariables}));})().catch(e=>{process.stderr.write(e.message);process.exitCode=1;});`;
  const result = JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--require",
        path.resolve("scripts/release/firebase-build-identity.cjs"),
        "-e",
        code,
      ],
      {
        cwd: process.cwd(),
        encoding: "utf8",
        timeout: 10000,
        env: {
          ...process.env,
          RELEASE_STAGE: "release-public-app",
          RELEASE_DIR: root,
          GITHUB_SHA: m.revision,
          APPROVED_APPLICATION_PAYLOAD: m.payloadHash,
          TEST_IDS: JSON.stringify(inventory.functions.map((f) => f.id)),
        },
      },
    ),
  );
  strict.equal(result.updates, 76);
  strict.equal(result.denied, true);
  strict.equal(result.gets, 1);
  strict.deepEqual(result.checked, { readOnly: true });
  strict.deepEqual(result.env, {
    STUDIO_ENABLED: "false",
    LEARNER_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ACCESS_MODE: "closed",
    FUNCTION_REGION: "us-central1",
  });
});
