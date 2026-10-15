import {randomUUID} from 'node:crypto';
import {describe,it,expect,vi} from 'vitest';
import type {Firestore} from 'firebase-admin/firestore';
import {bootstrapProfileForCase,bootstrapProfileHash,bootstrapPurpose,bootstrapPacketSchema,bootstrapCommand,bootstrapPrecreateRecoveryForCase,createBootstrapReadCounter,runBootstrapQualification,loadPinnedVercelSdk,createVercelQualificationBudget} from '../../functions/src/execution/vercel-bootstrap-qualification-entry';
import {vercelProviderScopeHash} from '../../functions/src/execution/vercel-identity';
import {createVercelPinnedFetch} from '../../functions/src/execution/vercel-transport';
import {metadataHash} from '../../functions/src/execution/proofs';
const directory=process.env.DSA_VERCEL_SDK_CANDIDATE,h='a'.repeat(64),at=Date.UTC(2026,9,14),sid='sbx_owned',cid='cmd_owned',approval='b6875f0a4fa9cb2572e9a3c3cacb75948c871e1a4801d7ee8b2a50b8238da722';
class Store {
 values=new Map<string,any>();writes:string[]=[];onWrite?:(path:string,value:any)=>void;
 doc(path:string):any{return {path,get:async()=>this.snap(path)};}
 snap(path:string){return {exists:this.values.has(path),data:()=>structuredClone(this.values.get(path))};}
 async runTransaction(fn:any){const pending:[string,any,boolean][]=[];let writing=false;const result=await fn({get:async(ref:any)=>{if(writing)throw Error('READ_AFTER_WRITE');return this.snap(ref.path);},create:(ref:any,value:any)=>{writing=true;pending.push([ref.path,value,true]);},set:(ref:any,value:any)=>{writing=true;pending.push([ref.path,value,false]);}});for(const [path]of pending)if(pending.find(x=>x[0]===path)?.[2]&&this.values.has(path))throw Error('EXISTS');for(const [path,value]of pending){this.values.set(path,structuredClone(value));this.writes.push(path);this.onWrite?.(path,value);}return result;}
 db(){return this as unknown as Firestore;}
}
async function fixture(kind='PASS',requestedId=randomUUID()){
 const store=new Store(),id=requestedId,profile=bootstrapProfileForCase(id),scope=vercelProviderScopeHash(profile.target),purpose=bootstrapPurpose(profile,h);let tick=0,gets=0,notifyEntered!:()=>void;const entered=new Promise<void>(resolve=>{notifyEntered=resolve;});
 const authority={workspace:'hunpeo97',environment:'main',enabled:true,revision:h,billingMonth:'2026-10',verifiedAtMs:at-1000,expiresAtMs:at+120000,totalUsageLimitMicroUsd:100000000,netSpendLimitMicroUsd:100000000,ledgerLimitMicroUsd:100000000,untrackedUsageMicroUsd:0,
  combined:{format:'combined-runner-budget-v1',target:profile.target,providerScopeHash:scope,limitMicroUsd:100000000,qualificationLimitMicroUsd:4500000,planExpenseMicroUsd:0,planExpenseEvidenceHash:h,legacyCarryMicroUsd:0,legacyCarryEvidenceHash:h,legacyCarryState:'RESERVED_UNRECONCILED',legacyCoverage:'BOUNDED_COMPLETE',otherExternalExposureMicroUsd:0,externalExposureEvidenceHash:h}};
 for(const [path,value]of Object.entries({
  'executionBudgetAuthority/runner-main':authority,
  'executionBudgetMonths/2026-10':{month:'2026-10',heldMicroUsd:500000,spentMicroUsd:0,revision:4,initializationEvidenceHash:h},
  'executionQualificationBudgetMonths/2026-10':{format:'vercel-qualification-budget-v1',month:'2026-10',providerScopeHash:scope,heldMicroUsd:500000,spentMicroUsd:0,revision:4,initializationEvidenceHash:h},
  'executionAdmissionControl/runner-main':{format:'v1',revision:1,enabled:true,overrunLatched:false},
  'executionLiabilities/runner-main':{format:'v1',generationHash:h,revision:1,openByOriginMonth:{},allocationReviewRevision:0},
  'executionLiabilityAuthority/runner-main':{format:'v1',generationHash:h,coveredBillingMonth:'2026-10',coverage:'COMPLETE',externalUnknownResolved:true,externalEvidenceHash:h,clearedAllocationReviewRevision:0,budgetAuthorityRevision:h,periodExpenseEvidenceHash:h,verifiedAtMs:at-1000,expiresAtMs:at+120000},
  [`executionQualificationCostBounds/${purpose}`]:{format:'vercel-qualification-cost-bound-v1',purposeHash:purpose,providerScopeHash:scope,grossUpperBoundMicroUsd:100000,currency:'USD',coverage:'REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES',evidenceHash:h,verifiedAtMs:at-1000,expiresAtMs:at+120000}
 }))store.values.set(path,value);
 store.onWrite=(path,value)=>{if(kind==='LATE_READ_OPEN'&&path.endsWith('--START')&&value.state==='ACKNOWLEDGED')tick=40000;};
 const session=(status='running')=>({id:sid,memory:2048,vcpus:1,region:'sin1',timeout:60000,status,requestedAt:at,startedAt:at,createdAt:at,updatedAt:at,cwd:'/opt/satscode',networkPolicy:{mode:'deny-all'}}),
  command=(exitCode:number|null)=>({id:cid,name:'/usr/local/bin/python3.13',args:bootstrapCommand(id).args,cwd:'/opt/satscode',sessionId:sid,exitCode,startedAt:at});
 const metadata={format:'feedcode-bootstrap-probe-result-v1',nonce:id,uids:[0,0,0],linux:true,sudoBinary:false,sudoPackageInstalled:false,ubuntuAccount:false,
  cgroup:{membershipValid:true,memoryControllerEnabled:true,created:true,configured:true,empty:true,removed:true,failure:'NONE'},outcome:'PASSED_METADATA_ONLY'};
 const network=vi.fn(async(input:any,init:any)=>{const url=String(input),body=init?.body?JSON.parse(init.body):undefined;
  const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
  if(url.includes('/v3/sandboxes'))return json({sandbox:{name:kind==='FOREIGN_CREATE'?'foreign':body.name,image:profile.imageReference.slice('vcr.vercel.com/'.length),persistent:false,currentSessionId:sid,status:'running',createdAt:at,updatedAt:at},session:session(),routes:[]});
  if(url.includes('/stdin'))throw Error('INPUT_MUST_NEVER_RUN');
  if(url.includes('/stop'))return json({session:session(kind==='BAD_STOP'?'running':'stopped')});
  if(url.includes('/fs/read')){
   if(kind==='RESULT404')return new Response(null,{status:404});if(kind==='OVERSIZE_RESULT')return new Response('x'.repeat(4097));
   return new Response(JSON.stringify({...metadata,...(kind==='WRONG_NONCE'?{nonce:randomUUID()}:{}),...(kind==='FALSE_SUCCESS'?{cgroup:{...metadata.cgroup,removed:false}}:{}),...(kind==='GROUP_FAILED'?{cgroup:{...metadata.cgroup,configured:false,failure:'GROUP_CONFIGURATION_FAILED'},outcome:'FAILED'}:{})}),{headers:{'content-type':'application/octet-stream'}});
  }
  if(init?.method==='GET'){
   gets++;if(kind==='LATENCY_VISIBLE9')tick+=1000;if(kind==='GET_TIMEOUT'){notifyEntered();return await new Promise<Response>((_resolve,reject)=>{init.signal.addEventListener('abort',()=>reject(Error('owned-network-aborted')),{once:true});});}if(kind==='GET500')return json({error:{code:'internal_error',message:'private-owned-value'}},500);
   if(kind==='LATE_GET')tick=46000;if(kind==='PAST_STOP')tick=61000;
   if(kind==='FOURTH_FOREIGN'&&gets===4)return json({command:{...command(0),args:['foreign']}});
   return json({command:command(kind==='PENDING'||kind==='LATE_READ_OPEN'||kind==='FOURTH_FOREIGN'||(kind==='DELAYED3'&&tick<3000)||(kind==='DELAYED9'&&tick<9000)||(kind==='LATENCY_VISIBLE9'&&tick<9000)?null:kind==='NON_ROOT'?77:kind==='UNSAFE_CONTEXT'?78:kind==='GROUP_FAILED'?79:0)});
  }
  expect(body).toEqual(bootstrapCommand(id));expect(body.attachStdin).toBeUndefined();expect(body.sudo).toBe(false);
  if(kind==='START400')return json({error:{code:'unknown_owned',message:'private-owned-value'}},400);
  if(kind==='OVERSIZE_COMMAND')return new Response('x'.repeat(131073),{headers:{'content-type':'application/json'}});
  return json({command:{...command(null),...(kind==='FOREIGN_ARGS'?{args:['foreign']}:{} )}});
 });
 const sdk=await loadPinnedVercelSdk(directory),packet=bootstrapPacketSchema.parse({format:'feedcode-bootstrap-qualification-packet-v1',id,profile,sourceSealHash:h,expectedSdkPinHash:sdk.sourcePinHash,credentialScopeEvidenceHash:h,budgetAuthorityRevision:h,approvalHash:approval,amountMicroUsd:100000}),
 budget=createVercelQualificationBudget(store.db(),profile.target,()=>at+tick,h),options={db:store.db(),sdk,budget,packet,token:'owned-opaque-fixture',network:network as typeof fetch,clock:()=>at+tick,monotonic:()=>tick,pause:async(ms:number)=>{tick+=ms;}};
 return {store,options,network,metadata,entered,advance:(ms:number)=>{tick+=ms;},gets:()=>gets,run:()=>runBootstrapQualification(options)};
}
describe.runIf(Boolean(directory))('one approved bootstrap probe; real pinned SDK synthetic HTTP only',()=>{
 it('derives canonical identity and passes root empty-group metadata without input or qualification',async()=>{
  const f=await fixture(),p=f.options.packet.profile;expect(bootstrapProfileHash(p)).toBe(metadataHash(p));expect(Buffer.byteLength(bootstrapCommand(p.caseId).args[2]!)).toBeGreaterThan(4096);
  const result=await f.run();expect(result.passed).toBe(true);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(result.commandGets).toBe(1);expect(result.fileReads).toBe(1);
  expect(result.profileHash).toBe(bootstrapProfileHash(p));expect(result.purposeHash).toBe(bootstrapPurpose(p,f.options.packet.sourceSealHash));expect(result.commandBodyHash).toBe(p.commandBodyHash);expect(result.verifiedCommandReceiptHash).toMatch(/^[a-f0-9]{64}$/);expect(JSON.stringify(result)).not.toContain('Fixed owned qualification metadata');
  expect(result.inputDeliveries).toBe(0);expect(result.metadata?.uids).toEqual([0,0,0]);
  const stored=[...f.store.values].find(([path])=>path.startsWith('executionQualificationSessions/'))![1];expect(stored.profileHash).toBe(bootstrapProfileHash(p));
  for(const key of ['executionBudgetMonths/2026-10','executionQualificationBudgetMonths/2026-10'])expect(f.store.values.get(key)).toMatchObject({heldMicroUsd:600000,spentMicroUsd:0});
  expect([...f.store.values.keys()].some(k=>/executionQualifications\/|--INPUT$/.test(k))).toBe(false);
  expect([...f.store.values].find(([k])=>k.startsWith('executionGlobalSlots/'))![1].state).toBe('FREE');
 });
 it.each(['START400','OVERSIZE_COMMAND','FOREIGN_ARGS','GET500','NON_ROOT','UNSAFE_CONTEXT','PENDING','WRONG_NONCE','FALSE_SUCCESS','RESULT404','OVERSIZE_RESULT','GROUP_FAILED','LATE_GET'])('fails %s with no input, verified cleanup and full hold',async(kind)=>{
  const f=await fixture(kind),result=await f.run();expect(result.passed).toBe(false);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(result.commandGets).toBeLessThanOrEqual(4);expect(result.fileReads).toBeLessThanOrEqual(4);
  expect(result.inputDeliveries).toBe(0);expect(JSON.stringify(result)).not.toContain('private-owned-value');expect(f.store.values.get('executionBudgetMonths/2026-10').heldMicroUsd).toBe(600000);
  if(kind==='PENDING'){expect(f.gets()).toBe(4);expect(result.commandGets).toBe(4);expect(result.observationFailure).toBe('PENDING_EXHAUSTED');expect(result.pollObservations.map(v=>v.elapsedMs)).toEqual([0,3000,6000,10000]);}if(kind==='GET500'){expect(f.gets()).toBe(1);expect(result.observationFailure).toBe('HTTP_FAILURE');expect(result.pollObservations[0]?.statusClass).toBe('HTTP_FAILURE');}
  if(kind==='NON_ROOT')expect(result.exitClass).toBe('NON_ROOT');if(kind==='GROUP_FAILED')expect(result.metadata?.cgroup.failure).toBe('GROUP_CONFIGURATION_FAILED');
 });
 it.each(['FOREIGN_CREATE','BAD_STOP','PAST_STOP'])('retains capacity and hold on %s uncertainty',async(kind)=>{const f=await fixture(kind),result=await f.run();expect(result.passed).toBe(false);expect(result.cleanup).toBe('UNKNOWN');expect([...f.store.values].find(([k])=>k.startsWith('executionGlobalSlots/'))![1].state).toBe('HELD');expect(f.store.values.get('executionBudgetMonths/2026-10').heldMicroUsd).toBe(600000);});
 it.each(['DELAYED3','DELAYED9'])('observes completion at scheduled offsets for %s without extra GET',async(kind)=>{
  const f=await fixture(kind),result=await f.run();expect(result.passed).toBe(true);expect(result.commandGets).toBe(kind==='DELAYED3'?2:4);
  expect(result.pollObservations.map(v=>v.elapsedMs)).toEqual(kind==='DELAYED3'?[0,3000]:[0,3000,6000,10000]);expect(result.lastVerifiedStatusClass).toBe('EXIT_ZERO');
 });
 it('does not sleep past the clipped work cutoff when START ACK arrives late',async()=>{
  const f=await fixture('LATE_READ_OPEN'),result=await f.run();expect(result.passed).toBe(false);expect(result.observationFailure).toBe('READ_DEADLINE');
  expect(result.commandGets).toBe(2);expect(result.totalMs).toBe(43000);expect(result.cleanup).toBe('ACKNOWLEDGED');
 });
 it('uses absolute offsets despite HTTP time rather than adding a full delay after each response',async()=>{
  const f=await fixture('LATENCY_VISIBLE9'),result=await f.run();expect(result.passed).toBe(true);expect(result.commandGets).toBe(4);
  expect(result.pollObservations.map(v=>v.elapsedMs)).toEqual([1000,4000,7000,11000]);expect(result.totalMs).toBe(11000);
 });
 it('retains first three pending observations and labels fourth foreign response as association failure',async()=>{
  const f=await fixture('FOURTH_FOREIGN'),result=await f.run();expect(result.passed).toBe(false);expect(result.observationFailure).toBe('ASSOCIATION_FAILURE');
  expect(result.pollObservations.map(v=>v.statusClass)).toEqual(['PENDING','PENDING','PENDING','ASSOCIATION_FAILURE']);expect(result.lastVerifiedStatusClass).toBe('PENDING');expect(result.cleanup).toBe('ACKNOWLEDGED');
 });
 it('cannot reuse the human approval for another invocation or UUID',async()=>{const f=await fixture();await f.run();await expect(f.run()).rejects.toThrow('APPROVAL_ALREADY_USED');const next=randomUUID();f.options.packet={...f.options.packet,id:next,profile:bootstrapProfileForCase(next)};await expect(f.run()).rejects.toThrow('APPROVAL_ALREADY_USED');expect(f.network).toHaveBeenCalledTimes(5);});
 it('rejects a floating approval digest and altered sudo/command profile before IO',async()=>{const f=await fixture();expect(()=>bootstrapPacketSchema.parse({...f.options.packet,approvalHash:h})).toThrow();expect(()=>bootstrapPacketSchema.parse({...f.options.packet,profile:{...f.options.packet.profile,commandBodyHash:h}})).toThrow();expect(f.network).not.toHaveBeenCalled();});
 it('rejects an authority that would exceed USD5 including shared testing reserve before approval consumption',async()=>{
  const f=await fixture();f.store.values.get('executionBudgetAuthority/runner-main').combined.qualificationLimitMicroUsd=5000000;
  await expect(f.run()).rejects.toThrow('ALL_IN_TEST_CAP_UNVERIFIED');expect(f.network).not.toHaveBeenCalled();
  expect([...f.store.values.keys()].some(k=>k.startsWith('executionQualificationBootstrapApprovals/'))).toBe(false);
 });
 it('refuses missing prior held liabilities before budget/provider work',async()=>{const f=await fixture();f.store.values.get('executionBudgetMonths/2026-10').heldMicroUsd=0;await expect(f.run()).rejects.toThrow('PRIOR_HOLDS_UNVERIFIED');expect(f.network).not.toHaveBeenCalled();});
 it('real transport timer aborts a hanging command read without hidden network retry',async()=>{const f=await fixture('GET_TIMEOUT');vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});try{const pending=f.run();await f.entered;f.advance(5001);await vi.advanceTimersByTimeAsync(5001);const result=await pending;expect(result.passed).toBe(false);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(f.gets()).toBe(1);expect(result.commandGets).toBe(1);expect(result.observationFailure).toBe('READ_TIMEOUT');expect(f.store.values.get('executionBudgetMonths/2026-10').heldMicroUsd).toBe(600000);}finally{vi.useRealTimers();}});
 it('cleanup remains possible after local observer failure',async()=>{const f=await fixture();const result=await runBootstrapQualification({...f.options,onStage:s=>{if(s==='START')throw Error('private-owned-value');}});expect(result.passed).toBe(false);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(result.observabilityFailed).toBe(true);});
});


describe('actual read counter behind normalized one-shot transport',()=>{
 it('counts omitted/lowercase/uppercase GET and denies fifth actual IO across fresh routes',async()=>{
  const underlying=vi.fn(async()=>new Response('{}',{headers:{'content-type':'application/json'}})),counter=createBootstrapReadCounter(underlying,()=>{}),
   url='https://vercel.com/api/v2/sandboxes/sessions/sbx_owned/cmd/cmd_owned?teamId=team_owned';
  for(const method of [undefined,'get','GET','get']){
   const transport=createVercelPinnedFetch({teamId:'team_owned',projectId:'prj_owned',mode:'READ_ONLY',deadlineMs:at+5000,maxResponseBytes:131072,requests:[{operation:'READ',url}]},counter.fetch,()=>at);
   try{await transport.fetch(url,method===undefined?{}:{method});}finally{transport.close();}
  }
  expect(counter.counts()).toEqual({commandGets:4,fileReads:0});expect(underlying).toHaveBeenCalledTimes(4);
  const fifth=createVercelPinnedFetch({teamId:'team_owned',projectId:'prj_owned',mode:'READ_ONLY',deadlineMs:at+5000,maxResponseBytes:131072,requests:[{operation:'READ',url}]},counter.fetch,()=>at);
  try{await expect(fifth.fetch(url)).rejects.toThrow();}finally{fifth.close();}
  expect(underlying).toHaveBeenCalledTimes(4);expect(counter.counts().commandGets).toBe(4);
 });
 it('counts failed IO before awaiting network and never resets through another route',async()=>{
  const underlying=vi.fn(async()=>{throw Error('owned-network-failure');}),counter=createBootstrapReadCounter(underlying,()=>{});
  await expect(counter.fetch('https://vercel.com/owned')).rejects.toThrow('owned-network-failure');
  expect(counter.counts().commandGets).toBe(1);
 });
});


async function recoveryFixture(){
 const f=await fixture('PASS','40a690f5-309b-49ce-bccd-eb68ad52c57e'),packet=f.options.packet,p=packet.profile,
  old={format:'feedcode-bootstrap-one-case-v1',caseId:packet.id,purposeHash:bootstrapPurpose(p,'201856005390921d940d1b9f48fbad11dd1a14a0ca45a9db9f6502c1a9cb9bdc'),sourceSealHash:'201856005390921d940d1b9f48fbad11dd1a14a0ca45a9db9f6502c1a9cb9bdc',profileHash:bootstrapProfileHash(p)};
 f.store.values.set(`executionQualificationBootstrapApprovals/${approval}`,structuredClone(old));
 f.options.packet=bootstrapPacketSchema.parse({...packet,precreateRecovery:bootstrapPrecreateRecoveryForCase(p)});
 const coverage=f.store.values.get('executionLiabilityAuthority/runner-main');coverage.externalUnknownResolved=false;
 coverage.externalReservationEvidenceHash=metadataHash(f.store.values.get('executionBudgetAuthority/runner-main').combined);
 return {...f,old,oldPath:`executionQualificationBootstrapApprovals/${approval}`,recoveryPath:`executionQualificationBootstrapRecoveries/${approval}`};
}
describe.runIf(Boolean(directory))('exact same-case pre-CREATE recovery; synthetic SDK and actual paid admission',()=>{
 it('preserves immutable original approval and uses singleton recovery for the still-unspent one VM',async()=>{
  const f=await recoveryFixture(),result=await f.run();expect(result.passed).toBe(true);expect(f.store.values.get(f.oldPath)).toEqual(f.old);
  expect(f.store.values.get(f.recoveryPath)).toMatchObject({caseId:f.options.packet.id,originalGuardHash:metadataHash(f.old),sourceSealHash:h,purposeHash:bootstrapPurpose(f.options.packet.profile,h)});
  expect(f.store.values.get('executionBudgetMonths/2026-10')).toMatchObject({heldMicroUsd:600000,spentMicroUsd:0,revision:5});
  await expect(f.run()).rejects.toThrow('RECOVERY_ALREADY_USED');expect(f.network).toHaveBeenCalledTimes(5);
 });
 it('reproduces stale external reserve identity and repairs only coverage hash before any recovery guard',async()=>{
  const f=await recoveryFixture(),combined=f.store.values.get('executionBudgetAuthority/runner-main').combined,coverage=f.store.values.get('executionLiabilityAuthority/runner-main');
  coverage.externalReservationEvidenceHash=metadataHash({...combined,qualificationLimitMicroUsd:9500000});
  await expect(f.run()).rejects.toThrow('GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE');expect(f.store.writes).toEqual([]);expect(f.store.values.has(f.recoveryPath)).toBe(false);
  expect(f.store.values.get('executionBudgetMonths/2026-10')).toMatchObject({heldMicroUsd:500000,spentMicroUsd:0,revision:4});
  coverage.externalReservationEvidenceHash=metadataHash(combined);expect((await f.run()).passed).toBe(true);
 });
 it.each(['Reservations','Capacity','Sessions','START','INPUT','STOP'])('rejects any existing case %s record without recovery or provider IO',async(kind)=>{
  const f=await recoveryFixture(),path=['START','INPUT','STOP'].includes(kind)?`executionQualificationPhases/${f.options.packet.id}--${kind}`:`executionQualification${kind}/${f.options.packet.id}`;
  f.store.values.set(path,{});await expect(f.run()).rejects.toThrow('RECOVERY_EXECUTION_EXISTS');expect(f.store.writes).toEqual([]);expect(f.network).not.toHaveBeenCalled();expect(f.store.values.get(f.oldPath)).toEqual(f.old);
 });
 it.each(['original','hash','disabled','expired-cost','foreign-authority'])('rejects %s preflight and writes nothing',async(kind)=>{
  const f=await recoveryFixture();if(kind==='original')f.store.values.get(f.oldPath).sourceSealHash=h;
  if(kind==='hash')f.options.packet.precreateRecovery!.originalGuardHash=h;
  if(kind==='disabled')f.store.values.get('executionAdmissionControl/runner-main').enabled=false;
  if(kind==='expired-cost')f.store.values.get(`executionQualificationCostBounds/${bootstrapPurpose(f.options.packet.profile,h)}`).expiresAtMs=at-1;
  if(kind==='foreign-authority')f.options.packet.budgetAuthorityRevision='b'.repeat(64);
  await expect(f.run()).rejects.toThrow();expect(f.store.writes).toEqual([]);expect(f.network).not.toHaveBeenCalled();expect(f.store.values.has(f.recoveryPath)).toBe(false);
 });
 it('cannot select a different UUID or original source for this recovery mode',async()=>{
  const f=await recoveryFixture(),id=randomUUID();expect(()=>bootstrapPacketSchema.parse({...f.options.packet,id,profile:bootstrapProfileForCase(id)})).toThrow();
  expect(()=>bootstrapPacketSchema.parse({...f.options.packet,precreateRecovery:{...f.options.packet.precreateRecovery,originalSourceSealHash:h}})).toThrow();
  expect(f.network).not.toHaveBeenCalled();
 });
});
