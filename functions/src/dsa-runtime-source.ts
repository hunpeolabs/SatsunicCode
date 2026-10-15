import { readFileSync,lstatSync,realpathSync,readdirSync } from "node:fs";
import { resolve,sep } from "node:path";
import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { metadataHash } from "./execution/proofs";
const hash=z.string().regex(/^[a-f0-9]{64}$/);
const schema=z.object({format:z.literal("feedcode-runtime-source-seal-v1"),
  files:z.record(hash),compatibleImplementationRevisions:z.array(hash).max(16)}).strict();
/** Compiled package verification only. No token, SDK, network or cloud writes. */
export function verifyDsaRuntimeSourceFiles(root:string,expectedRevision:string){
  hash.parse(expectedRevision);root=realpathSync(root);
  const sealFile=resolve(root,"functions/src/dsa-runtime-source-seal.json"),sealInfo=lstatSync(sealFile);
  if(!sealInfo.isFile()||sealInfo.isSymbolicLink()||realpathSync(sealFile)!==sealFile)throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  const seal=schema.parse(JSON.parse(readFileSync(sealFile,"utf8")));
  if(metadataHash(seal)!==expectedRevision||Object.keys(seal.files).length<20||Object.keys(seal.files).length>8192)
    throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  let scanned=0;
  const inventory=(directory:string,depth:number)=>{
    if(depth>32)throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
    for(const name of readdirSync(resolve(root,directory))){
      const relative=directory?directory+"/"+name:name,file=resolve(root,relative),info=lstatSync(file);
      if(info.isSymbolicLink())throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
      if(info.isDirectory())inventory(relative,depth+1);
      else if(info.isFile()&&/\.(js|json)$/.test(name)&&relative!=="functions/src/dsa-runtime-source-seal.json"){
        if(++scanned>8192||!seal.files[relative])throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
      }
    }
  };
  inventory("",0);
  if(scanned!==Object.keys(seal.files).length)throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  for(const [relative,digest] of Object.entries(seal.files)){
    const file=resolve(root,relative);
    if(!file.startsWith(root+sep)||relative.split('/').includes('..')||!/^[-a-zA-Z0-9_./]+\.(js|json)$/.test(relative)||
      lstatSync(file).isSymbolicLink()||!lstatSync(file).isFile()||realpathSync(file)!==file||
      createHash("sha256").update(readFileSync(file)).digest("hex")!==digest)throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  }
  for(const required of ["dsa-callables.js","dsa-runtime.js","dsa-runtime-workers.js","dsa-runtime-source.js","dsa-runtime-credential.js"])
    if(!seal.files[`functions/src/${required}`])throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  return Object.freeze({revision:expectedRevision,compatibleImplementationRevisions:Object.freeze([...seal.compatibleImplementationRevisions])});
}
let cached:ReturnType<typeof verifyDsaRuntimeSourceFiles>|undefined;
export function getDsaRuntimeSourceIdentity(){
  const revision=process.env.DSA_VERCEL_IMPLEMENTATION_REVISION;
  if(!revision)throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  if(!cached||cached.revision!==revision)cached=verifyDsaRuntimeSourceFiles(resolve(__dirname,"../.."),revision);
  return cached;
}
