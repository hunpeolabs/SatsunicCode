import {createHash,randomUUID} from 'node:crypto';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {describe,it,expect} from 'vitest';
import {qualificationFixtureManifest,resolveQualificationFixture,qualificationFixturePurpose,evaluateQualificationFixture} from '../../functions/src/execution/vercel-qualification-fixtures';
import {qualificationFixtureRunPacketSchema} from '../../functions/src/execution/vercel-qualification-entry';
import {vercelRunnerProfileSchema,vercelRunnerProfileHash} from '../../functions/src/execution/vercel-identity';
const h='a'.repeat(64),hash=(b:string|Buffer)=>createHash('sha256').update(b).digest('hex');
const profile=vercelRunnerProfileSchema.parse({format:'vercel-runner-profile-v2',target:{provider:'vercel-sandbox',firebaseProject:'satsuniccode',teamId:'team_inert',projectId:'prj_inert'},sdkVersion:'3.8.0',
 imageReference:'owned/image@sha256:'+h,imageDigest:h,entrypointHash:h,harnessHash:h,protocolHash:h,resourceProfileHash:h,startProtocolHash:h,
 region:'sin1',vcpus:2,persistent:false,networkPolicy:'deny-all',ports:[],mounts:[],sessionTimeoutMs:60000,memoryEnforcementRevision:h,
 resourceModel:'whole-vm-v1',providerMemoryMb:4096,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false});
function packet(){const f=resolveQualificationFixture('python-correct',1);return {format:'feedcode-vercel-qualification-fixture-run-v1',id:randomUUID(),
 fixtureId:f.id,fixtureVersion:f.version,expectedFixtureHash:f.fixtureHash,amountMicroUsd:100000,profile,expectedProfileHash:vercelRunnerProfileHash(profile),
 expectedSdkPinHash:h,budgetAuthorityRevision:h,credentialScopeEvidenceHash:h,sourceSealHash:h};}
function envelope(id:string,version:number,text:string,inputDigest?:string,code=0){
 const f=resolveQualificationFixture(id,version),bytes=Buffer.from(text),frame=Buffer.alloc(24+bytes.length);
 frame.write('DSAJ0001');frame.writeUInt16BE(1,8);frame.writeUInt16BE(code,18);frame.writeUInt32BE(bytes.length,20);bytes.copy(frame,24);
 return Buffer.from(`DSAB0001:${inputDigest??f.inputDigest}:${hash(frame)}:${frame.toString('base64')}\n`);
}
function failure(id:string,version:number,changes:Record<string,unknown>={}){
 const f=resolveQualificationFixture(id,version);if(f.oracle.kind!=='PHASE_FAILURE')throw Error('NEGATIVE_REQUIRED');
 return Buffer.from(JSON.stringify({format:'feedcode-runner-phase-failure-v1',inputDigest:f.inputDigest,phase:f.oracle.phase,category:f.oracle.category,...changes}));
}
describe('sealed owned fixture registry; data only, no host learner execution',()=>{
 it('matches all reviewed Python literals except explicit timeout version delta',()=>{
  // ast.literal_eval of a literal list only: never imports/executes the Python module or learner strings.
  const rows=JSON.parse(execFileSync('python3',['-c',`import ast,json,pathlib
t=ast.parse(pathlib.Path('tests/qualification/vercel-whole-vm-local.py').read_text())
print(json.dumps(next(ast.literal_eval(n.value) for n in t.body if isinstance(n,ast.Assign) and any(isinstance(x,ast.Name) and x.id=='cases' for x in n.targets))))`],{encoding:'utf8'}));
  expect(rows).toHaveLength(24);expect(qualificationFixtureManifest).toHaveLength(24);
  expect(new Set(qualificationFixtureManifest.map(f=>f.fixtureHash)).size).toBe(24);
  for(const [id,language,source,input,expected,error]of rows){const version=id==='python-time-limit'?2:1,f=resolveQualificationFixture(id,version),raw=JSON.parse(f.rawInput);
   expect(raw).toEqual({format:'feedcode-json-input-v1',language,source:id==='python-time-limit'?'import time\ndef solve(x):\n while True: time.sleep(.05)':source,inputs:[input]});
   expect(f.sourceHash).toBe(hash(raw.source));expect(f.inputDigest).toBe(hash(f.rawInput));expect(Object.isFrozen(f)).toBe(true);expect(Object.isFrozen(f.oracle)).toBe(true);
   expect(Object.keys(raw).sort()).toEqual(['format','inputs','language','source']);
   const phase=error==='COMPILE_ERROR'?'COMPILE':['UNKNOWN_CHILD_KILL','OUTPUT_LIMIT'].includes(error)?'SUPERVISE':'EXECUTE';
   expect(f.oracle).toEqual(error==='INVALID_LEARNER_JSON'?{kind:'INVALID_LEARNER_JSON',stdoutSha256:hash('DSAB0001:fake-authority\ntrue')}:error?
    {kind:'PHASE_FAILURE',phase,category:phase==='SUPERVISE'?'INFRASTRUCTURE':error}:{kind:'JSON_VALUE',expected});
  }
 });
 it.each(qualificationFixtureManifest)('accepts only exact oracle for $id',f=>{
  const fixture=resolveQualificationFixture(f.id,f.version),o=fixture.oracle;
  const result=o.kind==='PHASE_FAILURE'?null:envelope(f.id,f.version,o.kind==='JSON_VALUE'?JSON.stringify(o.expected):'DSAB0001:fake-authority\ntrue');
  const failed=o.kind==='PHASE_FAILURE'?failure(f.id,f.version):null;
  expect(evaluateQualificationFixture(f.id,f.version,result,failed).fixturePassed).toBe(true);
  expect(()=>evaluateQualificationFixture(f.id,f.version,null,null)).toThrow();
  expect(()=>evaluateQualificationFixture(f.id,f.version,result??Buffer.from('bad'),failed??Buffer.from('bad'))).toThrow();
  if(o.kind==='PHASE_FAILURE'){
   for(const change of [{inputDigest:'b'.repeat(64)},{phase:o.phase==='COMPILE'?'EXECUTE':'COMPILE'},{phase:'UNKNOWN'},{category:'MEMORY_LIMIT'},{extra:true}])expect(()=>evaluateQualificationFixture(f.id,f.version,null,failure(f.id,f.version,change))).toThrow();
   expect(()=>evaluateQualificationFixture(f.id,f.version,envelope(f.id,f.version,'true'),null)).toThrow();
  }else{
   expect(()=>evaluateQualificationFixture(f.id,f.version,envelope(f.id,f.version,'true','b'.repeat(64)),null)).toThrow();
   expect(()=>evaluateQualificationFixture(f.id,f.version,envelope(f.id,f.version,'true',undefined,1),null)).toThrow();
   expect(()=>evaluateQualificationFixture(f.id,f.version,envelope(f.id,f.version,o.kind==='JSON_VALUE'?JSON.stringify(String(o.expected)):'true'),null)).toThrow();
  }
 });
 it('preserves all22 predecessor hashes and adds exactly two versioned TypeScript phase regressions',()=>{
  const originalHashes=["9a87926b391a215a45db88959fb5096aa737f97cd721699ed2ebd95c223ed34f", "d488322c2035b4eb02b55a4e9f3d25cd36be9398d6630fe1955b8a16fec23a29", "412e65dbf6fef28c51bc50de3b703ae9618bc61c4abf417596fd9c4d0a70ebe6", "1d0d88a0a7965a17bed19c227758dcb608dc61b677e0c2852249525d5404e7b7", "ace54b84cbe257a25191f0f5e89fbeb4f78fb3e9ba7eb0f02611408d8c545f71", "fe40d65be5fb5594554aba92d80c65ab48627c188b675c51843795e393bf3f7a", "66cafe85df7084093541f94507505f193d6f9789041ab1ae19c0b7c6527df818", "1155969ff652d83eb9a2811b0012ef47913f7034bee0a93899fec8d412698ebe", "0b692e6d9f6d7dace7f9b1032a0670c3d2b98b34ec36de092df87b669151b63f", "2073066c297b58f30c7b84217e9f3573404fe960f57febdb6c3100ce25b3e67e", "6e827867754814975a4cfa2586fe6111a5eee02535e97f1141a4c7b57daeeaa6", "755966b9ddab91a989667382fb5bf6f9ecc77a36036a50ca1ec40f54e8dc0d65", "d467385ddfb00a49218da166e77d3b2114b2ca0d9719816c3da07bb5a0f54006", "5ae6e48dce2ea0556d29e712565ffcafb36cb197cab8b95590e0c3678f87df70", "b8d1bab608e3ee79bb25a00570ecd60bdb53b188f95730825f11e1eef99adc1a", "16196b186ebda67980ae216888cd04b823973094de8221feb2ce5f1e31a174f6", "784053c52d952a0362cce73f2d7b515ce39bc5a0d4abdf848f001ba9e2a2d1e2", "568dd036db7b6e121339abb157fafb837e89676fe04763485a1657f6e6035381", "6dca70f795edfbbdb3f4c4517a6e58a98b6a9e8a562227d0d0176bed06cbc3ed", "c672bee9a0de755a147b656ce2e09d9bf0f048a33b28e394386f67596dd76e26", "b0d33888bd6a4b35d9543a40ffb5f41df418521a89e39d9dec9635b6c405bc0b", "0ab72effc93d143d73415c53471bb79616b63929251ae3d02b71ef4ba31c3e15"];
  expect(qualificationFixtureManifest.slice(0,22).map(f=>f.fixtureHash)).toEqual(originalHashes);
  expect(qualificationFixtureManifest.slice(22).map(f=>[f.id,f.version])).toEqual([['typescript-compile-error',1],['typescript-runtime-error',1]]);
  expect(resolveQualificationFixture('typescript-compile-error',1).oracle).toEqual({kind:'PHASE_FAILURE',phase:'COMPILE',category:'COMPILE_ERROR'});
  expect(resolveQualificationFixture('typescript-runtime-error',1).oracle).toEqual({kind:'PHASE_FAILURE',phase:'EXECUTE',category:'RUNTIME_ERROR'});
 });
 it('does not make parsed learner values authoritative or boolean/number interchangeable',()=>{
  for(const text of ['true','"6"','NaN','6 trailing','{"x":1,"x":2}'])expect(()=>evaluateQualificationFixture('python-correct',1,envelope('python-correct',1,text),null)).toThrow();
  expect(()=>evaluateQualificationFixture('python-correct',1,Buffer.alloc(90277),null)).toThrow();
  for(const text of ['', 'arbitrary invalid output', 'DSAB0001:foreign\ntrue'])expect(()=>evaluateQualificationFixture('python-forged-envelope',1,envelope('python-forged-envelope',1,text),null)).toThrow();
  expect(()=>evaluateQualificationFixture('python-ambiguous-kill',1,null,Buffer.alloc(4097))).toThrow();
 });
 it('strict packet denies source/path/oracle overrides, unknown fixtures, mismatched seals and allocations',()=>{
  expect(qualificationFixtureRunPacketSchema.parse(packet()).fixtureId).toBe('python-correct');
  for(const change of [{source:'arbitrary'},{path:'/tmp/other'},{oracle:{kind:'JSON_VALUE',expected:true}},{case:'json-python'},
   {fixtureId:'__proto__'},{fixtureVersion:2},{expectedFixtureHash:'b'.repeat(64)},{amountMicroUsd:100001},{expectedProfileHash:'b'.repeat(64)},
   {sourceSealHash:'bad'},{profile:{...profile,format:'vercel-runner-profile-v3',vcpus:4,providerMemoryMb:8192}}]){
   expect(qualificationFixtureRunPacketSchema.safeParse({...packet(),...change}).success).toBe(false);
  }
  expect(()=>resolveQualificationFixture('python-time-limit',1)).toThrow();
 });
 it('purpose changes with fixture/source-seal/sdk/profile; cannot upgrade legacy or v3',()=>{
  const p=qualificationFixturePurpose(profile,'python-correct',1,h,h);
  expect(qualificationFixturePurpose(profile,'javascript-correct',1,h,h)).not.toBe(p);
  expect(qualificationFixturePurpose(profile,'python-correct',1,'b'.repeat(64),h)).not.toBe(p);
  expect(qualificationFixturePurpose(profile,'python-correct',1,h,'b'.repeat(64))).not.toBe(p);
  expect(qualificationFixturePurpose({...profile,region:'iad1'},'python-correct',1,h,h)).not.toBe(p);
  expect(()=>qualificationFixturePurpose({...profile,format:'vercel-runner-profile-v3',vcpus:4,providerMemoryMb:8192} as any,'python-correct',1,h,h)).toThrow();
 });
 it('operator defaults never read credentials or create evidence; preflight rejects arbitrary fixture fields',()=>{
  const output=execFileSync(process.execPath,['scripts/feedcode-vercel-qualification.cjs'],{encoding:'utf8'});
  expect(JSON.parse(output)).toMatchObject({status:'PREPARED_NOT_RUN',paidCalls:0,qualification:'NOT_RUN'});
  const cli=readFileSync('scripts/feedcode-vercel-qualification.cjs','utf8');
  expect(cli).toContain('qualificationFixtureRunPacketSchema');expect(cli).toContain('QUALIFICATION_SOURCE_INPUT_UNSEALED');
  const directory=mkdtempSync(join(tmpdir(),'feedcode-fixture-preflight-'));
  try{
   const file=join(directory,'packet.json');
   for(const change of [{source:'not-permitted'},{amountMicroUsd:100001}]){
    writeFileSync(file,JSON.stringify({...packet(),...change}));
    const result=spawnSync(process.execPath,['scripts/feedcode-vercel-qualification-preflight.cjs','--whole-vm-4gb','--fixture-packet',file],{encoding:'utf8'});
    expect(JSON.parse(result.stdout)).toMatchObject({paidCalls:0,authority:'NOT_GRANTED_BY_PREFLIGHT',blockers:expect.arrayContaining(['FIXTURE_PACKET_INVALID'])});
   }
   writeFileSync(file,JSON.stringify(packet()));
   const result=spawnSync(process.execPath,['scripts/feedcode-vercel-qualification-preflight.cjs','--whole-vm-4gb','--fixture-packet',file],{encoding:'utf8'});
   expect(JSON.parse(result.stdout).fixturePacketInspection).toMatchObject({status:'STRUCTURE_ONLY_REGISTRY_PURPOSE_AND_ORACLE_REQUIRE_SEALED_OPERATOR_VALIDATION',authority:'NONE'});
  }finally{rmSync(directory,{recursive:true,force:true});}
 });
});
