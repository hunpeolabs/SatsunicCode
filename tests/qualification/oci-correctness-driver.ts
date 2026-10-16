/** Trusted fixture preparation/comparison only. Learner program text is never
 * evaluated on this host. Actual program execution belongs to the owned VM. */
import { readFileSync,lstatSync } from "node:fs";
import { join } from "node:path";
import { createHash,randomUUID } from "node:crypto";
import { z } from "zod/v3";
import { authoredProblems } from "../../content/original/dsa/authored";
import { authoredKits } from "../../content/private/dsa/authored";
import { buildAuthorFixtureBank } from "../../content/private/dsa/fixture-bank";
import { getServerDsaPublicRegistry } from "../../functions/src/execution/public-registry";
import { runnerInputProjection,fixtureBankDigest,matchesJsonFixture,parseCandidateJson,type JsonFixtureBank } from "../../functions/src/execution/json-grader";
import { resolveNativeBank,prepareNativeInput,nativeInputProjection,compareNativeCases } from "../../functions/src/execution/native-grader";
import { decodeAsciiRunnerEnvelope,decodeAsciiNativeRunnerEnvelope } from "../../functions/src/execution/runner-protocol";
import { parseDsaReaderBinding,parseDsaPublicArtifact } from "../../packages/contracts/src/dsa-public";
import { dsaExecutionContextSchema } from "../../packages/contracts/src/execution";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import tuples from "./runtime-tuples.generated.json";
import wrongNative from "../unit/dsa-native-owned-private-modules.generated.json";
export const sha=(bytes:string|Buffer)=>createHash("sha256").update(bytes).digest("hex");
export const advertisedTuples=tuples.tuples;
const banks=new Map<string,JsonFixtureBank>();
const env="{clock:{get now(){return Date.now()},setTimeout:(f,ms)=>setTimeout(f,ms),clearTimeout:id=>clearTimeout(id)},realm:{Array,Function,Object,Number,String,Boolean,TypeError,Date,makeArray:()=>[],makeFunction:()=>function(){'use strict';return {receiver:this,args:Array.from(arguments)}},makeSumFunction:()=>((a,b)=>a+b)}}";
export type Tuple=typeof advertisedTuples[number];
export type Variant="valid"|"wrong"|"invalid";
const failureSchema=z.object({format:z.literal("feedcode-runner-phase-failure-v1"),inputDigest:z.string().regex(/^[a-f0-9]{64}$/),
  phase:z.enum(["COMPILE","EXECUTE","SUPERVISE"]),category:z.enum(["COMPILE_ERROR","RUNTIME_ERROR","TIME_LIMIT","MEMORY_LIMIT","INFRASTRUCTURE"])}).strict();
export async function prepareCase(root:string,tuple:Tuple,mode:"run"|"submit",ordinal:number|undefined,variant:Variant){
  const binding=parseDsaReaderBinding({slug:tuple.slug,revision:tuple.revision,interface:tuple.interface,
    hashFormat:tuple.hashFormat,publicArtifactHash:tuple.publicArtifactHash}),
    artifact=await getServerDsaPublicRegistry().artifacts.get(binding),
    selection=dsaExecutionContextSchema.parse({problemRevision:tuple.revision,hashFormat:tuple.hashFormat,
      publicArtifactHash:tuple.publicArtifactHash,interface:tuple.interface,language:tuple.language,mode,
      ...(mode==="run"?{publicExampleOrdinal:ordinal}:{})});
  let source:string;
  if(variant==="valid"){
    const file=join(root,tuple.validSourcePath);if(lstatSync(file).isSymbolicLink())throw Error("OWNED_PROGRAM_SYMLINK_FORBIDDEN");
    source=readFileSync(file,"utf8");
  }else if(variant==="invalid")source=tuple.language==="python"?"def solve(:\n":tuple.language==="java"?"public class Solution {":"export default ( ;";
  else if(tuple.interface==="js-semantics-v1"){
    const owned=wrongNative.modules.find(row=>row.slug===tuple.slug);if(!owned)throw Error("OWNED_WRONG_PROGRAM_MISSING");
    source=`const env=${env};export default (${owned.wrongModuleFactory})(env);`;
  }else source={python:"def solve(value):\n    return {'__feedcode_owned_wrong__': True}\n",
    javascript:"export function solve(value){return {__feedcode_owned_wrong__:true};}",
    typescript:"export function solve(value: unknown): unknown {return {__feedcode_owned_wrong__:true};}",
    java:'public class Solution {public static Object solve(Object value){return java.util.Map.of("__feedcode_owned_wrong__",true);}}'}[selection.language];
  if(!source||Buffer.byteLength(source)>64000)throw Error("OWNED_SOURCE_LIMIT");
  let bank:unknown,raw:string,schedule:readonly string[],suiteDigest:string;
  if(tuple.interface==="js-semantics-v1"){
    bank=resolveNativeBank(selection);const projection=nativeInputProjection(bank);
    raw=prepareNativeInput({schemaVersion:"dsa-execution-v1",requestId:randomUUID(),...selection,source},bank).rawInput;
    schedule=projection.schedule;suiteDigest=projection.suiteDigest;
  }else{
    const problem=authoredProblems.find(row=>row.slug===tuple.slug),kit=authoredKits.find(row=>row.slug===tuple.slug);
    if(!problem||!kit||problem.revision!==tuple.revision)throw Error("OWNED_BANK_REVISION_MISMATCH");
    if(mode==="submit"){
      if(!banks.has(tuple.revision))banks.set(tuple.revision,buildAuthorFixtureBank(problem,kit,0x20261014,32).bank);
      bank=banks.get(tuple.revision)!;
    }else{
      const example=problem.examples[ordinal!];if(!example)throw Error("PUBLIC_ORDINAL_UNAVAILABLE");
      bank={format:"dsa-json-bank-v1",problemRevision:tuple.revision,comparison:problem.comparison,
        comparisonRevision:JSON_COMPARISON_REVISION,cases:[{caseId:"case-0000",input:example.input,expected:example.output}]};
    }
    const projection=runnerInputProjection(bank);schedule=projection.schedule;suiteDigest=fixtureBankDigest(bank);
    raw=JSON.stringify({format:"feedcode-json-input-v1",language:tuple.language,source,inputs:projection.inputs});
  }
  // No expected values, bank, oracle or comparison result are serialized into raw.
  return {tuple,variant,mode,ordinal,bank,raw,schedule,suiteDigest,inputDigest:sha(raw),sourceHash:sha(source),artifact};
}
export function compareCase(prepared:Awaited<ReturnType<typeof prepareCase>>,output:Buffer|undefined,failure:Buffer|undefined){
  if(output&&failure)throw Error("AMBIGUOUS_PROTECTED_OUTPUT");
  if(failure){
    if(failure.byteLength>4096||failure.some(byte=>byte>127))throw Error("INVALID_PROTECTED_FAILURE");
    const row=failureSchema.parse(JSON.parse(failure.toString("ascii")));
    if(row.inputDigest!==prepared.inputDigest)throw Error("INVALID_PROTECTED_FAILURE");
    // A broken runtime is not evidence that the grader rejected a wrong answer.
    const passed=prepared.variant==="invalid"&&row.phase==="COMPILE"&&row.category==="COMPILE_ERROR";
    return {passed,observed:row.category};
  }
  if(!output||output.byteLength>90276||output.some(byte=>byte>127))throw Error("PROTECTED_OUTPUT_MISSING_OR_INVALID");
  const native=prepared.tuple.interface==="js-semantics-v1",decoded=native?
    decodeAsciiNativeRunnerEnvelope(output.toString("ascii"),prepared.inputDigest,prepared.schedule,new Uint8Array()):
    decodeAsciiRunnerEnvelope(output.toString("ascii"),prepared.inputDigest,prepared.schedule,new Uint8Array());
  const outputs="observations" in decoded?decoded.observations:decoded.outputs;
  let accepted:boolean;
  if(native){if(nativeInputProjection(prepared.bank).suiteDigest!==prepared.suiteDigest)throw Error("OWNED_BANK_CHANGED");
    accepted=compareNativeCases(prepared.bank,outputs).verdict==="ACCEPTED";}
  else{
    const bank=prepared.bank as JsonFixtureBank,projection=runnerInputProjection(bank);
    if(projection.suiteDigest!==prepared.suiteDigest)throw Error("OWNED_BANK_CHANGED");
    if(outputs.length!==bank.cases.length||outputs.some((row,index)=>row.exitCode!==0||row.caseId!==bank.cases[index]!.caseId))
      throw Error("INVALID_OWNED_EXECUTION_BUNDLE");
    // Parse every case before comparison; an early mismatch must not hide a
    // later malformed payload and turn an incomplete run into a passing test.
    const values=outputs.map(row=>parseCandidateJson(row.stdout));
    accepted=values.every((value,index)=>matchesJsonFixture(projection.comparison,bank.cases[index]!.input,bank.cases[index]!.expected,value));
  }
  return {passed:prepared.variant==="valid"?accepted:prepared.variant==="wrong"?!accepted:false,
    observed:accepted?"ACCEPTED":"WRONG_ANSWER"};
}
export async function exampleCount(tuple:Tuple){
  const binding=parseDsaReaderBinding({slug:tuple.slug,revision:tuple.revision,interface:tuple.interface,
    hashFormat:tuple.hashFormat,publicArtifactHash:tuple.publicArtifactHash});
  return parseDsaPublicArtifact(await getServerDsaPublicRegistry().artifacts.get(binding)).examples.length;
}
