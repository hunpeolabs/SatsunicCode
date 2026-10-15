import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { IMAGES, reconcile, validateManifest, readManifest } from '../../scripts/release/vcr-reconcile.mjs';
test('positive control failure prevents native query', async () => {
  const calls = [];
  const result = await reconcile({}, async ref => { calls.push(ref); throw Error('private body'); });
  assert.deepEqual(calls, [IMAGES.json]);
  assert.deepEqual(result, { json: { status: 'UNKNOWN' }, native: { status: 'NOT_RUN_POSITIVE_CONTROL_FAILED' } });
  assert.ok(!JSON.stringify(result).includes('private body'));
});
test('native read failure remains unknown after successful control', async () => {
  let calls = 0;
  const result = await reconcile({}, async () => { if (++calls === 2) throw Error('404'); return { status: 'EXACT_DIGEST_READ_VERIFIED' }; });
  assert.equal(calls, 2); assert.equal(result.native.status, 'UNKNOWN');
});
test('both reads use only fixed references and supplied private config', async () => {
  const calls = [];
  const result = await reconcile({ dockerConfig: '/private/owned', expiresAt: 123 }, async (...args) => {
    calls.push(args); return { status: 'EXACT_DIGEST_READ_VERIFIED' };
  });
  assert.deepEqual(calls, [[IMAGES.json, '/private/owned', 123], [IMAGES.native, '/private/owned', 123]]);
  assert.equal(Object.keys(result).length, 2);
});
test('unreviewed destinations and oversized or mismatched bytes fail closed', async () => {
  assert.throws(() => validateManifest(Buffer.from('{}'), IMAGES.json), /MANIFEST_DIGEST/);
  assert.throws(() => validateManifest(Buffer.alloc(1048577), IMAGES.json), /MANIFEST_BOUNDARY/);
  assert.throws(() => validateManifest(Buffer.from('{}'), 'evil.invalid/image'), /MANIFEST_BOUNDARY/);
  await assert.rejects(readManifest('evil.invalid/image', '/tmp/unused', Date.now()+60000), /READ_BOUNDARY/);
  await assert.rejects(readManifest(IMAGES.json, '/tmp/unused', Date.now()+44000), /READ_BOUNDARY/);
});
test('registry job is manual-only with no deploy/upload command and fixed permissions', async () => {
  const text = await readFile(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8');
  const job = parse(text).jobs.reconcile;
  assert.ok(job.if.includes("github.event_name == 'workflow_dispatch'"));
  assert.ok(job.if.includes("inputs.stage == 'reconcile-registry'"));
  assert.ok(job.if.includes("github.ref == 'refs/heads/main'"));
  assert.equal(job.environment, 'production');
  assert.deepEqual(job.permissions, { contents: 'read', 'id-token': 'write' });
  assert.equal(job.steps.find(step => step.uses?.startsWith('actions/checkout@')).with['persist-credentials'], false);
  assert.ok(!/firebase|docker push|gcloud|secrets\./.test(JSON.stringify(job)));
  assert.deepEqual(job.steps.filter(step => step.run).map(step => step.run), ['node scripts/release/vcr-reconcile.mjs']);
});

test('real entry writes strict JSON and fixed context code before credential IO', async () => {
 const {mkdtemp,rm}=await import('node:fs/promises'); const {tmpdir}=await import('node:os'); const {join}=await import('node:path');const {spawnSync}=await import('node:child_process');const {fileURLToPath}=await import('node:url');
 const cwd=await mkdtemp(join(tmpdir(),'vcr-entry-report-test-'));
 try{const run=spawnSync(process.execPath,[fileURLToPath(new URL('../../scripts/release/vcr-reconcile.mjs',import.meta.url))],{cwd,env:{PATH:process.env.PATH},encoding:'utf8'});assert.equal(run.status,1);const report=JSON.parse(await readFile(join(cwd,'vcr-reconciliation.json'),'utf8'));assert.equal(report.failureCode,'VCR_CONTEXT_DENIED');assert.equal(report.status,'AUTH_OPERATION_OR_CLEANUP_UNKNOWN');assert.equal(report.httpStatus,undefined);assert.equal(report.failureStage,undefined);}finally{await rm(cwd,{recursive:true,force:true});}
});
