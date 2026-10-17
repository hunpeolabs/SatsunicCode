import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, symlinkSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRuntimePolicyCandidate } from '../../scripts/lib/feedcode-runtime-policy-candidate';
import { metadataHash } from '../../functions/src/execution/proofs';
import { vercelRunnerProfileSchema, vercelRunnerProfileHash, vercelProviderScopeHash } from '../../functions/src/execution/vercel-identity';
import { fixtureBankDigest } from '../../functions/src/execution/json-grader';
import { resolveNativeBank, nativeBankDigest } from '../../functions/src/execution/native-grader';
import { encodeDsaRuntimeBank } from '../../functions/src/dsa-runtime-bank';
import { parseDsaPublicArtifact, artifactHashInput, PUBLIC_ARTIFACT_HASH_FORMAT } from '../../packages/contracts/src/dsa-public';
import { studioDsaPublication, dsaPublicationPair } from '../../packages/domain/src/studio-dsa';
import generated from '../../functions/src/execution/public-artifacts.generated.json';
import { JSON_COMPARISON_REVISION } from '../../packages/domain/src/execution-comparison';

const sha = (s: string) => createHash('sha256').update(s).digest('hex'), now = Date.UTC(2026, 9, 15, 20), source = sha('unit-source');
// Data-only synthetic descriptor/publication fixtures. No provider execution,
// qualification record or production authority is created by this suite.
function fixture(native = false) {
  const artifact = parseDsaPublicArtifact(generated.artifacts.find(a => a.slug === (native ? 'create-hello-world-function' : 'contains-duplicate'))!);
  const binding = { slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
    hashFormat: PUBLIC_ARTIFACT_HASH_FORMAT, publicArtifactHash: sha(artifactHashInput(artifact)) };
  const profile = vercelRunnerProfileSchema.parse({ format: 'vercel-runner-profile-v2', resourceModel: 'whole-vm-v1',
    target: { provider: 'vercel-sandbox', firebaseProject: 'satsuniccode', teamId: 'team_dtLGNjdUdVHnPLE22vOJlugW', projectId: 'prj_4AsB83CJcDdimYUe6aqieEoOWoIt' },
    sdkVersion: '3.8.0', imageReference: `registry.example/unit@sha256:${sha('image')}`, imageDigest: sha('image'),
    entrypointHash: sha('entry'), harnessHash: sha('harness'), protocolHash: sha('protocol'), resourceProfileHash: sha('resources'),
    startProtocolHash: sha('start'), region: 'sin1', vcpus: 2, providerMemoryMb: 4096, persistent: false,
    networkPolicy: 'deny-all', ports: [], mounts: [], sessionTimeoutMs: 60000, learnerDedicatedMemoryBytes: null,
    memoryVerdictAvailable: false, memoryEnforcementRevision: sha('memory') });
  const descriptor = { format: 'feedcode-runtime-driver-descriptor-v1', implementationRevision: source, profileHash: vercelRunnerProfileHash(profile),
    language: native ? 'javascript' : 'python', interface: artifact.interface, runtimeRevision: 'unit-runtime-v1', preIoProfileHash: sha('pre-io'),
    qualificationRevision: 1, verifiedAtMs: now - 1000, expiresAtMs: now + 60000, worstCostMicroUsd: 1000,
    ...(native ? { native: { observerHash: sha('observer'), clockHash: sha('clock'), schemaHash: sha('schema') } } : {}) };
  const publication = (locale: 'en' | 'vi') => studioDsaPublication.parse({ id: `candidate-${locale}`, revision: 1, publishedAtMs: now - 2000, dependencies: [],
    input: { format: 'studio-dsa-bound-v1', kind: 'challenge', track: 'dsa', slug: artifact.slug, locale, binding,
      title: artifact.title[locale], difficulty: artifact.difficulty, rights: 'Synthetic rights for unit fixture', outcome: 'Synthetic test only', relatedIds: [] } });
  const pair = dsaPublicationPair.parse({ format: 'dsa-publication-pair-v1', binding, versions: { en: 'candidate-en--1', vi: 'candidate-vi--1' }, publishedAtMs: now - 2000 });
  const bankFor = (ordinal?: number) => {
    const mode = ordinal === undefined ? 'submit' : 'run';
    const bank = artifact.interface === 'js-semantics-v1' ? resolveNativeBank({ problemRevision: binding.revision,
      publicArtifactHash: binding.publicArtifactHash, hashFormat: binding.hashFormat, interface: binding.interface, language: descriptor.language,
      mode, ...(mode === 'run' ? { publicExampleOrdinal: ordinal } : {}) }) : { format: 'dsa-json-bank-v1', problemRevision: artifact.revision,
      comparison: artifact.comparison, comparisonRevision: JSON_COMPARISON_REVISION,
      cases: (ordinal === undefined ? artifact.examples : [artifact.examples[ordinal]!]).map((row, index) => ({ caseId: `case-${String(index).padStart(4, '0')}`, input: row.input, expected: row.output })) };
    return { suiteDigest: native ? nativeBankDigest(bank) : fixtureBankDigest(bank), record: encodeDsaRuntimeBank(bank) };
  };
  return { format: 'feedcode-runtime-policy-candidate-input-v1', descriptor, profile, publicBinding: binding,
    runBanks: artifact.examples.map((_, i) => bankFor(i)), submitBank: bankFor(), publications: {
      [`publicDsaBindings/${artifact.slug}--${artifact.revision}`]: pair,
      'publicStudioVersions/candidate-en--1': publication('en'), 'publicStudioVersions/candidate-vi--1': publication('vi'),
    } as Record<string, unknown> };
}
function pins(input: ReturnType<typeof fixture>) {
  return { inputMetadataHash: metadataHash(input), descriptorHash: metadataHash(input.descriptor), profileHash: vercelRunnerProfileHash(input.profile), implementationRevision: source, nowMs: now };
}


import { prepareQualificationPublication, publishQualificationPublication, reconcileQualificationPublication, type QualificationStore } from '../../scripts/lib/feedcode-qualification-evidence';
import { qualificationFixtureManifest, resolveQualificationFixture, qualificationFixturePurpose } from '../../functions/src/execution/vercel-qualification-fixtures';
import { decodeDsaRuntimeBank } from '../../functions/src/dsa-runtime-bank';
import { runnerInputProjection } from '../../functions/src/execution/json-grader';
import tuples from '../qualification/runtime-tuples.generated.json';

// ALL following data is synthetic in-memory parser/transaction test input.
// No witnessed run, authenticated readback, real independent review, provider call
// or usable production authority exists here. Test pins are deliberately synthetic.
async function syntheticPacket() {
  const candidateInput = fixture();
  candidateInput.profile.imageReference='vcr.vercel.com/hunpeolabs/feedcode-dsa/feedcode-json@sha256:'+candidateInput.profile.imageDigest;
  candidateInput.descriptor.profileHash=vercelRunnerProfileHash(candidateInput.profile);
  const candidate = await buildRuntimePolicyCandidate(JSON.stringify(candidateInput), pins(candidateInput));
  const profile = candidateInput.profile, scope = vercelProviderScopeHash(profile.target), profileHash = vercelRunnerProfileHash(profile);
  const artifacts: Record<string, string> = {}, add = (key: string, value: unknown) => {artifacts[key] = typeof value === 'string' ? value : JSON.stringify(value); return key;};
  const snapshot = (value: unknown) => ({value, version: '100:1'});
  const combined = {format: 'combined-runner-budget-v1', target: profile.target, providerScopeHash: scope, limitMicroUsd: 100000000, qualificationLimitMicroUsd: 4330000,
    planExpenseMicroUsd: 0, planExpenseEvidenceHash: sha('e'), legacyCarryMicroUsd: 0, legacyCarryEvidenceHash: sha('e'), legacyCarryState: 'RESERVED_UNRECONCILED',
    legacyCoverage: 'BOUNDED_COMPLETE', otherExternalExposureMicroUsd: 0, externalExposureEvidenceHash: sha('e')};
  const authority = {workspace: 'hunpeo97', environment: 'main', enabled: true, revision: sha('authority'), billingMonth: '2026-10', verifiedAtMs: now - 1000, expiresAtMs: now + 60000,
    totalUsageLimitMicroUsd: 100000000, netSpendLimitMicroUsd: 100000000, ledgerLimitMicroUsd: 100000000, untrackedUsageMicroUsd: 0, combined};
  const dynamic: Record<string, {value: unknown; version: string}> = Object.fromEntries(Object.entries(candidateInput.publications).map(([p, v]) => [p, snapshot(v)]));
  Object.assign(dynamic, {
    'executionBudgetAuthority/runner-main': snapshot(authority),
    'executionBudgetMonths/2026-10': snapshot({month: '2026-10', heldMicroUsd: 24000, spentMicroUsd: 0, revision: 1, initializationEvidenceHash: sha('e')}),
    'executionAdmissionControl/runner-main': snapshot({format: 'v1', revision: 1, enabled: true, overrunLatched: false}),
    'executionLiabilities/runner-main': snapshot({format: 'v1', generationHash: sha('g'), revision: 1, openByOriginMonth: {}, allocationReviewRevision: 1}),
    'executionLiabilityAuthority/runner-main': snapshot({format: 'v1', generationHash: sha('g'), coveredBillingMonth: '2026-10', coverage: 'COMPLETE', externalUnknownResolved: false,
      externalReservationEvidenceHash: metadataHash(combined), externalEvidenceHash: sha('e'), clearedAllocationReviewRevision: 1, budgetAuthorityRevision: authority.revision,
      periodExpenseEvidenceHash: sha('e'), verifiedAtMs: now - 1000, expiresAtMs: now + 60000}),
    'executionResultIntegrity/current': snapshot({format: 'v1', revision: 1, mode: 'OPEN'}),
  });
  const program = 'def solve(value):\n return True\n', tuple = tuples.tuples.find(t => t.slug === 'contains-duplicate' && t.language === 'python')!;
  const sources = Object.fromEntries(['tests/qualification/oci-correctness-driver.ts','scripts/feedcode-local-oci-qualification.mjs','package-lock.json'].map(p => [p, sha(p)]));
  const localImageId = 'sha256:' + sha('synthetic-local-image'), rootfs = {Layers: ['sha256:' + sha('layer')], Type: 'layers'};
  const rows: unknown[] = [], lifecycle: unknown[] = [];
  for (const [offset, entry] of candidate.entries.entries()) for (const [v, variant] of ['valid', 'wrong', 'invalid'].entries()) {
    const selection = entry.policy.dsa.selection, ordinal = selection.mode === 'run' ? selection.publicExampleOrdinal : undefined;
    const ref = selection.mode === 'submit' ? candidateInput.submitBank : candidateInput.runBanks[ordinal!]!;
    const input = runnerInputProjection(decodeDsaRuntimeBank(ref.record, ref.suiteDigest));
    const source = variant === 'valid' ? program : variant === 'invalid' ? 'def solve(:\n' : "def solve(value):\n    return {'__feedcode_owned_wrong__': True}\n";
    const index = offset * 3 + v;
    rows.push({index, slug: 'contains-duplicate', language: 'python', interface: 'json-solve-v1', mode: selection.mode, ...(ordinal === undefined ? {} : {ordinal}), variant,
      publicArtifactHash: selection.publicArtifactHash, suiteDigest: ref.suiteDigest, inputDigest: sha(JSON.stringify({format:'feedcode-json-input-v1',language:'python',source,inputs:input.inputs})),
      sourceHash: sha(source), passed: true, cleaned: true, observed: variant === 'valid' ? 'ACCEPTED' : variant === 'wrong' ? 'WRONG_ANSWER' : 'COMPILE_ERROR',
      outputHash: variant === 'invalid' ? null : sha('synthetic-output'), failureHash: variant === 'invalid' ? sha('synthetic-failure') : null});
    for (const phase of ['CREATE_INTENT','CREATED','CONTRACT_VERIFIED','EXITED','CLEANED']) lifecycle.push({index, phase, name: 'feedcode-oci-' + sha(String(index)).slice(0,32),
      ...(phase === 'CREATE_INTENT' ? {image: localImageId} : {id: sha(String(index))}), ...(phase === 'CONTRACT_VERIFIED' ? {volume:sha('volume'+index)} : {}), ...(phase === 'EXITED' ? {exitCode: variant === 'invalid' ? 126 : 0, diagnostic: variant === 'invalid' ? 'COMPILE_ERROR' : 'EMPTY'} : {})});
  }
  const catalog = {manifest: add('manifest', {format:'feedcode-local-oci-campaign-v1',scope:'LOCAL_DOCKER_ONLY_NOT_PROVIDER_QUALIFICATION',providerCalls:0,sources,images:{'json-image':{localImageId,rootfs}}}),
    sourceSeal: add('catalogSeal',{format:'feedcode-local-oci-source-seal-v1',jsonImage:localImageId,sources,programs:{[tuple.validSourcePath]:sha(program)}}),
    imageMapping: add('mapping',{format:'feedcode-authenticated-oci-mapping-v1',registryReference:profile.imageReference,platformManifestDigest:profile.imageDigest,
      localImageId,rootfs,registryState:'Ready',indexDigest:sha('index'),configDigest:sha('config'),archiveSha256:sha('archive')}),
    program:add('program',program),rows:add('rows',rows.map(r=>JSON.stringify(r)).join('\n')),lifecycle:add('lifecycle',lifecycle.map(r=>JSON.stringify(r)).join('\n'))};
  add('operatorSeal',{format:'feedcode-backend-source-seal-v1',files:Object.fromEntries(Array.from({length:20},(_,i)=>['synthetic'+i+'.ts',sha('source'+i)]))});
  const operatorSourceSealHash = sha(artifacts.operatorSeal!);
  const mapping = JSON.parse(artifacts.mapping!); Object.assign(mapping, {implementationRevision:source,operatorSourceSealHash,catalogSourcesHash:metadataHash(sources)});artifacts.mapping=JSON.stringify(mapping);
  const sdkPinHash = sha('sdk'), ids: string[] = [];
  const providerJobs = qualificationFixtureManifest.map((f,i)=>{
    const fixture=resolveQualificationFixture(f.id,f.version), jobId=`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`, consumptionId=`00000000-0000-4000-8000-${String(i+100).padStart(12,'0')}`;ids.push(jobId);
    const purpose=qualificationFixturePurpose(profile,f.id,f.version,sdkPinHash,operatorSourceSealHash),dispatchId=metadataHash({kind:'qualification',id:jobId}),sandboxName='dsa-'+dispatchId.slice(0,59),sessionId='sbx_synthetic'+i,commandId='cmd_synthetic'+i;
    const packet={format:'feedcode-vercel-qualification-fixture-run-v1',id:jobId,fixtureId:f.id,fixtureVersion:f.version,expectedFixtureHash:f.fixtureHash,amountMicroUsd:1000,
      profile,expectedProfileHash:profileHash,expectedSdkPinHash:sdkPinHash,budgetAuthorityRevision:authority.revision,credentialScopeEvidenceHash:sha('scope'),sourceSealHash:operatorSourceSealHash};
    const packetName=add('packet'+i,packet),oracle=fixture.oracle;
    const fixtureObservation={fixturePassed:true,executionObservation:oracle.kind==='PHASE_FAILURE'?'PHASE_FAILURE':oracle.kind==='INVALID_LEARNER_JSON'?'INVALID_LEARNER_JSON':'COMPLETE_CASE_BUNDLE',
      ...(oracle.kind==='PHASE_FAILURE'?{phase:oracle.phase,category:oracle.category}:{})};
    const result={case:'json-'+fixture.language,measurementBoundary:'AFTER_OPERATOR_HOLD_CONSUME_THROUGH_CLEANUP',fixtureReadCaps:{iterations:60,resultBytesPerRead:90276,failureBytesPerRead:4096,observationWindowMs:30000},fixtureReads:{iterations:1,resultFileReads:1,failureFileReads:1,resultBytes:500,failureBytes:0},scope:'FIXED_PROVIDER_FIXTURE_NOT_FULL_DSA_QUALIFICATION',passed:true,cleanup:'ACKNOWLEDGED',observabilityFailed:false,fixtureId:f.id,fixtureVersion:f.version,
      fixtureHash:f.fixtureHash,sourceHash:f.sourceHash,inputDigest:f.inputDigest,oracleHash:f.oracleHash,purposeHash:purpose,sourceSealHash:operatorSourceSealHash,
      fixtureObservation,publicQualificationRecordsWritten:0,learnerProgressWrites:0,money:'RESERVED_NOT_FINAL_COST',grossHoldMicroUsd:1000};
    const docs:Record<string,ReturnType<typeof snapshot>>={
      [`executionQualificationReservations/${jobId}`]:snapshot({format:'vercel-qualification-hold-v1',state:'CONSUMED',createdAtMs:now-3000,month:'2026-10',id:jobId,purposeHash:purpose,providerScopeHash:scope,authorityRevision:authority.revision,amountMicroUsd:1000,consumptionId}),
      [`executionQualificationSessions/${jobId}`]:snapshot({profileHash,sandboxName,sessionId,receiptHash:sha('create')})};
    const binding={providerScopeHash:scope,dispatchId,requestId:jobId,attemptId:consumptionId,ownerUid:'qualification-operator',policyHash:purpose,slot:i%2,generation:i+1};
    docs[`executionQualificationCapacity/${jobId}`]=snapshot(binding);
    const commandBody=JSON.stringify({command:'/usr/local/bin/python3.13',args:['-I','/opt/satscode/supervisor.py'],cwd:'/opt/satscode',env:{},sudo:true,attachStdin:true});
    const payloads={START:{sessionId,commandBodyHash:sha(commandBody)},INPUT:{sessionId,commandId,inputDigest:f.inputDigest},STOP:{sessionId}};
    for(const phase of ['START','INPUT','STOP'] as const)docs[`executionQualificationPhases/${jobId}--${phase}`]=snapshot({format:'vercel-qualification-phase-v1',id:jobId,phase,state:'ACKNOWLEDGED',consumptionId,payloadHash:metadataHash(payloads[phase]),phaseNonce:jobId,consumedAtMs:now-2000});
    return {packet:packetName,journal:add('journal'+i,{stage:'COMPLETE',status:'FIXTURE_PASSED_NOT_FULL_QUALIFICATION',reservationId:jobId,packetSha256:sha(artifacts[packetName]!),sourceSealHash:operatorSourceSealHash,result}),
      result:add('result'+i,{packetSha256:sha(artifacts[packetName]!),providerMode:'ACTUAL_VERIFIED_SCOPE_SDK_CALLS',result}),
      receipts:add('receipts'+i,{readAtMs:now-1500,documents:docs,slotSnapshot:{path:`executionGlobalSlots/${scope}--${i%2}`,capturedAtMs:now-1500,value:{...binding,format:'vercel-capacity-v1',state:'FREE',changedAtMs:now-1500,cleanupProofHash:sha('stop')}}}),
      provider:add('provider'+i,{readAtMs:now-1500,resumed:false,routes:[],stopReceiptHash:sha('stop'),sandbox:{name:sandboxName,currentSessionId:sessionId,status:'stopped',persistent:false,image:profile.imageReference},
        session:{id:sessionId,status:'stopped',vcpus:2,memory:4096,region:'sin1',timeout:60000,networkPolicy:{mode:'deny-all'}},commands:[{id:commandId,sessionId,name:'/usr/local/bin/python3.13',cwd:'/opt/satscode',args:['-I','/opt/satscode/supervisor.py']}]}),sourceSeal:'operatorSeal'};
  });
  const index={format:'feedcode-qualification-evidence-index-v1',scope:'contains-duplicate/dsa-001-v1/python/json-solve-v1',provenance:'INDEPENDENTLY_WITNESSED_SEALED_EXECUTION_AND_AUTHENTICATED_READBACK',limitation:'NO_RAW_ORACLE_REPLAY',
    implementationRevision:source,profile,candidateHash:metadataHash(candidate),sdkPinHash,operatorSourceSealHash,qualifiedAtMs:now-1000,expiresAtMs:now+30000,maxReadbackAgeMs:300000,
    artifacts:Object.fromEntries(Object.entries(artifacts).map(([k,v])=>[k,sha(v)])),catalog,providerJobs};
  const review={format:'feedcode-qualification-independent-review-v1',scope:index.scope,indexSha256:sha(JSON.stringify(index)),validatorSealSha256:sha('synthetic-validator-seal'),reviewerRef:'SYNTHETIC_TEST_NOT_AN_INDEPENDENT_REVIEW',
    reviewedAtMs:now-500,expiresAtMs:now+60000,decision:'APPROVED',limitation:'NO_RAW_ORACLE_REPLAY',witnessedJobIds:ids,authenticatedArtifactIds:Object.keys(artifacts)};
  return {format:'feedcode-qualification-publication-input-v1',indexUtf8:JSON.stringify(index),reviewUtf8:JSON.stringify(review),candidateInputUtf8:JSON.stringify(candidateInput),
    candidatePins:{inputMetadataHash:metadataHash(candidateInput),descriptorHash:metadataHash(candidateInput.descriptor),profileHash,implementationRevision:source},artifacts,dynamicReadAtMs:now-1,dynamic};
}
type Packet=Awaited<ReturnType<typeof syntheticPacket>>;
function prepareSynthetic(p:Packet){return prepareQualificationPublication(JSON.stringify(p),{inputSha256:sha(JSON.stringify(p)),indexSha256:sha(p.indexUtf8),independentReviewSha256:sha(p.reviewUtf8),validatorSealSha256:sha('synthetic-validator-seal'),nowMs:now});}
function editArtifact(p:Packet,key:string,edit:(value:any)=>void){const v=JSON.parse(p.artifacts[key]!);edit(v);p.artifacts[key]=JSON.stringify(v);repinSynthetic(p);}
function repinSynthetic(p:Packet){const index=JSON.parse(p.indexUtf8);index.artifacts=Object.fromEntries(Object.entries(p.artifacts).map(([k,v])=>[k,sha(v)]));p.indexUtf8=JSON.stringify(index);const review=JSON.parse(p.reviewUtf8);review.indexSha256=sha(p.indexUtf8);p.reviewUtf8=JSON.stringify(review);}
function storeFor(p:Packet){
  const values=new Map<string,{value:unknown;version:string}>(Object.entries(structuredClone(p.dynamic)));const index=JSON.parse(p.indexUtf8);
  for(const job of index.providerJobs)for(const [k,v]of Object.entries(JSON.parse(p.artifacts[job.receipts]!).documents))values.set(k,v as {value:unknown;version:string});
  let writes=0,unknown=false;
  const store:QualificationStore={get:async p=>structuredClone(values.get(p)),runTransaction:async work=>{
    const pending:[string,unknown][]=[];let creating=false;
    const result=await work({get:async p=>{if(creating)throw Error('read after write');return structuredClone(values.get(p));},create:(p,v)=>{creating=true;pending.push([p,structuredClone(v)]);}});
    for(const [p,v]of pending){if(values.has(p))throw Error('exists');values.set(p,{value:v,version:'200:1'});writes++;}if(unknown)throw Error('response lost');return result;}};
  return {store,values,writes:()=>writes,loseResponse:()=>{unknown=true;}};
}
describe('synthetic-only qualification join and immutable six-document transaction',()=>{
  it('prepares exact six documents with independent pins; no writes or activation',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p);expect(plan.documents).toHaveLength(6);expect(plan.documents.filter(d=>d.path.startsWith('executionQualifications/'))).toHaveLength(4);expect(plan.status).toBe('PREPARED_REQUIRES_AUTHORIZED_APPLY');expect(JSON.stringify(plan)).not.toContain('def solve');});
  it.each(['exact-total','over-total','monthly-drift','reservation-drift'])('enforces approved all-in budget %s',async kind=>{
    const p=await syntheticPacket();
    const authority=p.dynamic['executionBudgetAuthority/runner-main']!.value as any;
    authority.combined.qualificationLimitMicroUsd=9030000;
    authority.combined.otherExternalExposureMicroUsd=kind==='over-total'?970001:970000;
    authority.untrackedUsageMicroUsd=authority.combined.otherExternalExposureMicroUsd;
    if(kind==='monthly-drift')authority.combined.limitMicroUsd=100000001;
    const coverage=p.dynamic['executionLiabilityAuthority/runner-main']!.value as any;
    if(kind!=='reservation-drift')coverage.externalReservationEvidenceHash=metadataHash(authority.combined);
    if(kind==='exact-total')await expect(prepareSynthetic(p)).resolves.toMatchObject({status:'PREPARED_REQUIRES_AUTHORIZED_APPLY'});
    else await expect(prepareSynthetic(p)).rejects.toThrow();
  });
  it.each(['wrong-index','wrong-review','wrong-seal'])('rejects externally mismatched %s',async kind=>{const p=await syntheticPacket();const pins={inputSha256:sha(JSON.stringify(p)),indexSha256:sha(p.indexUtf8),independentReviewSha256:sha(p.reviewUtf8),validatorSealSha256:sha('synthetic-validator-seal'),nowMs:now};if(kind==='wrong-index')pins.indexSha256=sha('wrong');if(kind==='wrong-review')pins.independentReviewSha256=sha('wrong');if(kind==='wrong-seal')pins.validatorSealSha256=sha('wrong');await expect(prepareQualificationPublication(JSON.stringify(p),pins)).rejects.toThrow();});
  it.each(['image','provider-memory','phase','generation','source-seal','false-pass','wrong-oracle','stale','unknown-hold','resume','cleanup','unexpected-read'])('rejects consistent repinned invalid evidence %s',async kind=>{const p=await syntheticPacket();
    if(kind==='image')editArtifact(p,'mapping',v=>{v.platformManifestDigest=sha('old-image');});
    if(kind==='provider-memory')editArtifact(p,'provider0',v=>{v.session.memory=2048;});
    if(kind==='phase')editArtifact(p,'receipts0',v=>{const key=Object.keys(v.documents).find(k=>k.endsWith('--INPUT'))!;v.documents[key].value.payloadHash=sha('wrong');});
    if(kind==='generation')editArtifact(p,'receipts0',v=>{v.slotSnapshot.value.generation++;});
    if(kind==='source-seal')editArtifact(p,'operatorSeal',v=>{v.files={};});
    if(kind==='false-pass')editArtifact(p,'result0',v=>{v.result.failure='QUALIFICATION_ROOT_PHASE_FAILED';});
    if(kind==='wrong-oracle')editArtifact(p,'result0',v=>{v.result.fixtureObservation.executionObservation='INFRASTRUCTURE';});
    if(kind==='stale')editArtifact(p,'provider0',v=>{v.readAtMs=now-400000;});
    if(kind==='unknown-hold')editArtifact(p,'receipts0',v=>{const key=Object.keys(v.documents).find(k=>k.startsWith('executionQualificationReservations/'))!;v.documents[key].value.state='UNKNOWN';});
    if(kind==='resume')editArtifact(p,'provider0',v=>{v.resumed=true;});
    if(kind==='cleanup')editArtifact(p,'receipts0',v=>{v.slotSnapshot.value.cleanupProofHash=sha('wrong');});
    if(kind==='unexpected-read')p.dynamic['users/not-allowed']={value:{},version:'1:0'};
    await expect(prepareSynthetic(p)).rejects.toThrow();});
  it.each(['missing','duplicate','wrong-input','infrastructure'])('rejects catalog %s',async kind=>{const p=await syntheticPacket(),rows=p.artifacts.rows!.split('\n').map(r=>JSON.parse(r));if(kind==='missing')rows.pop();if(kind==='duplicate')rows[1]=rows[0];if(kind==='wrong-input')rows[0].inputDigest=sha('wrong');if(kind==='infrastructure')rows[0].observed='INFRASTRUCTURE';p.artifacts.rows=rows.map(r=>JSON.stringify(r)).join('\n');repinSynthetic(p);await expect(prepareSynthetic(p)).rejects.toThrow();});
  it('rejects 22 fixtures instead of complete24',async()=>{const p=await syntheticPacket(),index=JSON.parse(p.indexUtf8);index.providerJobs.splice(22);p.indexUtf8=JSON.stringify(index);repinSynthetic(p);await expect(prepareSynthetic(p)).rejects.toThrow();});
  it('creates atomically, replay is no-op, and mutable public plan cannot alter hidden writes',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);(plan.documents[0] as {value:unknown}).value={corrupt:true};const options={expectedPublicationDigest:plan.publicationDigest,now:()=>now,verifyCompiledSource:()=>{}};await expect(publishQualificationPublication(plan,db.store,options)).resolves.toMatchObject({count:6,runtimeActivated:false});expect(db.writes()).toBe(6);await publishQualificationPublication(plan,db.store,options);expect(db.writes()).toBe(6);});
  it.each(['changed-precondition','revoked','expired','compiled-source','foreign-plan'])('writes nothing for %s',async kind=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);if(kind==='changed-precondition')db.values.get('executionResultIntegrity/current')!.version='101:0';if(kind==='revoked')db.values.set(plan.documents[0]!.path,{value:{status:'REVOKED'},version:'1:0'});const options={expectedPublicationDigest:plan.publicationDigest,now:()=>kind==='expired'?now+60000:now,verifyCompiledSource:()=>{if(kind==='compiled-source')throw Error('source mismatch');}};await expect(publishQualificationPublication(kind==='foreign-plan'?{...plan}:plan,db.store,options)).rejects.toThrow();expect(db.writes()).toBe(0);});
  it('retains exact IDs after response loss; read-only reconciliation confirms committed bytes',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);db.loseResponse();await expect(publishQualificationPublication(plan,db.store,{expectedPublicationDigest:plan.publicationDigest,now:()=>now,verifyCompiledSource:()=>{}})).rejects.toThrow('UNCONFIRMED');expect(db.writes()).toBe(6);expect((await reconcileQualificationPublication(plan.documents,db.store)).status).toBe('ALL_EXACT');expect(db.writes()).toBe(6);});
});

describe('publisher retries, private CLI guards and unchanged preconditions',()=>{
  it('fills only absent records after an exact partial reconciliation',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);for(const d of plan.documents.slice(0,3))db.values.set(d.path,{value:structuredClone(d.value),version:'200:1'});await publishQualificationPublication(plan,db.store,{expectedPublicationDigest:plan.publicationDigest,now:()=>now,verifyCompiledSource:()=>{}});expect(db.writes()).toBe(3);});
  it('rechecks expiry immediately before writes',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);let calls=0;await expect(publishQualificationPublication(plan,db.store,{expectedPublicationDigest:plan.publicationDigest,now:()=>++calls===1?now:now+60000,verifyCompiledSource:()=>{}})).rejects.toThrow('UNCONFIRMED');expect(db.writes()).toBe(0);});
  it('a transaction callback retry creates six documents once',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);const retry:QualificationStore={get:db.store.get,runTransaction:async work=>{await work({get:db.store.get,create:()=>{}});return db.store.runTransaction(work);}};await publishQualificationPublication(plan,retry,{expectedPublicationDigest:plan.publicationDigest,now:()=>now,verifyCompiledSource:()=>{}});expect(db.writes()).toBe(6);});
  it('postcommit source drift returns unknown and can be reconciled without more writes',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);let checks=0;await expect(publishQualificationPublication(plan,db.store,{expectedPublicationDigest:plan.publicationDigest,now:()=>now,verifyCompiledSource:()=>{if(++checks===4)throw Error('changed');}})).rejects.toThrow('UNCONFIRMED');expect(db.writes()).toBe(6);expect((await reconcileQualificationPublication(plan.documents,db.store)).status).toBe('ALL_EXACT');});
  it('rejects duplicate review job IDs even with internally repinned review',async()=>{const p=await syntheticPacket(),r=JSON.parse(p.reviewUtf8);r.witnessedJobIds[1]=r.witnessedJobIds[0];p.reviewUtf8=JSON.stringify(r);await expect(prepareSynthetic(p)).rejects.toThrow('EVIDENCE_COVERAGE_MISMATCH');});
  it('rejects unreviewed bytes without changing the external input pin',async()=>{const p=await syntheticPacket(),bytes=JSON.stringify(p);p.artifacts.program+='changed';await expect(prepareQualificationPublication(JSON.stringify(p),{inputSha256:sha(bytes),indexSha256:sha(p.indexUtf8),independentReviewSha256:sha(p.reviewUtf8),validatorSealSha256:sha('synthetic-validator-seal'),nowMs:now})).rejects.toThrow('INPUT_PIN_MISMATCH');});
  it('reconciliation cannot read an arbitrary collection',async()=>{const p=await syntheticPacket(),plan=await prepareSynthetic(p),db=storeFor(p);const docs=structuredClone(plan.documents);(docs[0] as {path:string}).path='users/private';await expect(reconcileQualificationPublication(docs,db.store)).rejects.toThrow('INVALID_RECONCILIATION_SCOPE');});
  it.each(['missing','symlink'])('CLI %s private seal rejects before bundle/credentials/cloud and redacts errors',kind=>{const dir=mkdtempSync(join(realpathSync(tmpdir()), 'feedcode-publisher-cli-unit-'));try{const secret='SYNTHETIC_NOT_A_SECRET_NEVER_ECHO',file=join(dir,'seal.json');writeFileSync(file,secret,{mode:0o600});const link=join(dir,'link');symlinkSync(file,link);const args=kind==='missing'?[]:['--input',join(dir,'absent'),'--input-sha256',sha('x'),'--index-sha256',sha('x'),'--review-sha256',sha('x'),'--validator-seal',link,'--validator-seal-sha256',sha(secret),'--compiled-root',dir];const r=spawnSync(process.execPath,[resolve('scripts/feedcode-qualification-publish.cjs'),...args],{encoding:'utf8',timeout:5000,env:{PATH:process.env.PATH,FEEDCODE_VERCEL_ACCESS_TOKEN:secret}});expect(r.status).toBe(1);expect(r.stderr).toContain('QUALIFICATION_PUBLICATION_REJECTED_OR_UNCONFIRMED');expect(r.stdout+r.stderr).not.toContain(secret);}finally{rmSync(dir,{recursive:true,force:true});}});
});
