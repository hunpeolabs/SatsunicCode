import { createHash } from "node:crypto";
import { qualificationFailureDiagnostic,protectedQualificationFailure,qualificationCommandLogDiagnostic,type QualificationCommandLogDiagnostic,type QualificationLogHandle,type QualificationFailureDiagnostic } from "./vercel-qualification-diagnostics";
import { z } from "zod/v3";
import { isPinnedVercelSdk,type PinnedVercelSdk } from "./vercel-sdk";
import { vercelRunnerProfileSchema,vercelRunnerProfileHash,vercelProviderScopeHash,matchesPinnedVercelImage,vercelProviderMemoryMb,type VercelRunnerProfile } from "./vercel-identity";
import { createVercelPinnedFetch,type VercelRequestPlan } from "./vercel-transport";
import { createVercelQualificationBudget,isVercelQualificationBudget } from "./vercel-qualification-budget";
import { metadataHash } from "./proofs";
import { decodeAsciiRunnerEnvelope,decodeAsciiNativeRunnerEnvelope } from "./runner-protocol";
import { resolveNativeBank,prepareNativeInput,compareNativeCases } from "./native-grader";
import nativePrograms from "./native-public-programs.json";
import {resolveQualificationFixture,qualificationFixturePurpose,evaluateQualificationFixture} from './vercel-qualification-fixtures';
export {qualificationFixtureManifest,resolveQualificationFixture,qualificationFixturePurpose} from './vercel-qualification-fixtures';
export {loadPinnedVercelSdk} from "./vercel-sdk";
export {createVercelQualificationBudget} from "./vercel-qualification-budget";

const cases=z.enum(["json-python","json-javascript","json-typescript","json-java","native-javascript","native-typescript"]);
export type QualificationSmokeCase=z.infer<typeof cases>;
export type QualificationSmokeStage="RESERVE"|"CONSUME"|"CREATE"|"CREATE_ASSOCIATION"|"SESSION_RECORD"|"START_FENCE"|"START"|
  "START_ASSOCIATION"|"INPUT_FENCE"|"INPUT"|"RESULT_READ"|"RESULT_COMPARE"|"FAILURE_READ"|"FAILURE_LOG_READ"|"STOP_FENCE"|"STOP"|"STOP_ASSOCIATION"|"CAPACITY_RELEASE";
export const qualificationRunPacketSchema=z.object({format:z.literal("feedcode-vercel-qualification-run-v1"),
  id:z.string().uuid(),case:cases,amountMicroUsd:z.number().int().positive().max(10000000),profile:vercelRunnerProfileSchema,
  expectedProfileHash:z.string().regex(/^[a-f0-9]{64}$/),expectedSdkPinHash:z.string().regex(/^[a-f0-9]{64}$/),
  budgetAuthorityRevision:z.string().regex(/^[a-f0-9]{64}$/),credentialScopeEvidenceHash:z.string().regex(/^[a-f0-9]{64}$/),
  sourceSealHash:z.string().regex(/^[a-f0-9]{64}$/)}).strict()
  .refine(packet=>packet.expectedProfileHash===vercelRunnerProfileHash(packet.profile),"QUALIFICATION_PROFILE_HASH_MISMATCH");
export const qualificationFixtureRunPacketSchema=z.object({format:z.literal('feedcode-vercel-qualification-fixture-run-v1'),
  id:z.string().uuid(),fixtureId:z.string().max(100),fixtureVersion:z.number().int().positive(),expectedFixtureHash:z.string().regex(/^[a-f0-9]{64}$/),
  amountMicroUsd:z.number().int().positive().max(100000),profile:vercelRunnerProfileSchema,
  expectedProfileHash:z.string().regex(/^[a-f0-9]{64}$/),expectedSdkPinHash:z.string().regex(/^[a-f0-9]{64}$/),
  budgetAuthorityRevision:z.string().regex(/^[a-f0-9]{64}$/),credentialScopeEvidenceHash:z.string().regex(/^[a-f0-9]{64}$/),sourceSealHash:z.string().regex(/^[a-f0-9]{64}$/)
}).strict().superRefine((packet,ctx)=>{
  try{const fixture=resolveQualificationFixture(packet.fixtureId,packet.fixtureVersion);
    if(packet.profile.format!=='vercel-runner-profile-v2'||packet.expectedProfileHash!==vercelRunnerProfileHash(packet.profile)||packet.expectedFixtureHash!==fixture.fixtureHash)throw Error('MISMATCH');
  }catch{ctx.addIssue({code:z.ZodIssueCode.custom,message:'QUALIFICATION_FIXTURE_PACKET_MISMATCH'});}
});
type SmokeOptions=Readonly<{sdk:PinnedVercelSdk;profile:VercelRunnerProfile;token:string;network:typeof globalThis.fetch;
  budget:ReturnType<typeof createVercelQualificationBudget>;id:string;amountMicroUsd:number;case:QualificationSmokeCase;
  clock?:()=>number;pause?:(ms:number)=>Promise<void>;onStage?:(stage:QualificationSmokeStage)=>void}>;
export function runVercelQualificationFixture(options:Omit<SmokeOptions,'profile'|'id'|'amountMicroUsd'|'case'>&{packet:z.input<typeof qualificationFixtureRunPacketSchema>}){
  const packet=qualificationFixtureRunPacketSchema.parse(options.packet);
  if(options.sdk.sourcePinHash!==packet.expectedSdkPinHash)throw Error('QUALIFICATION_SDK_PIN_MISMATCH');
  const fixture=resolveQualificationFixture(packet.fixtureId,packet.fixtureVersion);
  return runQualification({...options,profile:packet.profile,id:packet.id,amountMicroUsd:packet.amountMicroUsd,
    case:cases.parse('json-'+fixture.language),fixture:{id:fixture.id,version:fixture.version,sourceSealHash:packet.sourceSealHash}});
}
type Command=QualificationLogHandle&{cmdId:string;writeStdin(raw:string):Promise<void>;closeStdin():Promise<void>};
type Session={sessionId:string;runCommand(params:unknown):Promise<Command>;readFileToBuffer(params:unknown):Promise<Buffer|null>;stop():Promise<unknown>};
type Sandbox={currentSession():Session};
type ResponseMetadata={sandbox?:{name?:unknown;image?:unknown;persistent?:unknown;currentSessionId?:unknown};
  session?:{id?:unknown;status?:unknown;vcpus?:unknown;memory?:unknown;region?:unknown;timeout?:unknown;networkPolicy?:{mode?:unknown}};
  command?:{id?:unknown;sessionId?:unknown;name?:unknown;args?:unknown;cwd?:unknown}};
const id=z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),hash=(raw:string|Buffer)=>createHash("sha256").update(raw).digest("hex");
function ownedInput(kind:QualificationSmokeCase,requestId:string){
  const language=kind.split("-")[1] as "python"|"javascript"|"typescript"|"java";
  if(kind.startsWith("native-")){
    const program=nativePrograms.programs.find(p=>p.binding.slug==="create-hello-world-function"&&p.ordinal===0);
    if(!program)throw Error("QUALIFICATION_NATIVE_PROGRAM_MISSING");
    const request={schemaVersion:"dsa-execution-v1",requestId,mode:"run",publicExampleOrdinal:0,problemRevision:program.binding.revision,
      hashFormat:program.binding.hashFormat,publicArtifactHash:program.binding.publicArtifactHash,interface:"js-semantics-v1",language,
      source:language==="typescript"?'export default {createHelloWorld:()=> (...args: unknown[]) => "Hello World"};':
        'export default {createHelloWorld:()=> (...args) => "Hello World"};'},
      bank=resolveNativeBank({mode:"run",publicExampleOrdinal:0,problemRevision:request.problemRevision,hashFormat:request.hashFormat,
        publicArtifactHash:request.publicArtifactHash,interface:request.interface,language}),input=prepareNativeInput(request,bank);
    return {raw:input.rawInput,sourceHash:input.sourceHash,native:true,bank};
  }
  const source={python:"def solve(value):\n    return value\n",javascript:"export function solve(value){return value;}",
    typescript:"export function solve(value: unknown): unknown {return value;}",
    java:"public class Solution { public static Object solve(Object value) { return value; } }"}[language];
  return {raw:JSON.stringify({format:"feedcode-json-input-v1",language,source,inputs:[{owned:true}]}),sourceHash:hash(source),native:false};
}
export function qualificationSmokePurpose(profile:VercelRunnerProfile,kind:QualificationSmokeCase,sdkPinHash:string){
  return metadataHash({format:"feedcode-source-profile-smoke-v1",profileHash:vercelRunnerProfileHash(profile),case:cases.parse(kind),sdkPinHash});
}

/** First paid engine proof has its OWN operator reservation/permit, not a fake
 * QUALIFIED DSA record or synthetic learner identity. Fixed owned fixtures only.
 * Success is smoke evidence, never full DSA/security/production qualification.
 * No authoritative cost is inferred; full money hold survives successful STOP. */
export function runVercelQualificationSmoke(options:SmokeOptions){return runQualification({...options,fixture:undefined});}
async function runQualification(options:SmokeOptions&{fixture?:Readonly<{id:string;version:number;sourceSealHash:string}>}) {
  if(!isPinnedVercelSdk(options.sdk)||!isVercelQualificationBudget(options.budget)||!options.token||options.token.split(".").length===3)
    throw Error("QUALIFICATION_CREDENTIAL_MODE_INVALID");
  const sdk=options.sdk,profile=vercelRunnerProfileSchema.parse(options.profile),kind=cases.parse(options.case),clock=options.clock??Date.now,
    pause=options.pause??(ms=>new Promise(resolve=>setTimeout(resolve,ms))),budget=options.budget,token=options.token;
  z.string().uuid().parse(options.id);z.number().int().positive().max(10000000).parse(options.amountMicroUsd);
  let stage:QualificationSmokeStage="RESERVE",failedStage:QualificationSmokeStage|undefined,observabilityFailed=false;
  const observe=(next:QualificationSmokeStage,cleanup=false)=>{
    stage=next;try{options.onStage?.(next);}catch(error){observabilityFailed=true;if(!cleanup)throw error;}
  };
  const fixture=options.fixture?resolveQualificationFixture(options.fixture.id,options.fixture.version):undefined;
  const input=fixture?{raw:fixture.rawInput,sourceHash:fixture.sourceHash,native:false,bank:undefined}:ownedInput(kind,options.id),
    purpose=fixture?qualificationFixturePurpose(profile,fixture.id,fixture.version,sdk.sourcePinHash,options.fixture!.sourceSealHash):qualificationSmokePurpose(profile,kind,sdk.sourcePinHash);
  let protectedFailure:ReturnType<typeof protectedQualificationFailure>|undefined,
    commandFailureLogs:QualificationCommandLogDiagnostic|undefined;
  let fixtureObservation:ReturnType<typeof evaluateQualificationFixture>|undefined;
  const fixtureReads={iterations:0,resultFileReads:0,failureFileReads:0,resultBytes:0,failureBytes:0};
  observe("RESERVE");
  await budget.reserve(options.id,purpose,options.amountMicroUsd);
  observe("CONSUME");
  const consumed=await budget.consume(options.id),hold=budget.take(consumed.permit);
  if(hold.purposeHash!==purpose||hold.providerScopeHash!==vercelProviderScopeHash(profile.target))throw Error("QUALIFICATION_PURPOSE_CHANGED");
  const name=`dsa-${hold.dispatchId.slice(0,59)}`,url=(p:string)=>`https://vercel.com/api${p}?teamId=${profile.target.teamId}`,
    step=(operation:VercelRequestPlan["requests"][number]["operation"],p:string,body:string)=>({operation,url:url(p),bodyHash:hash(body)}),
    phasesMs:Record<string,number>={},opened=performance.now();
  let boundary:ReturnType<typeof createVercelPinnedFetch>|undefined,observations:ResponseMetadata[]=[],session:Session|undefined,
    cleanup:"UNKNOWN"|"ACKNOWLEDGED"="UNKNOWN",passed=false,verifiedSession=false,failure:string|undefined,
    failureDiagnostic:QualificationFailureDiagnostic|undefined,cleanupDiagnostic:QualificationFailureDiagnostic|undefined,
    firstHttpFailure:Readonly<{stage:QualificationSmokeStage;diagnostic:QualificationFailureDiagnostic}>|undefined;
  const routedFetch:typeof globalThis.fetch=async(raw,init)=>{
    if(!boundary)throw Object.assign(Error("QUALIFICATION_HTTP_FENCE_CLOSED"),{name:"AbortError"});
    const response=await boundary.fetch(raw,init);
    // Preserve the first server rejection even if an SDK retry is subsequently
    // denied by the consumed transport fence. Never retain the response body.
    if(!response.ok&&!firstHttpFailure&&!(response.status===404&&(stage==="RESULT_READ"||stage==="FAILURE_READ"))){let json:unknown;
      if(response.headers.get("content-type")?.includes("application/json")){try{json=await response.clone().json();}catch{/* Status remains useful for non-JSON errors. */}}
      firstHttpFailure=Object.freeze({stage,diagnostic:qualificationFailureDiagnostic({response,json})});
    }
    if(response.ok&&response.headers.get("content-type")?.includes("application/json"))observations.push(await response.clone().json() as ResponseMetadata);
    return response;
  };
  const route=(requests:VercelRequestPlan["requests"],mode:VercelRequestPlan["mode"],deadline:number,maxResponseBytes=1048576,network:typeof globalThis.fetch=options.network)=>{
    boundary?.close();observations=[];boundary=createVercelPinnedFetch({teamId:profile.target.teamId,projectId:profile.target.projectId,
      mode,deadlineMs:deadline,maxResponseBytes,requests},network,clock);
  };
  const measure=async<T>(phase:string,work:()=>Promise<T>)=>{const at=performance.now();try{return await work();}finally{phasesMs[phase]=(phasesMs[phase]??0)+performance.now()-at;}};
  try{
    const vmDeadline=clock()+60000;
    const createBody=JSON.stringify({projectId:profile.target.projectId,ports:[],timeout:60000,resources:{vcpus:profile.vcpus},image:profile.imageReference,
      name,persistent:false,networkPolicy:{mode:"deny-all"},region:profile.region});
    route([step("CREATE","/v3/sandboxes",createBody)],"FENCED_MUTATION",clock()+15000);
    observe("CREATE");
    const box=await measure("create",()=>sdk.create({teamId:profile.target.teamId,projectId:profile.target.projectId,token,image:profile.imageReference,
      name,persistent:false,networkPolicy:"deny-all",resources:{vcpus:profile.vcpus},timeout:60000,region:profile.region,fetch:routedFetch})) as Sandbox;
    session=box.currentSession();id.parse(session.sessionId);const receipt=observations.at(-1);
    observe("CREATE_ASSOCIATION");
    if(receipt?.sandbox?.name!==name||!matchesPinnedVercelImage(profile.imageReference,receipt.sandbox.image)||receipt.sandbox.persistent!==false||
      receipt.sandbox.currentSessionId!==session.sessionId||receipt.session?.id!==session.sessionId||receipt.session.status!=="running"||
      receipt.session.vcpus!==profile.vcpus||receipt.session.memory!==vercelProviderMemoryMb(profile)||receipt.session.timeout!==60000||receipt.session.region!==profile.region||receipt.session.networkPolicy?.mode!=="deny-all")
      throw Error("QUALIFICATION_CREATE_ASSOCIATION_FAILED");
    verifiedSession=true;
    observe("SESSION_RECORD");
    await budget.recordSession(consumed.permit,{sessionId:session.sessionId,sandboxName:name,profileHash:vercelRunnerProfileHash(profile),receiptHash:metadataHash(receipt)});
    observe("START_FENCE");
    const commandParameters={cmd:"/usr/local/bin/python3.13",args:["-I",input.native?"/opt/satscode/native/main.py":"/opt/satscode/supervisor.py"],
      cwd:"/opt/satscode",sudo:true,stdin:true,detached:true},commandBody=JSON.stringify({command:commandParameters.cmd,args:commandParameters.args,
        cwd:commandParameters.cwd,env:{},sudo:true,attachStdin:true}),start=await budget.consumePhase(consumed.permit,"START",{sessionId:session.sessionId,commandBodyHash:hash(commandBody)});
    route([step("START",`/v2/sandboxes/sessions/${session.sessionId}/cmd`,commandBody)],"FENCED_MUTATION",clock()+15000);
    observe("START");
    const command=await measure("start",()=>session!.runCommand(commandParameters)),started=observations.at(-1)?.command;id.parse(command.cmdId);
    observe("START_ASSOCIATION");
    if(started?.id!==command.cmdId||started.sessionId!==session.sessionId||started.name!==commandParameters.cmd||
      metadataHash(started.args)!==metadataHash(commandParameters.args)||started.cwd!==commandParameters.cwd)throw Error("QUALIFICATION_START_ASSOCIATION_FAILED");
    await budget.acknowledgePhase(consumed.permit,"START",start.phaseNonce,true);
    observe("INPUT_FENCE");
    const inputFence=await budget.consumePhase(consumed.permit,"INPUT",{sessionId:session.sessionId,commandId:command.cmdId,inputDigest:hash(input.raw)}),
      stdin=`/v2/sandboxes/sessions/${session.sessionId}/cmd/${command.cmdId}/stdin`,bytes=Buffer.from(input.raw),requests=[step("INPUT_PROBE",stdin,"{}")];
    for(let offset=0;offset<bytes.length;offset+=524288)requests.push(step("INPUT_WRITE",stdin,JSON.stringify({data:bytes.subarray(offset,offset+524288).toString("base64"),offset})));
    requests.push(step("INPUT_EOF",stdin,JSON.stringify({offset:bytes.length,close:true})));route(requests,"FENCED_MUTATION",clock()+15000);
    observe("INPUT");
    await measure("input",async()=>{await command.writeStdin(input.raw);await command.closeStdin();});
    await budget.acknowledgePhase(consumed.permit,"INPUT",inputFence.phaseNonce,true);
    const deadline=clock()+30000;
    for(let poll=0;poll<60&&clock()<deadline;poll++){
      if(fixture){fixtureReads.iterations++;fixtureReads.resultFileReads++;}
      const resultBody=JSON.stringify({path:"/run/feedcode/result"});
      route([step("READ_FILE",`/v2/sandboxes/sessions/${session.sessionId}/fs/read`,resultBody)],"READ_ONLY",Math.min(deadline,clock()+15000),fixture?90276:1048576);
      observe("RESULT_READ");
      const raw=await measure("read",()=>session!.readFileToBuffer({path:"/run/feedcode/result"}));
      if(fixture){
        // Both exact protected files are checked in the same bounded observation budget.
        fixtureReads.resultBytes+=raw?.length??0;fixtureReads.failureFileReads++;
        route([step("READ_FILE",`/v2/sandboxes/sessions/${session.sessionId}/fs/read`,JSON.stringify({path:'/run/feedcode/failure'}))],"READ_ONLY",Math.min(deadline,clock()+15000),4096);
        observe("FAILURE_READ");
        const failed=await measure("read",()=>session!.readFileToBuffer({path:'/run/feedcode/failure'}));
        fixtureReads.failureBytes+=failed?.length??0;
        if(clock()>=deadline)throw Error('QUALIFICATION_OUTPUT_DEADLINE');
        if(raw!==null||failed!==null){
          observe("RESULT_COMPARE");fixtureObservation=evaluateQualificationFixture(fixture.id,fixture.version,raw,failed);passed=true;break;
        }
        await pause(250);continue;
      }
      if(raw){
        observe("RESULT_COMPARE");
        if(raw.length>90276||raw.some(byte=>byte>127))throw Error("QUALIFICATION_INVALID_ROOT_OUTPUT");
        if(input.native&&input.bank){const bundle=decodeAsciiNativeRunnerEnvelope(raw.toString("ascii"),hash(input.raw),["case-0001"],new Uint8Array());
          passed=compareNativeCases(input.bank,bundle.observations).verdict==="ACCEPTED";}
        else{const bundle=decodeAsciiRunnerEnvelope(raw.toString("ascii"),hash(input.raw),["case-0001"],new Uint8Array());
          passed=bundle.outputs[0]?.exitCode===0&&metadataHash(JSON.parse(Buffer.from(bundle.outputs[0].stdout).toString("utf8")))===metadataHash({owned:true});}
        if(!passed)throw Error("QUALIFICATION_OWNED_RESULT_MISMATCH");break;
      }
      const failureBody=JSON.stringify({path:"/run/feedcode/failure"});
      route([step("READ_FILE",`/v2/sandboxes/sessions/${session.sessionId}/fs/read`,failureBody)],"READ_ONLY",Math.min(deadline,clock()+15000),4096);
      observe("FAILURE_READ");
      const failed=await measure("read",()=>session!.readFileToBuffer({path:"/run/feedcode/failure"}));
      if(failed){
        failure="QUALIFICATION_ROOT_PHASE_FAILED";failedStage=stage;
        protectedFailure=protectedQualificationFailure(failed,hash(input.raw));
        if(protectedFailure.status==='VALID'){
          let detach:()=>void=()=>{},boundaryReason:string|undefined;
          try{
            const diagnosticDeadline=Math.min(deadline,vmDeadline-15000,clock()+5000);
            if(diagnosticDeadline<=clock())commandFailureLogs=Object.freeze({status:'DEADLINE'});
            else{
              observe('FAILURE_LOG_READ');
              const diagnosticNetwork:typeof globalThis.fetch=async(raw,init)=>{
                const signal=init?.signal,onAbort=()=>{boundaryReason??=qualificationFailureDiagnostic(signal?.reason).boundaryCode;};
                signal?.addEventListener('abort',onAbort,{once:true});detach=()=>signal?.removeEventListener('abort',onAbort);
                const response=await options.network(raw,init);if(!response.body)return response;
                let wireBytes=0;
                const body=response.body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller){
                  wireBytes+=chunk.byteLength;if(wireBytes>16384)boundaryReason='VERCEL_RESPONSE_TOO_LARGE';controller.enqueue(chunk);
                }}));
                const observed=new Response(body,{status:response.status,statusText:response.statusText,headers:response.headers});
                Object.defineProperty(observed,'url',{value:response.url});return observed;
              };
              route([{operation:'READ',url:url(`/v2/sandboxes/sessions/${session.sessionId}/cmd/${command.cmdId}/logs`)}],
                'READ_ONLY',diagnosticDeadline,16384,diagnosticNetwork);
              commandFailureLogs=await measure('failureDiagnosticRead',()=>qualificationCommandLogDiagnostic(command,diagnosticDeadline,clock,()=>boundaryReason));
            }
          }catch{commandFailureLogs=Object.freeze({status:'UNAVAILABLE'});}
          finally{detach();boundary?.close();}
        }
        break;
      }
      await pause(250);
    }
    if(!passed&&!failure)failure="QUALIFICATION_OUTPUT_DEADLINE";
  }catch(error){failureDiagnostic=qualificationFailureDiagnostic(error);failedStage=stage;failure=error instanceof Error&&/^QUALIFICATION_[A-Z_]+$/.test(error.message)?error.message:"QUALIFICATION_IO_UNCERTAIN";}
  finally{
    boundary?.close();
    if(session&&verifiedSession){
      try{
        observe("STOP_FENCE",true);
        const stop=await budget.consumePhase(consumed.permit,"STOP",{sessionId:session.sessionId});
        route([step("STOP",`/v2/sandboxes/sessions/${session.sessionId}/stop`,"")],"FENCED_MUTATION",clock()+15000);
        observe("STOP",true);
        await measure("stop",()=>session!.stop());const stopped=observations.at(-1)?.session;
        observe("STOP_ASSOCIATION",true);
        if(stopped?.id!==session.sessionId||stopped.status!=="stopped")throw Error("QUALIFICATION_STOP_NOT_VERIFIED");
        await budget.acknowledgePhase(consumed.permit,"STOP",stop.phaseNonce,true);
        observe("CAPACITY_RELEASE",true);
        await budget.releaseCapacity(consumed.permit,()=>({sessionId:session!.sessionId,evidenceHash:metadataHash(stopped)}));cleanup="ACKNOWLEDGED";
      }catch(error){cleanupDiagnostic=qualificationFailureDiagnostic(error);cleanup="UNKNOWN";failedStage??=stage;failure??="QUALIFICATION_CLEANUP_UNCERTAIN";}
    }
    boundary?.close();
  }
  const totalMs=performance.now()-opened;
  return Object.freeze({scope:fixture?'FIXED_PROVIDER_FIXTURE_NOT_FULL_DSA_QUALIFICATION' as const:"REAL_SDK_SOURCE_PROFILE_SMOKE_NOT_FULL_DSA_QUALIFICATION" as const,case:kind,
    ...(fixture?{fixtureId:fixture.id,fixtureVersion:fixture.version,fixtureHash:fixture.fixtureHash,sourceHash:fixture.sourceHash,inputDigest:fixture.inputDigest,
      oracleHash:fixture.oracleHash,purposeHash:purpose,sourceSealHash:options.fixture!.sourceSealHash,fixtureObservation,
      fixtureReads:Object.freeze(fixtureReads),fixtureReadCaps:{iterations:60,resultBytesPerRead:90276,failureBytesPerRead:4096,observationWindowMs:30000}}:{}),
    measurementBoundary:"AFTER_OPERATOR_HOLD_CONSUME_THROUGH_CLEANUP" as const,
    passed:passed&&cleanup==="ACKNOWLEDGED"&&!observabilityFailed,cleanup,...(failure?{failure}:{}),...(failedStage?{failedStage}:{}),
    observabilityFailed,...(protectedFailure?{protectedFailure}:{}),...(commandFailureLogs?{commandFailureLogs}:{}),...(failureDiagnostic?{failureDiagnostic}:{}),...(cleanupDiagnostic?{cleanupDiagnostic}:{}),
    ...(firstHttpFailure?{firstHttpFailure}:{}),totalMs,totalSeconds:totalMs/1000,
    phasesMs:Object.freeze(phasesMs),grossHoldMicroUsd:hold.amountMicroUsd,money:"RESERVED_NOT_FINAL_COST" as const,
    publicQualificationRecordsWritten:0,learnerProgressWrites:0});
}
