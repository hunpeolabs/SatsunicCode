const path = require('node:path');
const {repo, assertAllocation} = require('./runtime.cjs');
const {blankStudioInput, parseStudioPublication} = require(path.join(repo, 'functions/lib/packages/domain/src/studio.js'));
const {emptyProject} = require(path.join(repo, 'functions/lib/packages/domain/src/studio-projects.js'));

function assertEnvironment(env) {
  if (env.GCLOUD_PROJECT !== 'demo-satsuniccode' || !require('./studio-segments.cjs').isStudioLane(env.FEEDCODE_E2E_LANE) ||
      env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099')
    throw Error('OWNED_STUDIO_DEMO_ENV_REQUIRED');
  assertAllocation(env.FEEDCODE_E2E_ALLOCATION, 'lane');
}
function template() {
  const id = 'owned-studio-project-template';
  return parseStudioPublication({id, revision:1, publishedAtMs:Date.now(), dependencies:[], input:{
    ...blankStudioInput('project'), slug:id, title:'Owned synthetic project',
    outcome:'Verify local project workflows', body:'Inert localhost fixture for the owned Studio E2E lane.',
    rights:'Authored synthetic test content; no external source or learner work.',
    project:{...emptyProject(), environment:'Owned demo emulators only',
      milestones:[{id:'m1',title:'Fixture milestone',instructions:'Use synthetic data'}],
      criteria:[{id:'c1',title:'Fixture criterion',description:'Check the local result'}],
      outcomes:[{id:'o1',milestoneId:'m1',skill:'testing',requiredCriteria:['c1'],requiresArtifact:false}]},
  }}, `${id}--1`);
}
async function main() {
  assertEnvironment(process.env);
  const {initializeApp, deleteApp} = require('firebase-admin/app');
  const {getFirestore} = require('firebase-admin/firestore');
  const app = initializeApp({projectId:'demo-satsuniccode'}, 'owned-studio-project-seed');
  try {
    const publication = template();
    // Fresh named fixture only. Never overwrite an existing publication.
    await getFirestore(app).doc(`publicStudioVersions/${publication.id}--1`).create(publication);
    process.stdout.write('Owned synthetic Studio project template created.\n');
  } finally { await deleteApp(app); }
}
if (require.main === module) main().catch(() => { process.stderr.write('OWNED_STUDIO_SEED_FAILED\n'); process.exitCode=1; });
module.exports = {assertEnvironment, template};
