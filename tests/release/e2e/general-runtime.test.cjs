const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {Config} = require('firebase-tools/lib/config');
const {GENERAL_LANES, snapshotGeneralRuntime, verifyGeneralRuntime} = require('./general-runtime.cjs');
const {inventory, validateInventory} = require('./inventory.cjs');
const {portsFor} = require('./run-lane.cjs');
test('general groups keep every existing spec on Chromium and own the same isolated ports', () => {
  validateInventory();
  const allSpecs = GENERAL_LANES.flatMap((n) => inventory.lanes[n].specs);
  assert.equal(new Set(allSpecs).size, allSpecs.length);
  assert.deepEqual([...allSpecs].sort(), [
    "account-settings-refresh.spec.ts",
    "account-v10.spec.ts",
    "ai-builder-v3.spec.ts",
    "ai-builder.spec.ts",
    "analytics.spec.ts",
    "assistant-adaptation.spec.ts",
    "assistant-routes.spec.ts",
    "community.spec.ts",
    "dsa-hardening.spec.ts",
    "dsa-selector.spec.ts",
    "feedcode-brand.spec.ts",
    "google-one-tap-configured.spec.ts",
    "graph-gestures.spec.ts",
    "learning.spec.ts",
    "loading-region.spec.ts",
    "mobile-navigation.spec.ts",
    "page-transition.spec.ts",
    "profile.spec.ts",
    "progress.spec.ts",
    "recaptcha.spec.ts",
    "shared-layout.spec.ts",
    "sidebar-outside.spec.ts",
    "studio-hardening.spec.ts",
    "studio-identity.spec.ts",
    "toast-parity.spec.ts",
    "workspace-controls.spec.ts",
    "workspace-session.spec.ts",
    "workspace.spec.ts",
  ]);
  for (const spec of ["community.spec.ts", "feedcode-brand.spec.ts"])
    assert.deepEqual(
      GENERAL_LANES.filter((n) => inventory.lanes[n].specs.includes(spec)),
      ["general-workspace"],
    );
  for (const spec of ["recaptcha.spec.ts"])
    assert.deepEqual(
      GENERAL_LANES.filter((n) => inventory.lanes[n].specs.includes(spec)),
      ["general"],
    );
  // Keep authenticated draft/progress journeys with the account fixture group.
  assert.deepEqual(
    GENERAL_LANES.filter((n) => inventory.lanes[n].specs.includes("shared-layout.spec.ts")),
    ["general-account"],
  );
  assert.deepEqual(
    GENERAL_LANES.filter((n) => inventory.lanes[n].specs.includes("learning.spec.ts")),
    ["general-learning"],
  );
  for(const name of GENERAL_LANES) {
    assert.deepEqual(inventory.lanes[name].browsers,['chromium']);
    assert.deepEqual(portsFor(name),portsFor('general'));
  }
});
test('Firebase resolves copied source inside its config root; env files are not copied; byte drift fails', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'general-source-test-'));
  const repo = path.join(root,'repo'), target = path.join(root,'runtime');
  fs.mkdirSync(path.join(repo,'functions/lib/functions/src'),{recursive:true});
  fs.mkdirSync(path.join(repo,'node_modules'));fs.mkdirSync(target);
  const files = ['functions/lib/functions/src/index.js','functions/package.json','functions/package-lock.json',
    'firestore.rules','firestore.indexes.json','database.rules.json','storage.rules'];
  try {
    for(const file of files) fs.writeFileSync(path.join(repo,file),'{}');
    fs.writeFileSync(path.join(repo,'functions/.env.production'),'OWNED_INERT_SENTINEL');
    const config = {functions:[{source:'functions'}]}, proof = snapshotGeneralRuntime(repo,target,config);
    const firebase = new Config(config,{projectDir:target});
    assert.equal(firebase.path(config.functions[0].source),path.join(target,'functions'));
    assert.ok(fs.existsSync(firebase.path('functions/lib/functions/src/index.js')));
    assert.equal(fs.existsSync(path.join(target,'functions/.env.production')),false);
    verifyGeneralRuntime(target,proof);
    fs.writeFileSync(path.join(target,'functions/lib/extra.js'),'{}');
    assert.throws(()=>verifyGeneralRuntime(target,proof),/SOURCE_CHANGED/);
    fs.unlinkSync(path.join(target,'functions/lib/extra.js'));
    fs.writeFileSync(path.join(target,files[0]),'changed');
    assert.throws(()=>verifyGeneralRuntime(target,proof),/SOURCE_CHANGED/);
    assert.throws(()=>verifyGeneralRuntime(target,{...proof,files:{...proof.files,'../escape.js':'a'.repeat(64)}}));
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
});
