import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, lstatSync, realpathSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import pin from "./vercel-sdk-pin.generated.json";
import { VERCEL_SANDBOX_SDK_VERSION } from "./vercel-transport";

const issued = new WeakSet<object>();
export type PinnedVercelSdk = Readonly<{version:typeof VERCEL_SANDBOX_SDK_VERSION;sourcePinHash:string;
  create(params:unknown):Promise<unknown>;get(params:unknown):Promise<unknown>;list(params:unknown):Promise<unknown>}>;
/** Public SDK file verification only. No package import, credential or I/O authority. */
export function verifyPinnedVercelSdkFiles(directory:string):string {
  if(pin.format!=="vercel-sdk-source-pin-v1"||pin.package!=="@vercel/sandbox"||pin.version!==VERCEL_SANDBOX_SDK_VERSION)
    throw Error("VERCEL_SDK_PIN_MISMATCH");
  const root=realpathSync(directory);
  for(const [relative,expected]of Object.entries(pin.files)){
    const file=resolve(root,relative);
    if(!file.startsWith(root+"/")||lstatSync(file).isSymbolicLink()||!lstatSync(file).isFile()||
      createHash("sha256").update(readFileSync(file)).digest("hex")!==expected)
      throw Error("VERCEL_SDK_SOURCE_MISMATCH");
  }
  const pkg=JSON.parse(readFileSync(join(root,"package.json"),"utf8")) as {name?:unknown;version?:unknown};
  if(pkg.name!==pin.package||pkg.version!==pin.version)throw Error("VERCEL_SDK_PACKAGE_MISMATCH");
  return createHash("sha256").update(JSON.stringify(pin)).digest("hex");
}
/** Called only by approved server composition AFTER CI installs the exact SDK.
 * No ambient credential resolver is invoked here. Returned SDK methods still
 * require explicit credentials, captured transport and consumed owning fences. */
export async function loadPinnedVercelSdk(ownedCandidateDirectory?:string):Promise<PinnedVercelSdk>{
  if(process.versions.node.split(".")[0]!=="22")throw Error("VERCEL_NODE22_REQUIRED");
  const require=createRequire(typeof __filename==="string"?__filename:resolve(process.cwd(),"functions/package.json"));
  let packagePath:string,entry:string;
  try{
    packagePath=ownedCandidateDirectory?join(realpathSync(ownedCandidateDirectory),"package.json"):require.resolve("@vercel/sandbox/package.json");
    entry=ownedCandidateDirectory?join(realpathSync(ownedCandidateDirectory),"dist/index.cjs"):require.resolve("@vercel/sandbox");
  }
  catch{throw Error("VERCEL_SDK_NOT_INSTALLED");}
  const root=dirname(packagePath),sourcePinHash=verifyPinnedVercelSdkFiles(root);
  if(realpathSync(entry)!==realpathSync(join(root,"dist/index.cjs")))throw Error("VERCEL_SDK_CJS_ENTRY_MISMATCH");
  const imported=await import(pathToFileURL(entry).href) as {Sandbox?:unknown;default?:{Sandbox?:unknown}};
  const rawSandbox=imported.Sandbox??imported.default?.Sandbox;
  if(typeof rawSandbox!=="function")throw Error("VERCEL_SDK_EXPORT_MISMATCH");
  const sandbox=rawSandbox as {create?:unknown;get?:unknown;list?:unknown};
  if(typeof sandbox.create!=="function"||typeof sandbox.get!=="function"||typeof sandbox.list!=="function")
    throw Error("VERCEL_SDK_EXPORT_MISMATCH");
  const api=Object.freeze({version:VERCEL_SANDBOX_SDK_VERSION,sourcePinHash,
    create:sandbox.create.bind(sandbox) as (params:unknown)=>Promise<unknown>,
    get:sandbox.get.bind(sandbox) as (params:unknown)=>Promise<unknown>,
    list:sandbox.list.bind(sandbox) as (params:unknown)=>Promise<unknown>});
  issued.add(api);return api;
}
export function isPinnedVercelSdk(value:unknown):value is PinnedVercelSdk {
  return value!==null&&typeof value==="object"&&issued.has(value);
}
