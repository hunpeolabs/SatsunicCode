import {createHash} from 'node:crypto';
import {z} from 'zod/v3';
import type {Firestore} from 'firebase-admin/firestore';
import probeSource from '../../runner/qualification-bootstrap-probe.py?raw';
import {isPinnedVercelSdk,type PinnedVercelSdk} from './vercel-sdk';
import {createVercelQualificationBudget,isVercelQualificationBudget,admitVercelQualification} from './vercel-qualification-budget';
import {createVercelPinnedFetch,type VercelRequestPlan} from './vercel-transport';
import {vercelTargetSchema,matchesPinnedVercelImage} from './vercel-identity';
import {metadataHash,requirePaidAdmission} from './proofs';
import {requireBudgetProviderScope} from './budget';
import {vercelProviderScopeHash} from './vercel-identity';
import {qualificationFailureDiagnostic} from './vercel-qualification-diagnostics';
export {loadPinnedVercelSdk} from './vercel-sdk';
export {createVercelQualificationBudget} from './vercel-qualification-budget';
const hash=(v:string)=>createHash('sha256').update(v).digest('hex'),sha=z.string().regex(/^[a-f0-9]{64}$/),uuid=z.string().uuid(),id=z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const imageDigest='7e98e6cae604d043340c83bf13fa3a5f400e458a44952b7341fe110e03a0e402',
 imageReference='vcr.vercel.com/hunpeolabs/feedcode-dsa/feedcode-json@sha256:'+imageDigest,
 sdkPin='3aa1a0444f3ede9f052b88a807795ca2f8571974308b79c103e382ea5e5cdaa0',
 target=vercelTargetSchema.parse({provider:'vercel-sandbox',firebaseProject:'satsuniccode',teamId:'team_dtLGNjdUdVHnPLE22vOJlugW',projectId:'prj_4AsB83CJcDdimYUe6aqieEoOWoIt'});
if(typeof probeSource!=='string'||Buffer.byteLength(probeSource)>16384||/[^\x09\x0a\x20-\x7e]/.test(probeSource))throw Error('BOOTSTRAP_PROBE_SOURCE_INVALID');
export const bootstrapProbeSourceHash=hash(probeSource);
export function bootstrapCommand(caseId:string){uuid.parse(caseId);return {command:'/usr/local/bin/python3.13',args:['-I','-c',probeSource,caseId],cwd:'/opt/satscode',env:{},sudo:false};}
export const bootstrapProfileSchema=z.object({format:z.literal('feedcode-vercel-bootstrap-probe-profile-v1'),caseId:uuid,target:vercelTargetSchema,
 imageReference:z.literal(imageReference),imageDigest:z.literal(imageDigest),sdkVersion:z.literal('3.8.0'),sdkSourcePinHash:z.literal(sdkPin),
 probeHash:z.literal(bootstrapProbeSourceHash),commandBodyHash:sha,memoryModuleHash:z.literal('9e3d17b9e3d32465032c58c4074139d2778131980763ebaea2cf9d47bd6ae802'),
 region:z.literal('sin1'),vcpus:z.literal(1),memoryMiB:z.literal(2048),timeoutMs:z.literal(60000),networkPolicy:z.literal('deny-all'),
 emptyOwnedGroup:z.literal('REQUIRED'),commandResponseCap:z.literal(131072),resultCap:z.literal(4096),maxCommandGets:z.literal(4),maxFileReads:z.literal(4),readBudgetMs:z.literal(15000),pollScheduleMs:z.tuple([z.literal(0),z.literal(3000),z.literal(6000),z.literal(10000)])}).strict()
 .refine(p=>metadataHash(p.target)===metadataHash(target)&&p.commandBodyHash===hash(JSON.stringify(bootstrapCommand(p.caseId))),'BOOTSTRAP_PROFILE_MISMATCH');
export type BootstrapProfile=z.infer<typeof bootstrapProfileSchema>;
export function bootstrapProfileForCase(caseId:string):BootstrapProfile{return bootstrapProfileSchema.parse({format:'feedcode-vercel-bootstrap-probe-profile-v1',caseId,target,
 imageReference,imageDigest,sdkVersion:'3.8.0',sdkSourcePinHash:sdkPin,probeHash:bootstrapProbeSourceHash,commandBodyHash:hash(JSON.stringify(bootstrapCommand(caseId))),
 memoryModuleHash:'9e3d17b9e3d32465032c58c4074139d2778131980763ebaea2cf9d47bd6ae802',region:'sin1',vcpus:1,memoryMiB:2048,timeoutMs:60000,
 networkPolicy:'deny-all',emptyOwnedGroup:'REQUIRED',commandResponseCap:131072,resultCap:4096,maxCommandGets:4,maxFileReads:4,readBudgetMs:15000,pollScheduleMs:[0,3000,6000,10000]});}
const originalCase='40a690f5-309b-49ce-bccd-eb68ad52c57e',originalSource='201856005390921d940d1b9f48fbad11dd1a14a0ca45a9db9f6502c1a9cb9bdc';
const recoverySchema=z.object({format:z.literal('feedcode-bootstrap-precreate-recovery-v1'),originalGuardHash:sha,originalSourceSealHash:z.literal(originalSource)}).strict();
export const bootstrapPacketSchema=z.object({format:z.literal('feedcode-bootstrap-qualification-packet-v1'),id:uuid,profile:bootstrapProfileSchema,
 sourceSealHash:sha,expectedSdkPinHash:z.literal(sdkPin),credentialScopeEvidenceHash:sha,budgetAuthorityRevision:sha,approvalHash:z.literal('b6875f0a4fa9cb2572e9a3c3cacb75948c871e1a4801d7ee8b2a50b8238da722'),
 amountMicroUsd:z.literal(100000),precreateRecovery:recoverySchema.optional()}).strict().refine(p=>!p.precreateRecovery||p.id===originalCase,'BOOTSTRAP_RECOVERY_CASE_MISMATCH').refine(p=>p.id===p.profile.caseId,'BOOTSTRAP_CASE_MISMATCH');
export function bootstrapProfileHash(profile:BootstrapProfile){return metadataHash(bootstrapProfileSchema.parse(profile));}
export function bootstrapPurpose(profile:BootstrapProfile,sourceSealHash:string){sha.parse(sourceSealHash);return metadataHash({format:'feedcode-bootstrap-identity-probe-v1',
 profileHash:bootstrapProfileHash(profile),sourceSealHash,case:'ROOT_GUARD_REQUIRED_EMPTY_GROUP',sdkPin});}
export function bootstrapPrecreateRecoveryForCase(profile:BootstrapProfile){
 if(profile.caseId!==originalCase)return undefined;
 const oldGuard={format:'feedcode-bootstrap-one-case-v1',caseId:originalCase,purposeHash:bootstrapPurpose(profile,originalSource),sourceSealHash:originalSource,profileHash:bootstrapProfileHash(profile)};
 return recoverySchema.parse({format:'feedcode-bootstrap-precreate-recovery-v1',originalGuardHash:metadataHash(oldGuard),originalSourceSealHash:originalSource});
}
const groupSchema=z.object({membershipValid:z.boolean(),memoryControllerEnabled:z.boolean(),created:z.boolean(),configured:z.boolean(),empty:z.boolean(),removed:z.boolean(),failure:z.enum(['NONE','NOT_CHECKED','MEMBERSHIP_UNAVAILABLE','MEMORY_CONTROLLER_UNAVAILABLE','MEMORY_MODULE_INVALID','GROUP_CONFIGURATION_FAILED','GROUP_NOT_EMPTY','GROUP_CLEANUP_UNCERTAIN'])}).strict();
export const bootstrapResultSchema=z.object({format:z.literal('feedcode-bootstrap-probe-result-v1'),nonce:uuid,uids:z.tuple([z.literal(0),z.literal(0),z.literal(0)]),
 linux:z.literal(true),sudoBinary:z.boolean(),sudoPackageInstalled:z.boolean(),ubuntuAccount:z.boolean(),cgroup:groupSchema,
 outcome:z.enum(['PASSED_METADATA_ONLY','FAILED'])}).strict().refine(r=>r.outcome!=='PASSED_METADATA_ONLY'||(r.cgroup.failure==='NONE'&&[r.cgroup.membershipValid,r.cgroup.memoryControllerEnabled,r.cgroup.created,r.cgroup.configured,r.cgroup.empty,r.cgroup.removed].every(Boolean)),'BOOTSTRAP_INVALID_SUCCESS');
const commandSchema=z.object({id,name:z.literal('/usr/local/bin/python3.13'),args:z.array(z.string()),cwd:z.literal('/opt/satscode'),sessionId:id,
 exitCode:z.number().int().nullable(),durationMs:z.number().nonnegative().optional(),startedAt:z.number().positive()}).strict();
type Session={sessionId:string;runCommand(p:unknown):Promise<{cmdId:string}>;getCommand(id:string):Promise<unknown>;readFileToBuffer(p:unknown):Promise<Buffer|null>;stop():Promise<unknown>};
type PollStatus='READ_DISPATCHED'|'PENDING'|'EXIT_ZERO'|'EXIT_NON_ROOT'|'EXIT_UNSAFE_CONTEXT'|'EXIT_PROBE_FAILED'|'UNEXPECTED_EXIT'|'HTTP_FAILURE'|'SDK_SCHEMA_FAILURE'|'LOCAL_SCHEMA_FAILURE'|'ASSOCIATION_FAILURE'|'NETWORK_OR_BOUNDARY_FAILURE'|'READ_DEADLINE'|'READ_TIMEOUT';
type PollObservation={ordinal:number;elapsedMs:number;statusClass:PollStatus;verifiedCommandReceiptHash?:string};
/** Counts actual transport IO, independent of SDK method spelling/retries. */
export function createBootstrapReadCounter(network:typeof globalThis.fetch,beforeIO:()=>void){
 let commandGets=0,fileReads=0;
 const fetch:typeof globalThis.fetch=async(input,init)=>{
  beforeIO();const method=(init?.method??'GET').toUpperCase();
  if(method==='GET'){if(commandGets>=4)throw Error('BOOTSTRAP_GET_LIMIT');commandGets++;}
  else if(String(input).includes('/fs/read')){if(fileReads>=4)throw Error('BOOTSTRAP_FILE_LIMIT');fileReads++;}
  return network(input,init);
 };
 return Object.freeze({fetch,counts:()=>Object.freeze({commandGets,fileReads})});
}
export async function runBootstrapQualification(options:Readonly<{db:Firestore;sdk:PinnedVercelSdk;budget:ReturnType<typeof createVercelQualificationBudget>;
 packet:z.infer<typeof bootstrapPacketSchema>;token:string;network:typeof globalThis.fetch;clock?:()=>number;monotonic?:()=>number;pause?:(ms:number)=>Promise<void>;onStage?:(s:string)=>void}>){
 const packet=bootstrapPacketSchema.parse(options.packet),p=packet.profile,clock=options.clock??Date.now,mono=options.monotonic??(()=>performance.now()),pause=options.pause??(ms=>new Promise(r=>setTimeout(r,ms)));
 if(!isPinnedVercelSdk(options.sdk)||!isVercelQualificationBudget(options.budget)||options.sdk.sourcePinHash!==sdkPin||!options.token||options.token.split('.').length===3)throw Error('BOOTSTRAP_AUTHORITY_UNAVAILABLE');
 const body=bootstrapCommand(packet.id),expectedArgs=body.args;
 if(6*Buffer.byteLength(probeSource)+16384>131072||Buffer.byteLength(JSON.stringify(body))>131072)throw Error('BOOTSTRAP_COMMAND_ENVELOPE_INVALID');
 const purpose=bootstrapPurpose(p,packet.sourceSealHash),profileHash=bootstrapProfileHash(p);
 // A single approval cannot fund a different UUID or a second invocation.
 await options.db.runTransaction(async tx=>{const ref=options.db.doc(`executionQualificationBootstrapApprovals/${packet.approvalHash}`),old=await tx.get(ref),recovery=packet.precreateRecovery;
  if(!recovery&&old.exists)throw Error('BOOTSTRAP_APPROVAL_ALREADY_USED');
  const month=new Date(clock()).toISOString().slice(0,7),prior=await Promise.all([tx.get(options.db.doc(`executionBudgetMonths/${month}`)),tx.get(options.db.doc(`executionQualificationBudgetMonths/${month}`)),tx.get(options.db.doc('executionBudgetAuthority/runner-main'))]);
  if(prior.slice(0,2).some(row=>{const n=row.data()?.heldMicroUsd;return !Number.isSafeInteger(n)||n<500000;}))throw Error('BOOTSTRAP_PRIOR_HOLDS_UNVERIFIED');
  const subcap=prior[2]!.data()?.combined?.qualificationLimitMicroUsd;
  if(!Number.isSafeInteger(subcap)||subcap<100000||subcap>4500000)throw Error('BOOTSTRAP_ALL_IN_TEST_CAP_UNVERIFIED');
  if(recovery){
   const expected=bootstrapPrecreateRecoveryForCase(p);
   if(!expected||!old.exists||metadataHash(recovery)!==metadataHash(expected)||metadataHash(old.data())!==recovery.originalGuardHash)throw Error('BOOTSTRAP_RECOVERY_ORIGINAL_MISMATCH');
   const recoveryRef=options.db.doc(`executionQualificationBootstrapRecoveries/${packet.approvalHash}`),previous=await tx.get(recoveryRef);
   if(previous.exists)throw Error('BOOTSTRAP_RECOVERY_ALREADY_USED');
   const absentPaths=[`executionQualificationReservations/${packet.id}`,`executionQualificationCapacity/${packet.id}`,`executionQualificationSessions/${packet.id}`,
    ...['START','INPUT','STOP'].map(phase=>`executionQualificationPhases/${packet.id}--${phase}`)];
   const execution=await Promise.all(absentPaths.map(path=>tx.get(options.db.doc(path))));
   if(execution.some(row=>row.exists))throw Error('BOOTSTRAP_RECOVERY_EXECUTION_EXISTS');
   const extra=await Promise.all(['executionAdmissionControl/runner-main','executionLiabilities/runner-main','executionLiabilityAuthority/runner-main',`executionQualificationCostBounds/${purpose}`].map(path=>tx.get(options.db.doc(path))));
   const at=clock(),raw={authority:prior[2]!.data(),month:prior[0]!.data(),admission:extra[0]!.data(),liabilities:extra[1]!.data(),liabilityAuthority:extra[2]!.data()},admission=requirePaidAdmission(raw,at),scope=vercelProviderScopeHash(target);
   requireBudgetProviderScope(admission.authority,scope);
   if(admission.authority.revision!==packet.budgetAuthorityRevision)throw Error('QUALIFICATION_AUTHORITY_CHANGED');
   const cost=z.object({format:z.literal('vercel-qualification-cost-bound-v1'),purposeHash:z.literal(purpose),providerScopeHash:z.literal(scope),grossUpperBoundMicroUsd:z.number().int().positive().max(100000),currency:z.literal('USD'),coverage:z.literal('REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES'),evidenceHash:sha,verifiedAtMs:z.number().int().positive(),expiresAtMs:z.number().int().positive()}).strict().parse(extra[3]!.data());
   if(cost.verifiedAtMs>at||cost.expiresAtMs<=at||cost.expiresAtMs<=cost.verifiedAtMs||cost.expiresAtMs-cost.verifiedAtMs>7200000)throw Error('QUALIFICATION_COST_BOUND_UNAVAILABLE');
   admitVercelQualification(raw.month,raw.authority,prior[1]!.data(),100000,at,target);
   tx.create(recoveryRef,{format:'feedcode-bootstrap-precreate-recovery-guard-v1',caseId:packet.id,approvalHash:packet.approvalHash,originalGuardHash:recovery.originalGuardHash,
    originalSourceSealHash:originalSource,originalPurposeHash:bootstrapPurpose(p,originalSource),sourceSealHash:packet.sourceSealHash,purposeHash:purpose,profileHash});
  }else tx.create(ref,{format:'feedcode-bootstrap-one-case-v1',caseId:packet.id,purposeHash:purpose,sourceSealHash:packet.sourceSealHash,profileHash});
 });
 options.onStage?.('RESERVE');await options.budget.reserve(packet.id,purpose,packet.amountMicroUsd);
 const consumed=await options.budget.consume(packet.id),hold=options.budget.take(consumed.permit);
 if(hold.purposeHash!==purpose)throw Error('BOOTSTRAP_PURPOSE_CHANGED');
 const opened=mono(),workCutoff=opened+45000,hardCutoff=opened+60000,phasesMs:Record<string,number>={},url=(path:string)=>`https://vercel.com/api${path}?teamId=${target.teamId}`,
 name=`dsa-${hold.dispatchId.slice(0,59)}`;
 let requestDeadlineWall=Infinity,activeReadCutoff=Infinity,verifiedCommandReceiptHash:string|undefined,readOpened=0,currentPoll:PollObservation|undefined,
  observationFailure:PollStatus|'PENDING_EXHAUSTED'|undefined,lastVerifiedStatusClass:PollStatus|undefined;
 const pollObservations:PollObservation[]=[];
 let boundary:ReturnType<typeof createVercelPinnedFetch>|undefined,observation:unknown,session:Session|undefined,associated=false,stage='CREATE',
 cleanup:'UNKNOWN'|'ACKNOWLEDGED'='UNKNOWN',failedStage:string|undefined,failure:ReturnType<typeof qualificationFailureDiagnostic>|undefined,exitClass='UNKNOWN',passed=false,
 result:z.infer<typeof bootstrapResultSchema>|undefined,observabilityFailed=false;
 const observe=(value:string,clean=false)=>{stage=value;try{options.onStage?.(value);}catch{observabilityFailed=true;if(!clean)throw Error('BOOTSTRAP_OBSERVABILITY_FAILED');}};
 const check=(cutoff=workCutoff)=>{if(mono()<opened||mono()>=cutoff)throw Error('BOOTSTRAP_DEADLINE');};
 const readCounter=createBootstrapReadCounter(options.network,()=>check(stage==='STOP'?hardCutoff:Math.min(workCutoff,activeReadCutoff))),network=readCounter.fetch;
 const routed:typeof globalThis.fetch=async(input,init)=>{if(!boundary)throw Error('BOOTSTRAP_ROUTE_CLOSED');const response=await boundary.fetch(input,init);
  if(response.headers.get('content-type')?.includes('application/json')){try{observation=await response.clone().json();}catch{observation=undefined;}}
  if(!response.ok&&response.status!==404)failure??=qualificationFailureDiagnostic({response,json:observation});return response;};
 const route=(operation:VercelRequestPlan['requests'][number]['operation'],path:string,raw?:string,cap=131072,clean=false)=>{
  check(clean?hardCutoff:Math.min(workCutoff,activeReadCutoff));boundary?.close();observation=undefined;
  const remaining=Math.floor((clean?hardCutoff:Math.min(workCutoff,activeReadCutoff))-mono()),milliseconds=Math.min(clean?15000:operation==='CREATE'?15000:5000,remaining);
  if(milliseconds<=0)throw Error('BOOTSTRAP_DEADLINE');requestDeadlineWall=clock()+milliseconds;boundary=createVercelPinnedFetch({teamId:target.teamId,projectId:target.projectId,
   mode:['READ','READ_FILE'].includes(operation)?'READ_ONLY':'FENCED_MUTATION',deadlineMs:requestDeadlineWall,maxResponseBytes:cap,
   requests:[{operation,url:url(path),...(raw!==undefined?{bodyHash:hash(raw)}:{})}]},network,clock);
 };
 const measure=async<T>(label:string,fn:()=>Promise<T>)=>{const a=mono();try{return await fn();}finally{phasesMs[label]=(phasesMs[label]??0)+mono()-a;}};
 const command=(raw:unknown,commandId:string)=>{const parsed=commandSchema.safeParse((raw as {command?:unknown})?.command);
  if(!parsed.success){if(stage==='COMMAND_READ')observationFailure='LOCAL_SCHEMA_FAILURE';throw Error('BOOTSTRAP_COMMAND_SCHEMA_FAILED');}
  const value=parsed.data;
  if(value.id!==commandId||value.sessionId!==session?.sessionId||metadataHash(value.args)!==metadataHash(expectedArgs)){
   if(stage==='COMMAND_READ')observationFailure='ASSOCIATION_FAILURE';throw Error('BOOTSTRAP_COMMAND_ASSOCIATION_FAILED');}
  verifiedCommandReceiptHash=metadataHash(value);return value;};

 try{
  observe('CREATE');const create={projectId:target.projectId,ports:[],timeout:60000,resources:{vcpus:1},image:p.imageReference,name,persistent:false,networkPolicy:{mode:'deny-all'},region:p.region};
  route('CREATE','/v3/sandboxes',JSON.stringify(create),1048576);
  const box=await measure('create',()=>options.sdk.create({teamId:target.teamId,projectId:target.projectId,token:options.token,image:p.imageReference,name,persistent:false,
   networkPolicy:'deny-all',resources:{vcpus:1},timeout:60000,region:p.region,fetch:routed})) as {currentSession():Session};
  session=box.currentSession();id.parse(session.sessionId);
  const receipt=z.object({sandbox:z.object({name:z.literal(name),image:z.string(),persistent:z.literal(false),currentSessionId:z.literal(session.sessionId)}).passthrough(),
   session:z.object({id:z.literal(session.sessionId),status:z.literal('running'),vcpus:z.literal(1),memory:z.literal(2048),timeout:z.literal(60000),region:z.literal('sin1'),networkPolicy:z.object({mode:z.literal('deny-all')}).passthrough()}).passthrough()}).passthrough().parse(observation);
  if(!matchesPinnedVercelImage(p.imageReference,receipt.sandbox.image))throw Error('BOOTSTRAP_IMAGE_MISMATCH');associated=true;
  await options.budget.recordSession(consumed.permit,{sessionId:session.sessionId,sandboxName:name,profileHash,receiptHash:metadataHash(receipt)});
  check();observe('START_FENCE');const start=await options.budget.consumePhase(consumed.permit,'START',{sessionId:session.sessionId,commandBodyHash:p.commandBodyHash});
  observe('START');route('START',`/v2/sandboxes/sessions/${session.sessionId}/cmd`,JSON.stringify(body));
  const cmd=await measure('start',()=>session!.runCommand({cmd:body.command,args:body.args,cwd:body.cwd,env:{},sudo:false,stdin:false,detached:true}));
  id.parse(cmd.cmdId);command(observation,cmd.cmdId);await options.budget.acknowledgePhase(consumed.permit,'START',start.phaseNonce,true);
  readOpened=mono();const readCutoff=Math.min(workCutoff,readOpened+p.readBudgetMs);activeReadCutoff=readCutoff;
  for(let poll=0;poll<4;poll++){
   const targetTime=readOpened+p.pollScheduleMs[poll]!;if(targetTime>=readCutoff){observationFailure='READ_DEADLINE';throw Error('BOOTSTRAP_READ_DEADLINE');}
   const wait=targetTime-mono();if(wait>0)await pause(wait);
   check(readCutoff);observe('COMMAND_READ');currentPoll={ordinal:poll+1,elapsedMs:mono()-readOpened,statusClass:'READ_DISPATCHED'};pollObservations.push(currentPoll);route('READ',`/v2/sandboxes/sessions/${session.sessionId}/cmd/${cmd.cmdId}`);
   await measure('commandRead',()=>session!.getCommand(cmd.cmdId));check(readCutoff);const status=command(observation,cmd.cmdId);
   lastVerifiedStatusClass=status.exitCode===null?'PENDING':status.exitCode===0?'EXIT_ZERO':status.exitCode===77?'EXIT_NON_ROOT':status.exitCode===78?'EXIT_UNSAFE_CONTEXT':status.exitCode===79?'EXIT_PROBE_FAILED':'UNEXPECTED_EXIT';
   currentPoll.statusClass=lastVerifiedStatusClass;currentPoll.elapsedMs=mono()-readOpened;currentPoll.verifiedCommandReceiptHash=verifiedCommandReceiptHash;currentPoll=undefined;
   if(status.exitCode===null){if(poll<3)continue;observationFailure='PENDING_EXHAUSTED';throw Error('BOOTSTRAP_COMMAND_PENDING');}
   exitClass=status.exitCode===0?'ZERO':status.exitCode===77?'NON_ROOT':status.exitCode===78?'UNSAFE_CONTEXT':'PROBE_FAILED';
   if(status.exitCode===77||status.exitCode===78)break;
   if(status.exitCode!==0&&status.exitCode!==79){observationFailure='UNEXPECTED_EXIT';throw Error('BOOTSTRAP_UNEXPECTED_EXIT');}
   observe('RESULT_READ');route('READ_FILE',`/v2/sandboxes/sessions/${session.sessionId}/fs/read`,JSON.stringify({path:'/run/feedcode/bootstrap-probe.json'}),4096);
   const raw=await measure('resultRead',()=>session!.readFileToBuffer({path:'/run/feedcode/bootstrap-probe.json'}));check(readCutoff);
   if(!raw||raw.length>4096||raw.some(b=>b>127))throw Error('BOOTSTRAP_RESULT_UNAVAILABLE');result=bootstrapResultSchema.parse(JSON.parse(raw.toString('ascii')));
   if(result.nonce!==packet.id)throw Error('BOOTSTRAP_RESULT_ASSOCIATION_FAILED');passed=status.exitCode===0&&result.outcome==='PASSED_METADATA_ONLY';break;
  }
 }catch(error){failedStage=stage;const diagnostic=qualificationFailureDiagnostic(error);failure??=diagnostic;const observedDiagnostic=failure;
  if(stage==='COMMAND_READ'){observationFailure??=mono()>=activeReadCutoff||mono()<readOpened?'READ_DEADLINE':clock()>=requestDeadlineWall?'READ_TIMEOUT':observedDiagnostic.category==='SDK_RESPONSE_SCHEMA_INVALID'?'SDK_SCHEMA_FAILURE':observedDiagnostic.category==='HTTP_ERROR'?'HTTP_FAILURE':'NETWORK_OR_BOUNDARY_FAILURE';
   if(currentPoll){currentPoll.statusClass=observationFailure==='PENDING_EXHAUSTED'?'PENDING':observationFailure;currentPoll.elapsedMs=Math.max(0,mono()-readOpened);}}}
 finally{
  boundary?.close();if(session&&associated){try{
   activeReadCutoff=Infinity;observe('STOP_FENCE',true);const stop=await options.budget.consumePhase(consumed.permit,'STOP',{sessionId:session.sessionId});
   observe('STOP',true);route('STOP',`/v2/sandboxes/sessions/${session.sessionId}/stop`,'',1048576,true);await measure('stop',()=>session!.stop());
   const stopped=z.object({session:z.object({id:z.literal(session.sessionId),status:z.literal('stopped')}).passthrough()}).passthrough().parse(observation);
   await options.budget.acknowledgePhase(consumed.permit,'STOP',stop.phaseNonce,true);
   await options.budget.releaseCapacity(consumed.permit,()=>({sessionId:session!.sessionId,evidenceHash:metadataHash(stopped)}));cleanup='ACKNOWLEDGED';
  }catch(error){failure??=qualificationFailureDiagnostic(error);}}boundary?.close();
 }
 const totalMs=mono()-opened;return Object.freeze({scope:'QUALIFICATION_BOOTSTRAP_PROBE_NOT_DSA_OR_PRODUCTION',passed:passed&&cleanup==='ACKNOWLEDGED'&&!observabilityFailed,
  cleanup,exitClass,observabilityFailed,profileHash,purposeHash:purpose,commandBodyHash:p.commandBodyHash,
  ...(verifiedCommandReceiptHash?{verifiedCommandReceiptHash}:{}),...(result?{metadata:result}:{}),...(failure?{failureDiagnostic:failure}:{}),pollObservations:pollObservations.map(v=>Object.freeze({...v})),...(observationFailure?{observationFailure}:{}),...(lastVerifiedStatusClass?{lastVerifiedStatusClass}:{}),
  lastStage:stage,...(failedStage?{failedStage}:{}),...readCounter.counts(),
  totalMs,totalSeconds:totalMs/1000,phasesMs,money:'RESERVED_NOT_FINAL_COST',grossHoldMicroUsd:hold.amountMicroUsd,publicQualificationRecordsWritten:0,learnerProgressWrites:0,inputDeliveries:0});
}
