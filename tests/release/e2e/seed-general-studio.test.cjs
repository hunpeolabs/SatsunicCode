const {test} = require('node:test'), assert = require('node:assert/strict');
const {assertEnvironment, template} = require('./seed-general-studio.cjs');
const {createAllocation} = require('./runtime.cjs');
const fs = require('node:fs');
test('Studio seed requires its exact owned demo allocation and local endpoints', () => {
  const allocation = createAllocation('lane');
  const env = {GCLOUD_PROJECT:'demo-satsuniccode', FEEDCODE_E2E_LANE:'general-studio',
    FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080', FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099', FEEDCODE_E2E_ALLOCATION:allocation};
  try {
    assertEnvironment(env);
    assertEnvironment({...env,FEEDCODE_E2E_LANE:"general-studio-identity"});
    for (const field of Object.keys(env)) assert.throws(()=>assertEnvironment({...env,[field]:'unapproved'}));
    assert.throws(()=>assertEnvironment({}));
  } finally { fs.rmSync(allocation,{recursive:true,force:true}); }
});
test('Studio template passes the actual publication parser with synthetic mapped criteria', () => {
  const publication = template();
  assert.equal(publication.input.kind,'project');
  assert.equal(publication.input.project.outcomes[0].requiredCriteria[0], publication.input.project.criteria[0].id);
  assert.equal(publication.input.project.repository,'');
});
