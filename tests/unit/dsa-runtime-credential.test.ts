import { createHash } from "node:crypto";
import { describe,it,expect,vi } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { readDsaRuntimeCredential } from "../../functions/src/dsa-runtime-credential";
import { metadataHash } from "../../functions/src/execution/proofs";
const at=Date.UTC(2026,9,14),token="123456789",digest=createHash("sha256").update(token).digest("hex"),
  resource="projects/295420145391/secrets/feedcode-vercel-sandbox-runtime/versions/1";
function setup(changes:Record<string,unknown>={}){
  const metadata={format:"feedcode-runtime-credential-v1",enabled:true,teamId:"team_dtLGNjdUdVHnPLE22vOJlugW",
    projectId:"prj_4AsB83CJcDdimYUe6aqieEoOWoIt",resource,tokenMode:"EXPLICIT_NON_JWT_PAT",tokenSha256:digest,
    providerScope:"EXACT_PROJECT_NOT_SANDBOX_ONLY",scopeEvidenceHash:createHash("sha256").update("synthetic-scope-readback").digest("hex"),
    issuedAtBasis:"CREATION_OBSERVED",expiryBasis:"PROVIDER_UI_DATE_CONSERVATIVE_OPERATIONAL_CUTOFF",providerExpiresOn:"2027-01-13",
    issuedAtMs:at-1000,expiresAtMs:at+2*86400000,...changes},revision=metadataHash(metadata),
    db={doc:()=>({get:async()=>({data:()=>metadata})})} as unknown as Firestore,
    googleToken=vi.fn(async()=>"synthetic-google-access"),network=vi.fn(async(_url:RequestInfo|URL)=>new Response(JSON.stringify({name:resource,
      payload:{data:Buffer.from(token).toString("base64"),dataCrc32c:String(0xe3069283)}})));
  return {db,revision,googleToken,network,clock:()=>at};
}
describe("worker credential producer; injected HTTP/ADC only, no real secret access",()=>{
  it("reads only exact version and validates CRC32C plus candidate-bound token digest",async()=>{
    const s=setup();expect(await readDsaRuntimeCredential(s.db,s.revision,s)).toBe(token);
    expect(s.network).toHaveBeenCalledTimes(1);
    expect(s.network.mock.calls[0]?.[0]).toBe(`https://secretmanager.googleapis.com/v1/${resource}:access`);
  });
  it("rejects expiry, disabled or foreign metadata before obtaining any Google token",async()=>{
    for(const changes of [{expiresAtMs:at+120000},{expiresAtMs:at+91*86400000},{enabled:false},
      {resource:resource.replace("/versions/1","/versions/latest")},{teamId:"team_foreign"}]){
      const s=setup(changes);await expect(readDsaRuntimeCredential(s.db,s.revision,s)).rejects.toThrow();
      expect(s.googleToken).not.toHaveBeenCalled();expect(s.network).not.toHaveBeenCalled();
    }
  });
  it("accepts exactly the human-approved90day maximum with unchanged120second expiry fence",async()=>{
    const s=setup({issuedAtMs:at,expiresAtMs:at+90*86400000});
    expect(await readDsaRuntimeCredential(s.db,s.revision,s)).toBe(token);
  });
  it("uses a conservative operational cutoff instead of inventing provider UI UTC expiry",async()=>{
    const s=setup({providerExpiresOn:"2027-01-12",expiresAtMs:Date.parse("2027-01-11T00:00:00Z")});
    expect(await readDsaRuntimeCredential(s.db,s.revision,s)).toBe(token);
    const late=setup({providerExpiresOn:"2027-01-12",expiresAtMs:Date.parse("2027-01-12T00:00:00Z")});
    await expect(readDsaRuntimeCredential(late.db,late.revision,late)).rejects.toThrow("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
    expect(late.googleToken).not.toHaveBeenCalled();
  });
  it("rejects foreign secret version, CRC or changed token without returning the payload",async()=>{
    for(const variant of ["version","crc","token"]){const s=setup(),network=vi.fn(async()=>new Response(JSON.stringify({
      name:variant==="version"?resource.replace("/1","/2"):resource,payload:{data:Buffer.from(variant==="token"?"changed-token":token).toString("base64"),
        dataCrc32c:variant==="crc"?"0":String(0xe3069283)}})));
      await expect(readDsaRuntimeCredential(s.db,s.revision,{...s,network})).rejects.toThrow("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
    }
  });
  it("rejects overlarge or non-success secret responses",async()=>{
    for(const response of [new Response("denied",{status:403}),new Response("x".repeat(16385))]){
      const s=setup();await expect(readDsaRuntimeCredential(s.db,s.revision,{...s,network:vi.fn(async()=>response)}))
        .rejects.toThrow("DSA_RUNTIME_CREDENTIAL_UNAVAILABLE");
    }
  });
  it("times out Google credential reads without issuing a late secret request or retry",async()=>{
    vi.useFakeTimers();let release:(value:string)=>void=()=>undefined;
    try{
      const s=setup(),googleToken=vi.fn(()=>new Promise<string>(resolve=>{release=resolve;})),
        pending=readDsaRuntimeCredential(s.db,s.revision,{...s,googleToken}),
        rejected=expect(pending).rejects.toThrow("DSA_CONFIGURATION_UNAVAILABLE");
      await vi.advanceTimersByTimeAsync(5001);await rejected;
      release("synthetic-late-google-token");await Promise.resolve();
      expect(googleToken).toHaveBeenCalledTimes(1);expect(s.network).not.toHaveBeenCalled();
    }finally{vi.useRealTimers();}
  });
});
