import { createHash } from "node:crypto";
import{describe,it,expect}from"vitest";
import{vercelProviderScopeHash,vercelRunnerProfileSchema,vercelRunnerProfileHash,matchesPinnedVercelImage}from"../../functions/src/execution/vercel-identity";
const h="a".repeat(64),target={provider:"vercel-sandbox",firebaseProject:"satsuniccode",teamId:"team_inert",projectId:"prj_inert"};
const profile=()=>({format:"vercel-runner-profile-v1",target,sdkVersion:"3.8.0",imageReference:"owned/runner@sha256:"+h,
  imageDigest:h,entrypointHash:h,harnessHash:h,protocolHash:h,resourceProfileHash:h,startProtocolHash:h,region:"iad1",
  vcpus:1,persistent:false,networkPolicy:"deny-all",ports:[],mounts:[],sessionTimeoutMs:60000,
  learnerMemoryBytes:536870912,memoryEnforcementRevision:h});
describe("Vercel configuration identity; no authority/qualification",()=>{
  it("accepts only exact pinned VCR hostname removal, preserving namespace/repository/digest",()=>{
    for(const repo of ['feedcode-json','feedcode-native']){
      const full=`vcr.vercel.com/hunpeolabs/feedcode-dsa/${repo}@sha256:${h}`,canonical=full.slice('vcr.vercel.com/'.length);
      expect(matchesPinnedVercelImage(full,canonical)).toBe(true);expect(matchesPinnedVercelImage(full,full)).toBe(true);
      for(const other of [canonical.replace('hunpeolabs','other'),canonical.replace('feedcode-dsa','other'),
        canonical.replace(repo,'other'),canonical.replace(h,'b'.repeat(64)),'https://'+full,'evil.example/'+canonical,
        '/'+canonical,canonical+'?x=1',canonical.toUpperCase(),undefined])expect(matchesPinnedVercelImage(full,other)).toBe(false);
    }
    expect(matchesPinnedVercelImage('evil.example/hunpeolabs/feedcode-dsa/feedcode-json@sha256:'+h,
      'hunpeolabs/feedcode-dsa/feedcode-json@sha256:'+h)).toBe(false);
  });
  it("binds team/project while region/runtime/image changes preserve sharedscope but changeprofile",()=>{
    const first=vercelRunnerProfileSchema.parse(profile()),second={...first,region:"sin1"};
    expect(vercelProviderScopeHash(first.target)).toBe(vercelProviderScopeHash(second.target));
    expect(vercelRunnerProfileHash(first)).not.toBe(vercelRunnerProfileHash(second));
    expect(vercelProviderScopeHash({...target,projectId:"prj_other"})).not.toBe(vercelProviderScopeHash(target));
  });
  it("rejects mutableimage,persistentVM,network/openports,credentials andunreviewedprofile changes",()=>{
    for(const extra of [{imageReference:"owned/runner:latest"},{imageDigest:"b".repeat(64)},{persistent:true},
      {networkPolicy:"allow-all"},{ports:[3000]},{mounts:["shared"]},{env:{TOKEN:"inert"}},
      {sessionTimeoutMs:300000},{vcpus:2},{learnerMemoryBytes:2147483648},{sdkVersion:"latest"}])
      expect(vercelRunnerProfileSchema.safeParse({...profile(),...extra}).success).toBe(false);
  });
});

const wholeVm=()=>{const {learnerMemoryBytes:_memory,...base}=profile();return {...base,
  format:"vercel-runner-profile-v2",resourceModel:"whole-vm-v1",vcpus:2,providerMemoryMb:4096,
  learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false};};
describe("versioned whole VM identity",()=>{
  it("retains legacy canonical ordering and hash domain for consumed-job recovery",()=>{
    expect(vercelRunnerProfileHash(profile())).toBe(createHash("sha256").update("feedcode-vercel-runner-profile-v1\n"+JSON.stringify(profile())).digest("hex"));
    expect(vercelRunnerProfileHash(wholeVm())).not.toBe(vercelRunnerProfileHash(profile()));
    expect(vercelProviderScopeHash(wholeVm().target)).toBe(vercelProviderScopeHash(profile().target));
  });
  it("requires exactly 2 vCPU / 4096 MB with no dedicated learner memory or MLE promise",()=>{
    expect(vercelRunnerProfileSchema.parse(wholeVm()).format).toBe("vercel-runner-profile-v2");
    for(const change of [{vcpus:1},{providerMemoryMb:2048},{learnerDedicatedMemoryBytes:4096},
      {learnerMemoryBytes:536870912},{memoryVerdictAvailable:true},{resourceModel:"fallback"},
      {format:"vercel-runner-profile-v1"},{networkPolicy:"allow-all"},{persistent:true}])
      expect(vercelRunnerProfileSchema.safeParse({...wholeVm(),...change}).success).toBe(false);
  });
});


describe("4 vCPU performance profile preserves historical identities",()=>{
  const performance=()=>({...wholeVm(),format:"vercel-runner-profile-v3",vcpus:4,providerMemoryMb:8192});
  it("accepts only the exact 4/8192 pair and prevents v2 reinterpretation",()=>{
    expect(vercelRunnerProfileSchema.parse(performance()).vcpus).toBe(4);
    for(const change of [{vcpus:2},{providerMemoryMb:4096},{vcpus:8,providerMemoryMb:16384},
      {format:"vercel-runner-profile-v2"},{memoryVerdictAvailable:true},{networkPolicy:"allow-all"}])
      expect(vercelRunnerProfileSchema.safeParse({...performance(),...change}).success).toBe(false);
    expect(vercelRunnerProfileSchema.safeParse({...wholeVm(),vcpus:4,providerMemoryMb:8192}).success).toBe(false);
  });
  it("retains v2 canonical bytes and shares capacity without inheriting qualification",()=>{
    const parsed=vercelRunnerProfileSchema.parse(wholeVm());
    const historical=createHash("sha256").update("feedcode-vercel-runner-profile-v2\n"+JSON.stringify(parsed)).digest("hex");
    expect(vercelRunnerProfileHash(wholeVm())).toBe(historical);
    expect(vercelRunnerProfileHash(performance())).not.toBe(historical);
    expect(vercelProviderScopeHash(performance().target)).toBe(vercelProviderScopeHash(wholeVm().target));
  });
});
