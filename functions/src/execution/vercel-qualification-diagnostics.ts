import {createHash} from 'node:crypto';
import {types} from 'node:util';
import {z} from 'zod/v3';
/** Fixed vocabulary only. Provider text is an untrusted hint, never execution,
 * fix selection or qualification authority. Never retain raw error values. */
const providerCodes=new Set(['forbidden','unauthorized','not_found','bad_request','invalid_request','internal_error',
  'rate_limit_exceeded','sandbox_not_found','session_not_found','command_not_found','sandbox_stopped']);
const boundaryCodes=new Set(['VERCEL_BOUNDARY_EXPIRED','VERCEL_REQUEST_REPLAY','VERCEL_REQUEST_MISMATCH',
  'VERCEL_REQUEST_ABORTED','VERCEL_REQUEST_DEADLINE','VERCEL_BOUNDARY_CLOSED','VERCEL_RESPONSE_TOO_LARGE','VERCEL_REQUEST_UNCERTAIN']);
const hintAuthority='UNTRUSTED_PROVIDER_TEXT_PATTERN_NOT_CONFIRMED_CAUSE' as const;
type CauseHint='MISSING_SUDO_EXECUTABLE'|'MISSING_SERVICE_USER'|'MISSING_COMMAND_EXECUTABLE'|'INVALID_WORKING_DIRECTORY'|
  'REQUEST_VALIDATION'|'AMBIGUOUS'|'UNCLASSIFIED';
const codeHints:Readonly<Record<string,CauseHint>>=Object.freeze({sudo_not_found:'MISSING_SUDO_EXECUTABLE',
  user_not_found:'MISSING_SERVICE_USER',command_not_found:'MISSING_COMMAND_EXECUTABLE',invalid_cwd:'INVALID_WORKING_DIRECTORY',
  invalid_request:'REQUEST_VALIDATION',bad_request:'REQUEST_VALIDATION'});
export type QualificationFailureDiagnostic=Readonly<{category:'HTTP_ERROR'|'SDK_RESPONSE_SCHEMA_INVALID'|'TRANSPORT_BOUNDARY'|'IO_UNCLASSIFIED';
  httpStatus?:number;providerCode?:string;boundaryCode?:string;providerCodeHash?:string;causeHint?:CauseHint;hintAuthority?:typeof hintAuthority}>;
function own(value:unknown,key:string):unknown {
  if(value===null||typeof value!=='object'||types.isProxy(value))return undefined;
  const property=Object.getOwnPropertyDescriptor(value,key);
  return property&&Object.hasOwn(property,'value')?property.value:undefined;
}
function plain(value:unknown):boolean {
  if(value===null||typeof value!=='object'||types.isProxy(value)||Array.isArray(value))return false;
  const prototype=Object.getPrototypeOf(value);return prototype===null||prototype===Object.prototype;
}
function providerHints(code:unknown,message:unknown){
  const eligible=typeof code==='string'&&code.length<=64&&/^[a-z][a-z_]{1,63}$/.test(code)?code:undefined,
    text=typeof message==='string'&&message.length<=4096?message:undefined,hints=new Set<CauseHint>();
  if(eligible&&Object.hasOwn(codeHints,eligible))hints.add(codeHints[eligible]!);
  if(text){
    const sudo=/(?:exec:\s*["']?(?:\/(?:usr\/)?bin\/)?sudo["']?:\s*(?:executable file not found|no such file or directory)|(?:^|\s)(?:\/(?:usr\/)?bin\/)?sudo:\s*(?:command not found|not found)(?:[.;\s]|$)|spawn (?:\/(?:usr\/)?bin\/)?sudo ENOENT(?:[.;\s]|$))/i.test(text);
    if(sudo)hints.add('MISSING_SUDO_EXECUTABLE');
    else if(/(?:exec:\s*["'][^"'\r\n]{1,256}["']:\s*(?:executable file not found|no such file or directory)|spawn [^\s]{1,256} ENOENT(?:[.;\s]|$))/i.test(text))hints.add('MISSING_COMMAND_EXECUTABLE');
    if(/(?:unknown user|user not found|no matching entries in passwd file|unable to find user|failed to (?:find|resolve) user)(?:[ :]|$)/i.test(text))hints.add('MISSING_SERVICE_USER');
    if(/(?:chdir(?:\([^)]{1,256}\)| [^\r\n]{1,256})?:\s*no such file or directory|(?:working directory|cwd)[^\r\n]{0,256}(?:does not exist|not found|no such file or directory))/i.test(text))hints.add('INVALID_WORKING_DIRECTORY');
    if(/(?:invalid (?:request|parameter|field)|(?:request|body|parameter|field) validation failed|unrecognized (?:key|field)|unsupported (?:field|parameter))/i.test(text))hints.add('REQUEST_VALIDATION');
  }
  if(!eligible&&!hints.size)return {};
  return {...(eligible?{providerCodeHash:createHash('sha256').update('feedcode-provider-error-code-v1\n'+eligible).digest('hex')} :{}),
    causeHint:hints.size>1?'AMBIGUOUS' as const:hints.values().next().value??'UNCLASSIFIED' as const,hintAuthority};
}
const responseStatus=Object.getOwnPropertyDescriptor(Response.prototype,'status')!.get!;
export function qualificationFailureDiagnostic(error:unknown):QualificationFailureDiagnostic {
  try{
    const response=own(error,'response'),message=own(error,'message');
    if(response&&typeof response==='object'&&!types.isProxy(response)){
      // Use the native brand-checked getter; never invoke an own status getter.
      const status:unknown=responseStatus.call(response);
      if(typeof status==='number'&&Number.isInteger(status)&&status>=100&&status<=599){
        const json=own(error,'json'),provider=plain(json)?own(json,'error'):undefined,
          code=plain(provider)?own(provider,'code'):undefined,text=plain(provider)?own(provider,'message'):undefined;
        return Object.freeze({category:status>=200&&status<300&&typeof message==='string'&&message.startsWith('Response JSON is not valid:')?
          'SDK_RESPONSE_SCHEMA_INVALID':'HTTP_ERROR',httpStatus:status,
          ...(typeof code==='string'?{providerCode:code.length<=64&&providerCodes.has(code)?code:'UNRECOGNIZED_REDACTED'}:{}),
          ...providerHints(code,text)});
      }
    }
    if(typeof message==='string'&&boundaryCodes.has(message))return Object.freeze({category:'TRANSPORT_BOUNDARY',boundaryCode:message});
  }catch{/* Hostile or unexpected shapes never become evidence authority. */}
  return Object.freeze({category:'IO_UNCLASSIFIED'});
}


// Trusted root-owned failure file, separate from untrusted provider/log hints.
const phaseFailureSchema=z.object({format:z.literal('feedcode-runner-phase-failure-v1'),
 inputDigest:z.string().regex(/^[a-f0-9]{64}$/),phase:z.enum(['COMPILE','EXECUTE','SUPERVISE']),
 category:z.enum(['COMPILE_ERROR','RUNTIME_ERROR','TIME_LIMIT','MEMORY_LIMIT','INFRASTRUCTURE'])}).strict();
export function protectedQualificationFailure(raw:Buffer,expectedInputDigest:string){
 try{
  if(raw.length>4096||raw.some(byte=>byte>127))throw Error('INVALID');
  const value=phaseFailureSchema.parse(JSON.parse(raw.toString('ascii')));
  if(value.inputDigest!==expectedInputDigest)throw Error('FOREIGN');
  return Object.freeze({status:'VALID' as const,...value,byteCount:raw.length,sha256:createHash('sha256').update(raw).digest('hex')});
 }catch{return Object.freeze({status:'INVALID_OR_FOREIGN' as const});}
}
// Finite vocabulary from immutable supervisor/native source; not a verdict.
const rootStderrCategories=new Set(["CLEANUP_UNCONFIRMED", "COMPILER_PROTOCOL_FAILURE", "COMPILE_ERROR", "COMPILE_FILE_LIMIT", "COMPILE_OUTPUT_LIMIT", "COMPILE_TIME_LIMIT", "CREDENTIALS_PRESENT", "INPUT_DEADLINE", "INVALID_CDP_IDENTITY", "INVALID_CHILD_RESULT", "INVALID_ENTRYPOINT", "INVALID_ENVELOPE", "INVALID_OBSERVER_RESULT", "INVALID_OBSERVER_STATE", "INVALID_REQUEST", "INVALID_RESOURCE_POLICY", "INVALID_TIMING", "MEMORY_LIMIT", "NATIVE_SANDBOX_UNAVAILABLE", "NATIVE_SUPERVISION_FAILED", "OBSERVER_POLL_LIMIT", "OUTPUT_LIMIT", "PRIOR_CHILD_PRESENT", "PROCESS_LIMIT", "REMOTE_LINUX_IMAGE_REQUIRED", "RUNTIME_ERROR", "SUPERVISION_FAILED", "SUPERVISION_UNAVAILABLE", "TIME_LIMIT", "UNKNOWN_CHILD_KILL", "UNQUALIFIED_RUNTIME_IMAGE", "UNSAFE_CLEANUP_RUNTIME", "UNSAFE_COMPILE_OUTPUT", "UNSAFE_IMAGE", "UNSUPPORTED_INTERFACE"]);
export type QualificationLogHandle={logs(options:{signal:AbortSignal}):AsyncIterable<unknown>&{close?:()=>void}};
export type QualificationCommandLogDiagnostic=Readonly<{status:'AVAILABLE'|'AMBIGUOUS'|'UNCLASSIFIED'|'TRUNCATED'|'MALFORMED'|'DEADLINE'|'UNAVAILABLE';
 category?:string;authority?:'UNTRUSTED_FIXED_STDERR_HINT_NOT_VERDICT'}>;
export async function qualificationCommandLogDiagnostic(command:QualificationLogHandle,deadline:number,clock:()=>number,
 boundaryReason:()=>string|undefined=()=>undefined):Promise<QualificationCommandLogDiagnostic>{
 const remaining=Math.min(5000,deadline-clock());
 if(!Number.isFinite(remaining)||remaining<=0)return Object.freeze({status:'DEADLINE'});
 const controller=new AbortController();let timedOut=false,logs:ReturnType<QualificationLogHandle['logs']>|undefined;
 let rejectAbort:()=>void=()=>{};
 const aborted=new Promise<never>((_,reject)=>{rejectAbort=()=>reject(Error('DIAGNOSTIC_DEADLINE'));controller.signal.addEventListener('abort',rejectAbort,{once:true});});
 const timer=setTimeout(()=>{timedOut=true;controller.abort();},remaining);
 try{
  logs=command.logs({signal:controller.signal});
  const read=async():Promise<QualificationCommandLogDiagnostic>=>{
   let bytes=0,pending='',categories:string[]=[];
   for await(const row of logs!){
    if(clock()>=deadline)return {status:'DEADLINE'};
    const stream=own(row,'stream'),data=own(row,'data');
    if((stream!=='stdout'&&stream!=='stderr')||typeof data!=='string')return {status:'MALFORMED'};
    bytes+=Buffer.byteLength(data);if(bytes>16384)return {status:'TRUNCATED'};
    if(stream!=='stderr')continue;
    pending+=data;const lines=pending.split('\n');pending=lines.pop()!;
    for(const line of lines)if(rootStderrCategories.has(line)){if(categories.length<2)categories.push(line);}
   }
   if(pending)return {status:'TRUNCATED'};
   if(categories.length>1)return {status:'AMBIGUOUS'};
   return categories.length?{status:'AVAILABLE',category:categories[0],authority:'UNTRUSTED_FIXED_STDERR_HINT_NOT_VERDICT'}:{status:'UNCLASSIFIED'};
  };
  return Object.freeze(await Promise.race([read(),aborted]));
 }catch(error){
  const reason=boundaryReason(),malformed=own(error,'name')==='ZodError'||(types.isNativeError(error)&&own(Object.getPrototypeOf(error),'name')==='SyntaxError');
  return Object.freeze({status:reason==='VERCEL_RESPONSE_TOO_LARGE'?'TRUNCATED':
   timedOut||clock()>=deadline||reason==='VERCEL_REQUEST_DEADLINE'?'DEADLINE':malformed?'MALFORMED':'UNAVAILABLE'});
 }finally{
  clearTimeout(timer);controller.signal.removeEventListener('abort',rejectAbort);controller.abort();
  try{logs?.close?.();}catch{/* Diagnostics never block STOP. */}
 }
}
