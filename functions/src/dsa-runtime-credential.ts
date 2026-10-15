import { applicationDefault } from "firebase-admin/app";
import type { Firestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { metadataHash } from "./execution/proofs";
import { boundedDsaRuntimeRead } from "./dsa-runtime-read";
const sha=z.string().regex(/^[a-f0-9]{64}$/);
const schema=z.object({format:z.literal("feedcode-runtime-credential-v1"),enabled:z.literal(true),
  teamId:z.literal("team_dtLGNjdUdVHnPLE22vOJlugW"),projectId:z.literal("prj_4AsB83CJcDdimYUe6aqieEoOWoIt"),
  resource:z.string().regex(/^projects\/295420145391\/secrets\/feedcode-vercel-sandbox-runtime\/versions\/[1-9][0-9]{0,8}$/),
  tokenMode:z.literal("EXPLICIT_NON_JWT_PAT"),providerScope:z.literal("EXACT_PROJECT_NOT_SANDBOX_ONLY"),scopeEvidenceHash:sha,
  tokenSha256:sha,issuedAtBasis:z.literal("CREATION_OBSERVED"),issuedAtMs:z.number().int().positive(),
  expiryBasis:z.literal("PROVIDER_UI_DATE_CONSERVATIVE_OPERATIONAL_CUTOFF"),providerExpiresOn:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expiresAtMs:z.number().int().positive()}).strict();
function crc32c(bytes:Buffer){let crc=0xffffffff;for(const byte of bytes){crc^=byte;
  for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0x82f63b78:0);}return (crc^0xffffffff)>>>0;}
/** Worker-only producer. Reads one explicitly versioned secret after candidate-
 * bound metadata checks. Importing this module accesses no ADC/secret/network. */
export async function readDsaRuntimeCredential(db:Firestore,revision:string,options:Readonly<{
  clock?:()=>number;network?:typeof globalThis.fetch;googleToken?:()=>Promise<string>;
}>={}){
  const now=(options.clock??Date.now)();sha.parse(revision);
  const metadata=schema.parse((await boundedDsaRuntimeRead(()=>db.doc(`executionRuntimeCredentials/${revision}`).get(),10000)).data());
  // The provider UI supplies a calendar date, not a verified UTC instant.
  // Cut off before that date can begin even at UTC+14. issuedAtMs is the
  // observed creation time under its explicit basis, never provider attestation.
  const uiDate=Date.parse(metadata.providerExpiresOn+"T00:00:00.000Z");
  if(metadataHash(metadata)!==revision||metadata.issuedAtMs>now||metadata.expiresAtMs<=now+120000||
    metadata.expiresAtMs<=metadata.issuedAtMs||metadata.expiresAtMs-metadata.issuedAtMs>90*86400000||
    !Number.isFinite(uiDate)||new Date(uiDate).toISOString().slice(0,10)!==metadata.providerExpiresOn||metadata.expiresAtMs>uiDate-14*3600000)
    throw Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
  const googleToken=await boundedDsaRuntimeRead(options.googleToken??(async()=>{
    const token=await applicationDefault().getAccessToken();return token.access_token;
  }),5000);
  if(!googleToken)throw Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
  const response=await (options.network??globalThis.fetch)(`https://secretmanager.googleapis.com/v1/${metadata.resource}:access`,{
    headers:{Authorization:`Bearer ${googleToken}`},redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!response.ok||!response.body)throw Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let bytes=0;
  try{for(;;){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;
    if(bytes>16384)throw Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");chunks.push(part.value);}}
  finally{void reader.cancel().catch(()=>undefined);}
  const payload=z.object({name:z.string(),payload:z.object({data:z.string(),dataCrc32c:z.string().regex(/^[0-9]{1,10}$/)}).strict()})
    .passthrough().parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  const raw=Buffer.from(payload.payload.data,"base64"),token=raw.toString("utf8");
  if(payload.name!==metadata.resource||raw.toString("base64")!==payload.payload.data||raw.byteLength<8||raw.byteLength>4096||
    Number(payload.payload.dataCrc32c)!==crc32c(raw)||createHash("sha256").update(raw).digest("hex")!==metadata.tokenSha256||
    Buffer.from(token,"utf8").compare(raw)!==0||/[^\x21-\x7e]/.test(token)||token.split('.').length===3)
    throw Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
  if(metadata.expiresAtMs<=(options.clock??Date.now)()+120000)throw Error("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
  if(metadata.expiresAtMs-now<=86400000)console.warn(JSON.stringify({event:"DSA_RUNTIME_CREDENTIAL_ROTATION_DUE_V1"}));
  return token;
}
