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
