import {createHash} from 'node:crypto';
import {z} from 'zod/v3';
import {dsaExecutionContextSchema,dsaExecutionInputSchema,type DsaExecutionContext} from '../../../packages/contracts/src/execution';
import {canonicalInputJson,canonicalJson,parseCandidateJson,type CompletedCaseOutput} from './json-grader';
import publicBanks from './native-public-banks.generated.json';
import privateBanks from './native-private-banks.generated.json';
import {prepareNativePublicInput} from './native-public-input';

export const NATIVE_COMPARISON_REVISION='native-comparison-v1';
export const NATIVE_GRADER_REVISION='native-grader-v1';
const sha=z.string().regex(/^[a-f0-9]{64}$/);
const bindingSchema=z.object({slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),revision:z.string().regex(/^dsa-\d{3}-v[1-9]\d*$/),
  interface:z.literal('js-semantics-v1'),hashFormat:z.literal('dsa-public-artifact-v1'),publicArtifactHash:sha}).strict();
const fields={format:z.literal('dsa-native-bank-v1'),binding:bindingSchema,comparison:z.literal('native-trace-v1'),
  comparisonRevision:z.literal(NATIVE_COMPARISON_REVISION),programHash:sha,
  cases:z.array(z.object({caseId:z.string().regex(/^case-\d{4}$/),scenario:z.unknown().optional(),expected:z.array(z.unknown()).max(12000)}).strict()).min(1).max(256)};
const schema=z.discriminatedUnion('mode',[
  z.object({...fields,mode:z.literal('run'),publicExampleOrdinal:z.number().int().min(0).max(2)}).strict(),
  z.object({...fields,mode:z.literal('submit')}).strict(),
]);
export type NativeFixtureBank=z.infer<typeof schema>;
/** This is server-owned expected data. Validation/digests alone never grant verdict authority. */
export function parseNativeBank(raw:unknown):NativeFixtureBank {
  canonicalInputJson(raw);const bank=schema.parse(raw);let bytes=0;
  bank.cases.forEach((row,i)=>{
    if(row.caseId!==`case-${String(i+1).padStart(4,'0')}`||
      (bank.mode==='run'?row.scenario!==undefined:row.scenario===undefined))throw Error('INVALID_NATIVE_BANK');
    bytes+=Buffer.byteLength(canonicalJson(row.expected),'utf8');
  });
  if(bytes>65536||(bank.mode==='run'&&bank.cases.length!==1))throw Error('INVALID_NATIVE_BANK');
  return bank;
}
export function nativeBankDigest(raw:unknown){return createHash('sha256').update(canonicalInputJson(parseNativeBank(raw))).digest('hex');}
export function resolveNativeBank(raw:unknown):NativeFixtureBank {
  const selection=dsaExecutionContextSchema.parse(raw);
  if(selection.interface!=='js-semantics-v1')throw Error('NATIVE_INTERFACE_REQUIRED');
  if(selection.mode==='run'){
    const bank=publicBanks.banks.find(p=>p.binding.revision===selection.problemRevision&&p.binding.publicArtifactHash===selection.publicArtifactHash&&p.publicExampleOrdinal===selection.publicExampleOrdinal);
    if(!bank)throw Error('NATIVE_BANK_UNAVAILABLE');return parseNativeBank(bank);
  }
  const bank=privateBanks.banks.find(p=>p.binding.revision===selection.problemRevision&&p.binding.publicArtifactHash===selection.publicArtifactHash);
  if(!bank)throw Error('NATIVE_BANK_UNAVAILABLE');
  return parseNativeBank({format:'dsa-native-bank-v1',binding:bank.binding,mode:'submit',comparison:'native-trace-v1',comparisonRevision:NATIVE_COMPARISON_REVISION,
    programHash:bank.programHash,cases:bank.cases});
}
export function nativeInputProjection(raw:unknown){
  const bank=parseNativeBank(raw);
  return {bankDigest:nativeBankDigest(bank),suiteDigest:nativeBankDigest(bank),problemRevision:bank.binding.revision,binding:bank.binding,mode:bank.mode,comparison:bank.comparison,comparisonRevision:bank.comparisonRevision,
    programHash:bank.programHash,caseIds:bank.cases.map(c=>c.caseId),schedule:bank.cases.map(c=>c.caseId),
    cases:bank.mode==='submit'?bank.cases.map(c=>({caseId:c.caseId,scenario:c.scenario})):undefined};
}
export function prepareNativeInput(rawRequest:unknown,rawBank:unknown){
  const request=dsaExecutionInputSchema.parse(rawRequest),bank=parseNativeBank(rawBank);
  if(request.interface!=='js-semantics-v1'||request.mode!==bank.mode||request.problemRevision!==bank.binding.revision||
    request.publicArtifactHash!==bank.binding.publicArtifactHash||request.hashFormat!==bank.binding.hashFormat||
    (request.mode==='run'&&bank.mode==='run'&&request.publicExampleOrdinal!==bank.publicExampleOrdinal))throw Error('INVALID_NATIVE_INPUT_BINDING');
  if(request.mode==='run'){
    const prepared=prepareNativePublicInput(request);
    if(prepared.programHash!==bank.programHash)throw Error('INVALID_NATIVE_PROGRAM_BINDING');
    return prepared;
  }
  const sourceHash=createHash('sha256').update(request.source,'utf8').digest('hex');
  const rawInput=JSON.stringify({format:'feedcode-native-private-input-v1',requestId:request.requestId,language:request.language,source:request.source,sourceHash,
    binding:bank.binding,programHash:bank.programHash,cases:bank.cases.map(c=>({caseId:c.caseId,scenario:c.scenario}))});
  if(Buffer.byteLength(rawInput)>2097152)throw Error('NATIVE_INPUT_TOO_LARGE');
  return Object.freeze({rawInput,sourceHash,programHash:bank.programHash,inputDigest:createHash('sha256').update(rawInput).digest('hex'),byteLength:Buffer.byteLength(rawInput)});
}
/** Pure comparison only. Call only after the separate authenticated provider outcome proof is accepted. */
export function compareNativeCases(rawBank:unknown,outputs:readonly CompletedCaseOutput[]){
  const bank=parseNativeBank(rawBank);if(outputs.length!==bank.cases.length)throw Error('INCOMPLETE_NATIVE_BUNDLE');
  let bytes=0;let accepted=true;
  for(let i=0;i<outputs.length;i++){
    const output=outputs[i]!,row=bank.cases[i]!;
    if(output.caseId!==row.caseId||output.exitCode!==0||!(output.stdout instanceof Uint8Array)||
      (bytes+=output.stdout.byteLength)>65536)throw Error('INVALID_NATIVE_BUNDLE');
    const trace=parseCandidateJson(output.stdout);if(!Array.isArray(trace)||trace.length>12000)throw Error('INVALID_NATIVE_TRACE');
    if(canonicalJson(trace)!==canonicalJson(row.expected))accepted=false;
  }
  return {verdict:accepted?'ACCEPTED' as const:'WRONG_ANSWER' as const};
}
export function assertNativeBankSelection(bank:NativeFixtureBank,selection:DsaExecutionContext){
  if(selection.interface!=='js-semantics-v1'||bank.mode!==selection.mode||bank.binding.revision!==selection.problemRevision||
    bank.binding.publicArtifactHash!==selection.publicArtifactHash||bank.binding.hashFormat!==selection.hashFormat||
    (selection.mode==='run'&&bank.mode==='run'&&selection.publicExampleOrdinal!==bank.publicExampleOrdinal))throw Error('INVALID_NATIVE_BANK_SELECTION');
}
