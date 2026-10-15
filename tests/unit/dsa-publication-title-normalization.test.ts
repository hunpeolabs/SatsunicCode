import { createHash, randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import current from "../../content/original/dsa/public-index.generated.json";
import { bindingOf, parseDsaDraftIndex } from "../../packages/contracts/src/dsa-public";
import { studioDsaInput } from "../../packages/domain/src/studio-dsa";
import { getServerDsaPublicRegistry } from "../../functions/src/execution/public-registry";
import { planStudioDsaChange } from "../../functions/src/studio-dsa";
import { verifyDsaPublishedReaderResult } from "../../packages/contracts/src/dsa-published-reader";
const at = Date.UTC(2026,9,14), registry = getServerDsaPublicRegistry();
const entries = parseDsaDraftIndex(current).entries;
const digest = async (bytes:Uint8Array)=>createHash("sha256").update(bytes).digest("hex");
describe("editorial title normalization preserves all immutable artifact bindings",()=>{
  it("saves all900 locale projections and verifies all450 exact public artifact hashes",async()=>{
    expect(entries).toHaveLength(450); let mismatches=0;
    for(const entry of entries){
      const binding=bindingOf(entry),descriptor=registry.registration.get(binding),publicArtifact=await registry.artifacts.get(binding);
      const publication=(locale:"en"|"vi")=>({id:`title-${locale}`,revision:1,publishedAtMs:at,dependencies:[],input:studioDsaInput.parse({
        format:"studio-dsa-bound-v1",kind:"challenge",track:"dsa",slug:binding.slug,locale,binding,title:entry.title[locale],
        difficulty:descriptor.difficulty,rights:"Independent fixture rights",outcome:"Owned fixture outcome",relatedIds:[]})});
      for(const locale of ["en","vi"] as const){
        const input=publication(locale).input;
        if(entry.title[locale]!==input.title)mismatches++;
        const plan=await planStudioDsaChange({get:async()=>undefined},{uid:"owned-author",now:at,
          access:{active:true,roles:["editor"],tracks:["dsa"],expiresAtMs:at+10000},
          command:{requestId:randomUUID(),id:`title-${locale}`,action:"save",expectedRevision:0,input}},registry.registration);
        expect(plan.writes.some(w=>w.path===`studioContent/title-${locale}`)).toBe(true);
      }
      const result=await verifyDsaPublishedReaderResult({schemaVersion:"dsa-published-reader-v1",state:"PUBLISHED",
        pair:{format:"dsa-publication-pair-v1",binding,versions:{en:"title-en--1",vi:"title-vi--1"},publishedAtMs:at},
        en:publication("en"),vi:publication("vi"),publicArtifact},digest);
      expect(result.state).toBe("PUBLISHED");
      if(result.state==="PUBLISHED")expect(result.publicArtifact.title).toEqual(entry.title);
    }
    expect(mismatches).toBe(5);
  });
  it("still rejects changed visible text rather than normalizing arbitrary titles",async()=>{
    const entry=entries.find(e=>e.slug==="sqrtx")!,binding=bindingOf(entry);
    for(const title of ["Sqrt (x)","Sqrt(x) altered"]){
      await expect(planStudioDsaChange({get:async()=>undefined},{uid:"owned-author",now:at,
        access:{active:true,roles:["editor"],tracks:["dsa"],expiresAtMs:at+10000},command:{requestId:randomUUID(),
          id:"title-en",action:"save",expectedRevision:0,input:{format:"studio-dsa-bound-v1",kind:"challenge",track:"dsa",
            slug:binding.slug,locale:"en",binding,title,difficulty:registry.registration.get(binding).difficulty,
            rights:"Owned rights",outcome:"Owned outcome",relatedIds:[]}}},registry.registration)).rejects.toMatchObject({code:"ARTIFACT_METADATA_MISMATCH"});
    }
  });
});
