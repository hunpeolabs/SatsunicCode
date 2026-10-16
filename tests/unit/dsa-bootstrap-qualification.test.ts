import {randomUUID} from 'node:crypto';
import {describe,it,expect,vi} from 'vitest';
import type {Firestore} from 'firebase-admin/firestore';
import {bootstrapResultSchema,bootstrapProfileForCase,bootstrapProfileHash,bootstrapPurpose,bootstrapPacketSchema,bootstrapCommand,createBootstrapReadCounter,runBootstrapQualification,loadPinnedVercelSdk,createVercelQualificationBudget} from '../../functions/src/execution/vercel-bootstrap-qualification-entry';
import {vercelProviderScopeHash} from '../../functions/src/execution/vercel-identity';
import {createVercelPinnedFetch} from '../../functions/src/execution/vercel-transport';
import {metadataHash} from '../../functions/src/execution/proofs';
const directory=process.env.DSA_VERCEL_SDK_CANDIDATE,h='a'.repeat(64),at=Date.UTC(2026,9,14),sid='sbx_owned',cid='cmd_owned',approval='0bbfe9c2575f309cf88a515c2ffc95f237486c802cd3d3a49e9fe6c1c3aa6355';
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
  'executionBudgetMonths/2026-10':{month:'2026-10',heldMicroUsd:1000000,spentMicroUsd:0,revision:10,initializationEvidenceHash:h},
  'executionQualificationBudgetMonths/2026-10':{format:'vercel-qualification-budget-v1',month:'2026-10',providerScopeHash:scope,heldMicroUsd:1000000,spentMicroUsd:0,revision:10,initializationEvidenceHash:h},
  'executionAdmissionControl/runner-main':{format:'v1',revision:1,enabled:true,overrunLatched:false},
  'executionLiabilities/runner-main':{format:'v1',generationHash:h,revision:1,openByOriginMonth:{},allocationReviewRevision:0},
  'executionLiabilityAuthority/runner-main':{format:'v1',generationHash:h,coveredBillingMonth:'2026-10',coverage:'COMPLETE',externalUnknownResolved:true,externalEvidenceHash:h,clearedAllocationReviewRevision:0,budgetAuthorityRevision:h,periodExpenseEvidenceHash:h,verifiedAtMs:at-1000,expiresAtMs:at+120000},
  [`executionQualificationCostBounds/${purpose}`]:{format:'vercel-qualification-cost-bound-v1',purposeHash:purpose,providerScopeHash:scope,grossUpperBoundMicroUsd:100000,currency:'USD',coverage:'REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES',evidenceHash:h,verifiedAtMs:at-1000,expiresAtMs:at+120000}
 }))store.values.set(path,value);
 store.onWrite=(path,value)=>{if(kind==='LATE_READ_OPEN'&&path.endsWith('--START')&&value.state==='ACKNOWLEDGED')tick=40000;};
 const session=(status='running')=>({id:sid,memory:2048,vcpus:1,region:'sin1',timeout:60000,status,requestedAt:at,startedAt:at,createdAt:at,updatedAt:at,cwd:'/opt/satscode',networkPolicy:{mode:'deny-all'}}),
  command=(exitCode:number|null)=>({id:cid,name:'/usr/local/bin/python3.13',args:bootstrapCommand(id).args,cwd:'/opt/satscode',sessionId:sid,exitCode,startedAt:at,...(exitCode===null?{}:{durationMs:73})});
 const metadata={format:'feedcode-cgroup-management-empty-result-v1',nonce:id,uids:[0,0,0],linux:true,experiment:{"stage":"DISABLE_MEMORY","outcome":"EMPTY_GROUP_CONFIG_OBSERVED","failure":"NONE","firstFailedStage":null,"lastVerifiedStage":"DISABLE_MEMORY","snapshotCount":2,"parentEmptyCheckCount":8,"parentDirectReadCount":10,"learnerEmptyCheckCount":6,"migrationAttempts":2,"movedCount":2,"moveAcknowledgedCount":2,"sourceWitnessesChecked":true,"atomicSourceGuarantee":false,"originalTopologyRestored":false,"managementRestoration":"NOT_ATTEMPTED_DISPOSABLE_STOP","ownershipAttested":"NOT_VERIFIED","commandServiceSurvival":"NOT_VERIFIED_BY_GUEST","managementCreated":true,"selfMoved":true,"memoryAttempted":true,"memoryVerified":true,"learnerCreated":true,"emptyConfigObserved":true,"learnerRemoved":true,"controllerRestoration":"RESTORED","mutationUncertain":false,"baselineHash":"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855","phasesMs":{},"operations":{"CREATE_MANAGEMENT":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"SELF_IN_MANAGEMENT":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"MIGRATING_MANAGEMENT":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"ENABLE_MEMORY":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"CREATE_LEARNER":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"MEMORY_MAX":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"MEMORY_SWAP":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"OOM_GROUP":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"REMOVE_LEARNER":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false},"DISABLE_MEMORY":{"attempted":true,"acknowledged":true,"verified":true,"uncertain":false}},"durationMs":1,"durationSeconds":0.001}};
 const network=vi.fn(async(input:any,init:any)=>{const url=String(input),body=init?.body?JSON.parse(init.body):undefined;
  const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
  if(url.includes('/v3/sandboxes'))return json({sandbox:{name:kind==='FOREIGN_CREATE'?'foreign':body.name,image:profile.imageReference.slice('vcr.vercel.com/'.length),persistent:false,currentSessionId:sid,status:'running',createdAt:at,updatedAt:at},session:session(),routes:[]});
  if(url.includes('/stdin'))throw Error('INPUT_MUST_NEVER_RUN');
  if(url.includes('/stop'))return json({session:session(kind==='BAD_STOP'?'running':'stopped')});
  if(url.includes('/fs/read')){
   if(kind==='RESULT404')return new Response(null,{status:404});if(kind==='OVERSIZE_RESULT')return new Response('x'.repeat(4097));
   return new Response(JSON.stringify({...metadata,...(kind==='WRONG_NONCE'?{nonce:randomUUID()}:{}),...(kind==='FALSE_SUCCESS'?{experiment:{...metadata.experiment,emptyConfigObserved:false}}:{}),...(kind==='GROUP_FAILED'?{experiment:{...metadata.experiment,emptyConfigObserved:false,outcome:'FAILED_KNOWN',failure:'GUARD_REJECTED',firstFailedStage:'PARENT_EMPTY'}}:{})}),{headers:{'content-type':'application/octet-stream'}});
  }
  if(init?.method==='GET'){
   gets++;const waited=new URL(url).searchParams.get('wait')==='true';if(kind!=='COMPARE_SNAPSHOT')expect(waited).toBe(true);if(kind==='LATENCY_VISIBLE9')tick+=1000;if(kind==='GET_TIMEOUT'){notifyEntered();return await new Promise<Response>((_resolve,reject)=>{init.signal.addEventListener('abort',()=>reject(Error('owned-network-aborted')),{once:true});});}if(kind==='GET500')return json({error:{code:'internal_error',message:'private-owned-value'}},500);
   if(kind==='LATE_GET')tick=46000;if(kind==='HTTP_WORK')tick+=1000;if(kind==='PAST_STOP')tick=61000;
   if(kind==='FOREIGN_COMPLETION')return json({command:{...command(0),args:['foreign']}});
   return json({command:command((kind==='COMPARE_SNAPSHOT'&&!waited)||kind==='PENDING'||kind==='LATE_READ_OPEN'||kind==='FOURTH_FOREIGN'||(kind==='DELAYED3'&&tick<3000)||(kind==='DELAYED9'&&tick<9000)||(kind==='LATENCY_VISIBLE9'&&tick<9000)?null:kind==='NON_ROOT'?77:kind==='UNSAFE_CONTEXT'?78:kind==='GROUP_FAILED'?79:0)});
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

describe.runIf(Boolean(directory))('one completion wait on original captured command; pinned SDK synthetic HTTP only',()=>{
 it('observes numeric completion once with no plain status/log/input and retains all bindings/hold',async()=>{
  const f=await fixture(),p=f.options.packet.profile,result=await f.run();expect(result.passed).toBe(true);expect(result.cleanup).toBe('ACKNOWLEDGED');
  expect(result.commandGets).toBe(1);expect(result.fileReads).toBe(1);expect(result.completionObserved).toBe(true);expect(result.completionProtocol).toBe('SDK_WAIT_TRUE_ONCE_V1');
  expect(result.metadata?.experiment.emptyConfigObserved).toBe(true);expect(p.diagnosticMode).toBe('OWNED_VM_MANAGEMENT_EMPTY_LEARNER');expect(result.providerCommandDurationMs).toBe(73);expect(bootstrapProfileHash(p)).toBe(metadataHash(p));expect(result.profileHash).toBe(bootstrapProfileHash(p));expect(result.purposeHash).toBe(bootstrapPurpose(p,h));expect(result.commandBodyHash).toBe(p.commandBodyHash);expect(result.verifiedCommandReceiptHash).toMatch(/^[a-f0-9]{64}$/);
  expect(result.pollObservations.map(v=>v.statusClass)).toEqual(['EXIT_ZERO']);expect(result.inputDeliveries).toBe(0);expect(result.metadata?.uids).toEqual([0,0,0]);
  expect(f.network).toHaveBeenCalledTimes(5);const get=f.network.mock.calls.find(([,init])=>init?.method==='GET')!;
  expect(String(get[0])).toBe(`https://vercel.com/api/v2/sandboxes/sessions/${sid}/cmd/${cid}?teamId=${p.target.teamId}&wait=true`);
  for(const key of ['executionBudgetMonths/2026-10','executionQualificationBudgetMonths/2026-10'])expect(f.store.values.get(key)).toMatchObject({heldMicroUsd:1100000,spentMicroUsd:0});
  expect([...f.store.values.keys()].some(k=>/executionQualifications\/|--INPUT$/.test(k))).toBe(false);
 });
 it('rejects contradictory guard observations and fabricated unknowns',async()=>{
  const f=await fixture();const result=await runBootstrapQualification(f.options);const valid=result.metadata!;
  expect(bootstrapResultSchema.safeParse(valid).success).toBe(true);
  for(const delta of [{snapshotCount:0,parentEmptyCheckCount:0,parentDirectReadCount:0,learnerEmptyCheckCount:0,migrationAttempts:0,movedCount:0,moveAcknowledgedCount:0},{operations:{...valid.experiment.operations,MIGRATING_MANAGEMENT:{attempted:true,acknowledged:true,verified:false,uncertain:true}},mutationUncertain:false},{atomicSourceGuarantee:true},{originalTopologyRestored:true},{parentDirectReadCount:11},{migrationAttempts:1},{parentEmptyCheckCount:9},{durationSeconds:10},{controllerRestoration:'RESTORED',operations:{...valid.experiment.operations,DISABLE_MEMORY:{attempted:false,acknowledged:false,verified:false,uncertain:false}}},{mutationUncertain:true},{emptyConfigObserved:false}])expect(bootstrapResultSchema.safeParse({...valid,experiment:{...valid.experiment,...delta}}).success).toBe(false);
  expect(Buffer.byteLength(JSON.stringify(bootstrapCommand(f.options.packet.id)))+16384).toBeLessThanOrEqual(131072);
 });
 it('demonstrates actual SDK plain snapshot versus returned completed result without ambient fetch',async()=>{
  const f=await fixture('COMPARE_SNAPSHOT'),sdk=f.options.sdk,p=f.options.packet.profile,ambient=vi.spyOn(globalThis,'fetch').mockRejectedValue(Error('AMBIENT_FORBIDDEN'));
  try{const box=await sdk.create({teamId:p.target.teamId,projectId:p.target.projectId,token:'owned-opaque',image:p.imageReference,name:'dsa-owned',persistent:false,networkPolicy:'deny-all',resources:{vcpus:1},timeout:60000,region:'sin1',fetch:f.options.network}) as any;
   const session=box.currentSession(),body=bootstrapCommand(f.options.packet.id),cmd=await session.runCommand({cmd:body.command,args:body.args,cwd:body.cwd,sudo:false,stdin:false,detached:true});
   expect((await session.getCommand(cid)).exitCode).toBeNull();const completed=await cmd.wait({signal:new AbortController().signal});expect(completed.exitCode).toBe(0);expect(cmd.exitCode).toBeNull();expect(ambient).not.toHaveBeenCalled();
  }finally{ambient.mockRestore();}
 });
 it.each(['START400','OVERSIZE_COMMAND','FOREIGN_ARGS','FOREIGN_COMPLETION','GET500','NON_ROOT','UNSAFE_CONTEXT','PENDING','WRONG_NONCE','FALSE_SUCCESS','RESULT404','OVERSIZE_RESULT','GROUP_FAILED','LATE_GET'])('fails %s without extra wait/input or released money',async(kind)=>{
  const f=await fixture(kind),result=await f.run();expect(result.passed).toBe(false);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(result.commandGets).toBeLessThanOrEqual(1);expect(result.fileReads).toBeLessThanOrEqual(1);expect(result.inputDeliveries).toBe(0);
  expect(JSON.stringify(result)).not.toContain('private-owned-value');expect(f.store.values.get('executionBudgetMonths/2026-10').heldMicroUsd).toBe(1100000);
  if(kind==='GET500'){expect(f.gets()).toBe(1);expect(result.observationFailure).toBe('HTTP_FAILURE');}
  if(kind==='PENDING'){expect(result.observationFailure).toBe('COMPLETION_SCHEMA_FAILURE');expect(result.fileReads).toBe(0);}
  if(kind==='FOREIGN_COMPLETION')expect(result.observationFailure).toBe('ASSOCIATION_FAILURE');
  if(kind==='NON_ROOT'){expect(result.exitClass).toBe('NON_ROOT');expect(result.fileReads).toBe(0);}
  if(kind==='GROUP_FAILED')expect(result.metadata?.experiment.outcome).toBe('FAILED_KNOWN');
 });
 it.each(['FOREIGN_CREATE','BAD_STOP','PAST_STOP'])('retains capacity/fullhold on %s uncertainty',async(kind)=>{const f=await fixture(kind),result=await f.run();expect(result.passed).toBe(false);expect(result.cleanup).toBe('UNKNOWN');expect([...f.store.values].find(([k])=>k.startsWith('executionGlobalSlots/'))![1].state).toBe('HELD');});
 it('aborts a hanging wait with same signal and no hidden network retry or root read',async()=>{
  const f=await fixture('GET_TIMEOUT');vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});try{const pending=f.run();await f.entered;f.advance(5001);await vi.advanceTimersByTimeAsync(5001);const result=await pending;
   expect(result.passed).toBe(false);expect(result.cleanup).toBe('ACKNOWLEDGED');expect(result.commandGets).toBe(1);expect(f.gets()).toBe(1);expect(result.fileReads).toBe(0);expect(result.observationFailure).toBe('READ_TIMEOUT');
  }finally{vi.useRealTimers();}
 });
 it('refuses reuse of completed historical cases and any precreate recovery field',async()=>{const f=await fixture();for(const id of ['5883ee27-4670-41a6-9ee9-e32ec07e9e30','bbee37bd-c658-4020-b90a-d08e4e2f977e','aae87d76-06d9-49c1-a033-c6688ae439f1','a7c97e24-97b3-4c0e-87a7-78f3bf271ac1','40a690f5-309b-49ce-bccd-eb68ad52c57e','607e8e8d-b4bd-4e06-8dbd-565bee9d95b4'])expect(()=>bootstrapPacketSchema.parse({...f.options.packet,id,profile:bootstrapProfileForCase(id)})).toThrow();expect(()=>bootstrapPacketSchema.parse({...f.options.packet,precreateRecovery:{}})).toThrow();expect(f.network).not.toHaveBeenCalled();});
 it('cannot consume the new human receipt for a second UUID or invocation',async()=>{const f=await fixture();await f.run();await expect(f.run()).rejects.toThrow('APPROVAL_ALREADY_USED');const id=randomUUID();f.options.packet={...f.options.packet,id,profile:bootstrapProfileForCase(id)};await expect(f.run()).rejects.toThrow('APPROVAL_ALREADY_USED');expect(f.network).toHaveBeenCalledTimes(5);});
 it('preflights actual coverage hash and cost before consuming approval',async()=>{const f=await fixture(),coverage=f.store.values.get('executionLiabilityAuthority/runner-main');coverage.externalUnknownResolved=false;coverage.externalReservationEvidenceHash=h;
  await expect(f.run()).rejects.toThrow('GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE');expect(f.store.writes).toEqual([]);expect(f.network).not.toHaveBeenCalled();
  coverage.externalReservationEvidenceHash=metadataHash(f.store.values.get('executionBudgetAuthority/runner-main').combined);expect((await f.run()).passed).toBe(true);
 });
 it('rejects cap/exposure mismatch and insufficient retained prior holds before guard',async()=>{const f=await fixture();f.store.values.get('executionBudgetAuthority/runner-main').combined.qualificationLimitMicroUsd=5000000;await expect(f.run()).rejects.toThrow('ALL_IN_TEST_CAP_UNVERIFIED');expect(f.store.writes).toEqual([]);f.store.values.get('executionBudgetAuthority/runner-main').combined.qualificationLimitMicroUsd=4500000;f.store.values.get('executionBudgetMonths/2026-10').heldMicroUsd=500000;await expect(f.run()).rejects.toThrow('PRIOR_HOLDS_UNVERIFIED');expect(f.store.writes).toEqual([]);});
 it('still cleans up when observer callback fails after CREATE',async()=>{const f=await fixture(),result=await runBootstrapQualification({...f.options,onStage:s=>{if(s==='START')throw Error('private-owned');}});expect(result.passed).toBe(false);expect(result.cleanup).toBe('ACKNOWLEDGED');});
});

describe('completion actual IO count independent of method spelling',()=>{
 it.each([undefined,'get','GET'])('counts %s once through actual one-shot transport; second route denied',async(method)=>{
  const underlying=vi.fn(async()=>new Response('{}',{headers:{'content-type':'application/json'}})),counter=createBootstrapReadCounter(underlying,()=>{}),url='https://vercel.com/api/v2/sandboxes/sessions/sbx_owned/cmd/cmd_owned?teamId=team_owned&wait=true';
  const make=()=>createVercelPinnedFetch({teamId:'team_owned',projectId:'prj_owned',mode:'READ_ONLY',deadlineMs:at+5000,maxResponseBytes:131072,requests:[{operation:'READ',url}]},counter.fetch,()=>at);
  const first=make();try{await first.fetch(url,method===undefined?{}:{method});}finally{first.close();}const second=make();try{await expect(second.fetch(url)).rejects.toThrow();}finally{second.close();}expect(underlying).toHaveBeenCalledTimes(1);expect(counter.counts().commandGets).toBe(1);
 });
});
