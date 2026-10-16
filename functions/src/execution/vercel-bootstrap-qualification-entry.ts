import {createHash} from 'node:crypto';
import {z} from 'zod/v3';
import type {Firestore} from 'firebase-admin/firestore';
import probeSource from '../../runner/qualification-cgroup-management-empty-probe.py?raw';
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
if(typeof probeSource!=='string'||Buffer.byteLength(probeSource)>32768||/[^\x09\x0a\x20-\x7e]/.test(probeSource))throw Error('BOOTSTRAP_PROBE_SOURCE_INVALID');
export const bootstrapProbeSourceHash=hash(probeSource);
export function bootstrapCommand(caseId:string){uuid.parse(caseId);return {command:'/usr/local/bin/python3.13',args:['-I','-c',probeSource,caseId],cwd:'/opt/satscode',env:{},sudo:false};}
export const bootstrapProfileSchema=z.object({format:z.literal('feedcode-vercel-management-empty-profile-v1'),caseId:uuid,target:vercelTargetSchema,
 imageReference:z.literal(imageReference),imageDigest:z.literal(imageDigest),sdkVersion:z.literal('3.8.0'),sdkSourcePinHash:z.literal(sdkPin),
 probeHash:z.literal(bootstrapProbeSourceHash),commandBodyHash:sha,memoryModuleHash:z.literal('9e3d17b9e3d32465032c58c4074139d2778131980763ebaea2cf9d47bd6ae802'),
 region:z.literal('sin1'),vcpus:z.literal(1),memoryMiB:z.literal(2048),timeoutMs:z.literal(60000),networkPolicy:z.literal('deny-all'),
 diagnosticMode:z.literal('OWNED_VM_MANAGEMENT_EMPTY_LEARNER'),commandResponseCap:z.literal(131072),resultCap:z.literal(4096),maxCommandGets:z.literal(1),maxFileReads:z.literal(1),readBudgetMs:z.literal(15000),perRequestTimeoutMs:z.literal(5000),completionProtocol:z.literal('SDK_WAIT_TRUE_ONCE_V1')}).strict()
 .refine(p=>metadataHash(p.target)===metadataHash(target)&&p.commandBodyHash===hash(JSON.stringify(bootstrapCommand(p.caseId))),'BOOTSTRAP_PROFILE_MISMATCH');
export type BootstrapProfile=z.infer<typeof bootstrapProfileSchema>;
export function bootstrapProfileForCase(caseId:string):BootstrapProfile{return bootstrapProfileSchema.parse({format:'feedcode-vercel-management-empty-profile-v1',caseId,target,
 imageReference,imageDigest,sdkVersion:'3.8.0',sdkSourcePinHash:sdkPin,probeHash:bootstrapProbeSourceHash,commandBodyHash:hash(JSON.stringify(bootstrapCommand(caseId))),
 memoryModuleHash:'9e3d17b9e3d32465032c58c4074139d2778131980763ebaea2cf9d47bd6ae802',region:'sin1',vcpus:1,memoryMiB:2048,timeoutMs:60000,
 networkPolicy:'deny-all',diagnosticMode:'OWNED_VM_MANAGEMENT_EMPTY_LEARNER',commandResponseCap:131072,resultCap:4096,maxCommandGets:1,maxFileReads:1,readBudgetMs:15000,perRequestTimeoutMs:5000,completionProtocol:'SDK_WAIT_TRUE_ONCE_V1'});}
export const bootstrapPacketSchema=z.object({format:z.literal('feedcode-bootstrap-qualification-packet-v1'),id:uuid,profile:bootstrapProfileSchema,
 sourceSealHash:sha,expectedSdkPinHash:z.literal(sdkPin),credentialScopeEvidenceHash:sha,budgetAuthorityRevision:sha,approvalHash:z.literal('0bbfe9c2575f309cf88a515c2ffc95f237486c802cd3d3a49e9fe6c1c3aa6355'),
 amountMicroUsd:z.literal(100000)}).strict().refine(p=>!['5883ee27-4670-41a6-9ee9-e32ec07e9e30','bbee37bd-c658-4020-b90a-d08e4e2f977e','aae87d76-06d9-49c1-a033-c6688ae439f1','a7c97e24-97b3-4c0e-87a7-78f3bf271ac1','40a690f5-309b-49ce-bccd-eb68ad52c57e','607e8e8d-b4bd-4e06-8dbd-565bee9d95b4'].includes(p.id),'BOOTSTRAP_COMPLETED_CASE_FORBIDDEN').refine(p=>p.id===p.profile.caseId,'BOOTSTRAP_CASE_MISMATCH');
export function bootstrapProfileHash(profile:BootstrapProfile){return metadataHash(bootstrapProfileSchema.parse(profile));}
export function bootstrapPurpose(profile:BootstrapProfile,sourceSealHash:string){sha.parse(sourceSealHash);return metadataHash({format:'feedcode-management-empty-v1',
 profileHash:bootstrapProfileHash(profile),sourceSealHash,case:'ROOT_GUARD_OWNED_VM_MANAGEMENT_EMPTY_LEARNER',sdkPin});}
export const managementStages=["GUARDED", "CREATE_MANAGEMENT", "SELF_IN_MANAGEMENT", "MIGRATING_MANAGEMENT", "DRAIN_CHECK", "PARENT_EMPTY", "ENABLE_MEMORY", "CREATE_LEARNER", "MEMORY_MAX", "MEMORY_SWAP", "OOM_GROUP", "CLEANUP_LEARNER", "REMOVE_LEARNER", "CLEANUP_CONTROLLER", "DISABLE_MEMORY"] as const;
const stageSchema=z.enum(managementStages);
const failureSchema=z.enum(["BOUND_REACHED", "CHILD_CHANGED", "CHILD_NOT_EMPTY", "CHILD_SET_CHANGED", "CLEANUP_UNCONFIRMED", "CONTROLLERS_CHANGED", "DEADLINE", "DIRECTORY_BOUND", "DIRECTORY_TYPE", "DOMAIN_REQUIRED", "FD_CAPACITY", "GROUP_DEVICE", "GROUP_IDENTITY", "GUARD_REJECTED", "INTERNAL_ERROR", "INVALID_METADATA", "LEARNER_CHILDREN", "LEARNER_NONEMPTY", "LIMIT_INVALID", "LIMIT_READBACK", "LIMIT_UNAVAILABLE", "MEMBER_BOUND", "MEMORY_ALREADY_ENABLED", "MEMORY_UNAVAILABLE", "MOUNT_IDENTITY", "MOUNT_READONLY", "NONE", "OS_ERROR", "PARENT_CHANGED", "PARENT_LIMIT_CHANGED", "PARENT_NONEMPTY", "PIDFD_UNAVAILABLE", "PID_DUPLICATE", "PID_INVALID", "READ_TYPE", "SELF_NOT_LISTED", "SHORT_WRITE", "TASK_BOUND", "TASK_EXITED", "TASK_ID_INVALID", "TASK_REUSED", "TASK_SOURCE_CHANGED", "TOKENS_INVALID", "UNCERTAIN", "WRITE_TYPE"]);
const operationSchema=z.object({attempted:z.boolean(),acknowledged:z.boolean(),verified:z.boolean(),uncertain:z.boolean()}).strict().refine(o=>(!o.verified||o.attempted&&o.acknowledged&&!o.uncertain)&&(!o.acknowledged||o.attempted)&&(!o.uncertain||o.attempted),'MANAGEMENT_OPERATION_INVALID');
const operationsSchema=z.object({"CREATE_MANAGEMENT":operationSchema,"SELF_IN_MANAGEMENT":operationSchema,"MIGRATING_MANAGEMENT":operationSchema,"ENABLE_MEMORY":operationSchema,"CREATE_LEARNER":operationSchema,"MEMORY_MAX":operationSchema,"MEMORY_SWAP":operationSchema,"OOM_GROUP":operationSchema,"REMOVE_LEARNER":operationSchema,"DISABLE_MEMORY":operationSchema}).strict();
const experimentSchema=z.object({stage:stageSchema,outcome:z.enum(['GUARD_BLOCKED','BOUND_REACHED','FAILED_KNOWN','MUTATION_UNCERTAIN','EMPTY_GROUP_CONFIG_OBSERVED']),failure:failureSchema,firstFailedStage:stageSchema.nullable(),lastVerifiedStage:stageSchema.nullable(),snapshotCount:z.number().int().min(0).max(3),parentEmptyCheckCount:z.number().int().min(0).max(8),parentDirectReadCount:z.number().int().min(0).max(11),learnerEmptyCheckCount:z.number().int().min(0).max(8),migrationAttempts:z.number().int().min(0).max(32),movedCount:z.number().int().min(0).max(32),moveAcknowledgedCount:z.number().int().min(0).max(32),sourceWitnessesChecked:z.boolean(),atomicSourceGuarantee:z.literal(false),originalTopologyRestored:z.literal(false),managementRestoration:z.literal('NOT_ATTEMPTED_DISPOSABLE_STOP'),ownershipAttested:z.literal('NOT_VERIFIED'),commandServiceSurvival:z.literal('NOT_VERIFIED_BY_GUEST'),managementCreated:z.boolean(),selfMoved:z.boolean(),memoryAttempted:z.boolean(),memoryVerified:z.boolean(),learnerCreated:z.boolean(),emptyConfigObserved:z.boolean(),learnerRemoved:z.boolean(),controllerRestoration:z.enum(['NOT_ADDED','RESTORED','LEFT_FOR_VM_STOP','UNCERTAIN']),mutationUncertain:z.boolean(),baselineHash:sha.nullable(),phasesMs:z.record(stageSchema,z.number().finite().nonnegative()),operations:operationsSchema,durationMs:z.number().finite().nonnegative(),durationSeconds:z.number().finite().nonnegative()}).strict().superRefine((e,ctx)=>{
 const fail=()=>ctx.addIssue({code:z.ZodIssueCode.custom,message:'MANAGEMENT_RESULT_INCONSISTENT'});
 if((e.failure==='NONE')!==(e.firstFailedStage===null))fail();
 if(e.parentDirectReadCount!==e.snapshotCount+e.parentEmptyCheckCount||e.movedCount>e.moveAcknowledgedCount||e.moveAcknowledgedCount>e.migrationAttempts||Math.abs(e.durationSeconds-e.durationMs/1000)>1e-9)fail();
 if(e.mutationUncertain!==(e.outcome==='MUTATION_UNCERTAIN'))fail();
 if(e.outcome==='EMPTY_GROUP_CONFIG_OBSERVED'&&!e.emptyConfigObserved)fail();
 if(Object.values(e.operations).some(o=>o.uncertain)&&!e.mutationUncertain)fail();
 if(e.operations.SELF_IN_MANAGEMENT.attempted!==(e.migrationAttempts>0)||e.operations.MIGRATING_MANAGEMENT.attempted!==(e.migrationAttempts>1))fail();
 if(e.selfMoved!==e.operations.SELF_IN_MANAGEMENT.verified||e.selfMoved!==(e.movedCount>0)||e.migrationAttempts>1&&!e.selfMoved)fail();
 if(e.operations.SELF_IN_MANAGEMENT.acknowledged!==(e.moveAcknowledgedCount>0))fail();
 if(e.operations.MIGRATING_MANAGEMENT.verified&&e.movedCount!==e.migrationAttempts)fail();
 if(e.emptyConfigObserved&&(e.snapshotCount<2||e.parentEmptyCheckCount<6||e.learnerEmptyCheckCount<5||e.migrationAttempts<1||e.moveAcknowledgedCount<1||e.movedCount<1))fail();
 if(e.emptyConfigObserved&&(!e.managementCreated||!e.selfMoved||!e.memoryVerified||!e.learnerCreated||e.baselineHash===null||!e.sourceWitnessesChecked||e.movedCount!==e.migrationAttempts||!['CREATE_MANAGEMENT','SELF_IN_MANAGEMENT','ENABLE_MEMORY','CREATE_LEARNER','MEMORY_MAX','MEMORY_SWAP','OOM_GROUP'].every(k=>e.operations[k as keyof typeof e.operations].verified)))fail();
 if(e.memoryVerified&&!e.memoryAttempted||e.controllerRestoration==='RESTORED'&&!e.operations.DISABLE_MEMORY.verified||e.learnerRemoved&&!e.operations.REMOVE_LEARNER.verified)fail();
 if(e.outcome==='GUARD_BLOCKED'&&Object.values(e.operations).some(o=>o.attempted))fail();
 });
export const bootstrapResultSchema=z.object({format:z.literal('feedcode-cgroup-management-empty-result-v1'),nonce:uuid,uids:z.tuple([z.literal(0),z.literal(0),z.literal(0)]),linux:z.literal(true),experiment:experimentSchema}).strict();
const commandSchema=z.object({id,name:z.literal('/usr/local/bin/python3.13'),args:z.array(z.string()),cwd:z.literal('/opt/satscode'),sessionId:id,
 exitCode:z.number().int().nullable(),durationMs:z.number().nonnegative().optional(),startedAt:z.number().positive()}).strict();
type Session={sessionId:string;runCommand(p:unknown):Promise<{cmdId:string;wait(p:{signal:AbortSignal}):Promise<{cmdId:string;exitCode:number;durationMs?:number}>}>;readFileToBuffer(p:unknown):Promise<Buffer|null>;stop():Promise<unknown>};
type PollStatus='READ_DISPATCHED'|'PENDING'|'EXIT_ZERO'|'EXIT_NON_ROOT'|'EXIT_UNSAFE_CONTEXT'|'EXIT_PROBE_FAILED'|'UNEXPECTED_EXIT'|'HTTP_FAILURE'|'SDK_SCHEMA_FAILURE'|'LOCAL_SCHEMA_FAILURE'|'ASSOCIATION_FAILURE'|'NETWORK_OR_BOUNDARY_FAILURE'|'READ_DEADLINE'|'READ_TIMEOUT'|'COMPLETION_SCHEMA_FAILURE';
type PollObservation={ordinal:number;elapsedMs:number;statusClass:PollStatus;verifiedCommandReceiptHash?:string};
/** Counts actual transport IO, independent of SDK method spelling/retries. */
export function createBootstrapReadCounter(network:typeof globalThis.fetch,beforeIO:()=>void){
 let commandGets=0,fileReads=0;
 const fetch:typeof globalThis.fetch=async(input,init)=>{
  beforeIO();const method=(init?.method??'GET').toUpperCase();
  if(method==='GET'){if(commandGets>=1)throw Error('BOOTSTRAP_GET_LIMIT');commandGets++;}
  else if(String(input).includes('/fs/read')){if(fileReads>=1)throw Error('BOOTSTRAP_FILE_LIMIT');fileReads++;}
  return network(input,init);
 };
 return Object.freeze({fetch,counts:()=>Object.freeze({commandGets,fileReads})});
}
export async function runBootstrapQualification(options:Readonly<{db:Firestore;sdk:PinnedVercelSdk;budget:ReturnType<typeof createVercelQualificationBudget>;
 packet:z.infer<typeof bootstrapPacketSchema>;token:string;network:typeof globalThis.fetch;clock?:()=>number;monotonic?:()=>number;onStage?:(s:string)=>void}>){
 const packet=bootstrapPacketSchema.parse(options.packet),p=packet.profile,clock=options.clock??Date.now,mono=options.monotonic??(()=>performance.now());
 if(!isPinnedVercelSdk(options.sdk)||!isVercelQualificationBudget(options.budget)||options.sdk.sourcePinHash!==sdkPin||!options.token||options.token.split('.').length===3)throw Error('BOOTSTRAP_AUTHORITY_UNAVAILABLE');
 const body=bootstrapCommand(packet.id),expectedArgs=body.args;
 if(Buffer.byteLength(JSON.stringify(body))+16384>p.commandResponseCap)throw Error('BOOTSTRAP_COMMAND_ENVELOPE_INVALID');
 const purpose=bootstrapPurpose(p,packet.sourceSealHash),profileHash=bootstrapProfileHash(p);
 // A single approval cannot fund a different UUID or a second invocation.
 await options.db.runTransaction(async tx=>{const ref=options.db.doc(`executionQualificationBootstrapApprovals/${packet.approvalHash}`),old=await tx.get(ref);
  if(old.exists)throw Error('BOOTSTRAP_APPROVAL_ALREADY_USED');
  const month=new Date(clock()).toISOString().slice(0,7),paths=[`executionBudgetMonths/${month}`,`executionQualificationBudgetMonths/${month}`,'executionBudgetAuthority/runner-main','executionAdmissionControl/runner-main','executionLiabilities/runner-main','executionLiabilityAuthority/runner-main',`executionQualificationCostBounds/${purpose}`],prior=await Promise.all(paths.map(path=>tx.get(options.db.doc(path))));
  if(prior.slice(0,2).some(row=>{const v=row.data(),n=v?.heldMicroUsd;return !Number.isSafeInteger(n)||n<1000000||!Number.isSafeInteger(v?.revision)||(v?.revision??-1)<10;}))throw Error('BOOTSTRAP_PRIOR_HOLDS_UNVERIFIED');
  const subcap=prior[2]!.data()?.combined?.qualificationLimitMicroUsd;
  if(!Number.isSafeInteger(subcap)||subcap<100000||subcap>4500000)throw Error('BOOTSTRAP_ALL_IN_TEST_CAP_UNVERIFIED');
  const at=clock(),raw={authority:prior[2]!.data(),month:prior[0]!.data(),admission:prior[3]!.data(),liabilities:prior[4]!.data(),liabilityAuthority:prior[5]!.data()},admission=requirePaidAdmission(raw,at),scope=vercelProviderScopeHash(target);
  requireBudgetProviderScope(admission.authority,scope);if(admission.authority.revision!==packet.budgetAuthorityRevision)throw Error('QUALIFICATION_AUTHORITY_CHANGED');
  const cost=z.object({format:z.literal('vercel-qualification-cost-bound-v1'),purposeHash:z.literal(purpose),providerScopeHash:z.literal(scope),grossUpperBoundMicroUsd:z.number().int().positive().max(100000),currency:z.literal('USD'),coverage:z.literal('REGIONAL_CPU_CEIL_MEMORY_MINIMUM_TAX_REGISTRY_TRANSFER_ALL_FEES'),evidenceHash:sha,verifiedAtMs:z.number().int().positive(),expiresAtMs:z.number().int().positive()}).strict().parse(prior[6]!.data());
  if(cost.verifiedAtMs>at||cost.expiresAtMs<=at||cost.expiresAtMs<=cost.verifiedAtMs||cost.expiresAtMs-cost.verifiedAtMs>7200000)throw Error('QUALIFICATION_COST_BOUND_UNAVAILABLE');
  admitVercelQualification(raw.month,raw.authority,prior[1]!.data(),100000,at,target);
  tx.create(ref,{format:'feedcode-bootstrap-one-case-v1',caseId:packet.id,purposeHash:purpose,sourceSealHash:packet.sourceSealHash,profileHash});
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
 result:z.infer<typeof bootstrapResultSchema>|undefined,observabilityFailed=false,completionObserved=false,providerCommandDurationMs:number|undefined;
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
   requests:[{operation,url:url(path)+(operation==='READ'?'&wait=true':''),...(raw!==undefined?{bodyHash:hash(raw)}:{})}]},network,clock);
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
  check(readCutoff);observe('COMMAND_READ');currentPoll={ordinal:1,elapsedMs:0,statusClass:'READ_DISPATCHED'};pollObservations.push(currentPoll);
  route('READ',`/v2/sandboxes/sessions/${session.sessionId}/cmd/${cmd.cmdId}`);
  const remaining=Math.min(p.perRequestTimeoutMs,Math.floor(readCutoff-mono()));if(remaining<=0){observationFailure='READ_DEADLINE';throw Error('BOOTSTRAP_READ_DEADLINE');}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(Object.assign(Error('BOOTSTRAP_COMPLETION_TIMEOUT'),{name:'AbortError'})),remaining);timer.unref?.();
  let finished:{cmdId:string;exitCode:number;durationMs?:number};
  try{finished=await measure('commandCompletion',()=>cmd.wait({signal:controller.signal}));}finally{clearTimeout(timer);}
  check(readCutoff);const status=command(observation,cmd.cmdId);
  if(status.exitCode===null||finished.cmdId!==cmd.cmdId||finished.exitCode!==status.exitCode){observationFailure='COMPLETION_SCHEMA_FAILURE';throw Error('BOOTSTRAP_COMPLETION_NOT_VERIFIED');}
  completionObserved=true;if(typeof finished.durationMs==='number'&&Number.isFinite(finished.durationMs)&&finished.durationMs>=0)providerCommandDurationMs=finished.durationMs;
  lastVerifiedStatusClass=status.exitCode===0?'EXIT_ZERO':status.exitCode===77?'EXIT_NON_ROOT':status.exitCode===78?'EXIT_UNSAFE_CONTEXT':status.exitCode===79?'EXIT_PROBE_FAILED':'UNEXPECTED_EXIT';
  currentPoll.statusClass=lastVerifiedStatusClass;currentPoll.elapsedMs=mono()-readOpened;currentPoll.verifiedCommandReceiptHash=verifiedCommandReceiptHash;currentPoll=undefined;
  exitClass=status.exitCode===0?'ZERO':status.exitCode===77?'NON_ROOT':status.exitCode===78?'UNSAFE_CONTEXT':'PROBE_FAILED';
  if(status.exitCode===0||status.exitCode===79){
   observe('RESULT_READ');route('READ_FILE',`/v2/sandboxes/sessions/${session.sessionId}/fs/read`,JSON.stringify({path:'/run/feedcode/cgroup-management-empty.json'}),4096);
   const raw=await measure('resultRead',()=>session!.readFileToBuffer({path:'/run/feedcode/cgroup-management-empty.json'}));check(readCutoff);
   if(!raw||raw.length>4096||raw.some(b=>b>127))throw Error('BOOTSTRAP_RESULT_UNAVAILABLE');result=bootstrapResultSchema.parse(JSON.parse(raw.toString('ascii')));
   if(result.nonce!==packet.id)throw Error('BOOTSTRAP_RESULT_ASSOCIATION_FAILED');passed=status.exitCode===0&&result.experiment.emptyConfigObserved&&!result.experiment.mutationUncertain&&result.experiment.outcome==='EMPTY_GROUP_CONFIG_OBSERVED';
  }else if(status.exitCode!==77&&status.exitCode!==78){observationFailure='UNEXPECTED_EXIT';throw Error('BOOTSTRAP_UNEXPECTED_EXIT');}
 }catch(error){failedStage=stage;const diagnostic=qualificationFailureDiagnostic(error);failure??=diagnostic;const observedDiagnostic=failure;
  if(stage==='COMMAND_READ'){observationFailure??=mono()>=activeReadCutoff||mono()<readOpened?'READ_DEADLINE':clock()>=requestDeadlineWall?'READ_TIMEOUT':observedDiagnostic.category==='SDK_RESPONSE_SCHEMA_INVALID'?'COMPLETION_SCHEMA_FAILURE':observedDiagnostic.category==='HTTP_ERROR'?'HTTP_FAILURE':'NETWORK_OR_BOUNDARY_FAILURE';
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
 const totalMs=mono()-opened;return Object.freeze({scope:'MANAGEMENT_EMPTY_SETUP_NOT_DSA_OR_PRODUCTION',passed:passed&&cleanup==='ACKNOWLEDGED'&&!observabilityFailed,
  cleanup,exitClass,observabilityFailed,completionProtocol:p.completionProtocol,completionObserved,...(providerCommandDurationMs!==undefined?{providerCommandDurationMs}:{}),profileHash,purposeHash:purpose,commandBodyHash:p.commandBodyHash,
  ...(verifiedCommandReceiptHash?{verifiedCommandReceiptHash}:{}),...(result?{metadata:result}:{}),...(failure?{failureDiagnostic:failure}:{}),pollObservations:pollObservations.map(v=>Object.freeze({...v})),...(observationFailure?{observationFailure}:{}),...(lastVerifiedStatusClass?{lastVerifiedStatusClass}:{}),
  lastStage:stage,...(failedStage?{failedStage}:{}),...readCounter.counts(),
  totalMs,totalSeconds:totalMs/1000,phasesMs,money:'RESERVED_NOT_FINAL_COST',grossHoldMicroUsd:hold.amountMicroUsd,publicQualificationRecordsWritten:0,learnerProgressWrites:0,inputDeliveries:0});
}
