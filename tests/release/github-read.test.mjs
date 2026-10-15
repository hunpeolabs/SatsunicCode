import test from 'node:test';
import assert from 'node:assert/strict';
import { githubRead } from '../../scripts/release/github-read.mjs';
import { safeCode } from '../../scripts/release/core.mjs';
test('GitHub reads preserve bounded invocation and binary result', async () => {
 const bytes=Buffer.from('archive');
 const result=await githubRead('repos/x/y/actions/artifacts/1/zip','PROOF_ARCHIVE',{encoding:'buffer',maxBuffer:4194304},async (command,args,options)=>{
 assert.equal(command,'gh'); assert.deepEqual(args,['api','repos/x/y/actions/artifacts/1/zip']); assert.equal(options.encoding,'buffer'); assert.equal(options.timeout,30000); return {stdout:bytes};
 }); assert.equal(result.stdout,bytes);
});
test('GitHub errors expose only fixed phase and HTTP code without retry', async () => {
 for (const phase of ['ACTOR_PERMISSION','QUALITY_JOBS','PROOF_RUN','PROOF_ARTIFACT','PROOF_ARCHIVE']) {
 let calls=0; await assert.rejects(githubRead('private',phase,{},async()=>{calls++;throw {stderr:'gh: private token SECRET (HTTP 403)',message:'SECRET',code:1};}),e=>{assert.equal(e.message,`GITHUB_${phase}_FAILED_403`);assert.equal(safeCode(e),e.message);return true;});assert.equal(calls,1);
 }
});
test('Timeout malformed and nonstring errors remain redacted', async () => {
 for (const error of [new Error('SECRET'),{stderr:Buffer.from('(HTTP 403) SECRET')},{stderr:'HTTP SECRET 403'},{stderr:'(HTTP 999) SECRET'},null]) {
 await assert.rejects(githubRead('private','QUALITY_JOBS',{},async()=>{throw error;}),{message:'GITHUB_QUALITY_JOBS_FAILED_UNKNOWN'});
 }
});
test('Unknown phase denied before executing', async () => {
 let calls=0;await assert.rejects(githubRead('private','SECRET',{},async()=>{calls++;}),{message:'GITHUB_READ_PHASE_INVALID'});assert.equal(calls,0);
});
test('Only approved proof jobs gain the required Actions read permission', async () => {
 const {readFile}=await import('node:fs/promises');const {parse}=await import('yaml');
 const workflow=parse(await readFile(new URL('../../.github/workflows/release.yml',import.meta.url),'utf8'));
 for(const id of ['bootstrap-qualification','production']) assert.deepEqual(workflow.jobs[id].permissions,{'contents':'read','actions':'read','id-token':'write','attestations':'write'});
 assert.equal(workflow.permissions.actions,undefined);
});
