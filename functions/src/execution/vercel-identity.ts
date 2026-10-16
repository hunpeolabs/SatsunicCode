import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { VERCEL_SANDBOX_SDK_VERSION } from "./vercel-transport";
const hash=z.string().regex(/^[a-f0-9]{64}$/);
export const vercelTargetSchema=z.object({provider:z.literal("vercel-sandbox"),
  firebaseProject:z.literal("satsuniccode"),teamId:z.string().regex(/^team_[a-zA-Z0-9_-]{1,100}$/),
  projectId:z.string().regex(/^prj_[a-zA-Z0-9_-]{1,100}$/)}).strict();
export type VercelTarget=z.infer<typeof vercelTargetSchema>;
/** Same pool across runtime/image/region rollout; fresh configuration cannot
 * multiply the product's two-slot capacity or inherit another project authority. */
export function vercelProviderScopeHash(raw:unknown):string {
  const target=vercelTargetSchema.parse(raw);
  return createHash("sha256").update("feedcode-vercel-scope-v1\n"+JSON.stringify(target)).digest("hex");
}
const legacyProfile=z.object({format:z.literal("vercel-runner-profile-v1"),
  target:vercelTargetSchema,sdkVersion:z.literal(VERCEL_SANDBOX_SDK_VERSION),
  imageReference:z.string().max(512).regex(/^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/),
  imageDigest:hash,entrypointHash:hash,harnessHash:hash,protocolHash:hash,
  resourceProfileHash:hash,startProtocolHash:hash,region:z.string().regex(/^[a-z]{3}[0-9]$/),
  vcpus:z.literal(1),persistent:z.literal(false),networkPolicy:z.literal("deny-all"),
  ports:z.array(z.never()).max(0),mounts:z.array(z.never()).max(0),
  sessionTimeoutMs:z.literal(60000),learnerMemoryBytes:z.literal(536870912),
  memoryEnforcementRevision:hash,
}).strict();
const wholeVmProfile=legacyProfile.omit({learnerMemoryBytes:true}).extend({
  format:z.literal("vercel-runner-profile-v2"),resourceModel:z.literal("whole-vm-v1"),
  vcpus:z.literal(2),providerMemoryMb:z.literal(4096),learnerDedicatedMemoryBytes:z.null(),
  memoryVerdictAvailable:z.literal(false),
}).strict();
const wholeVmPerformanceProfile=wholeVmProfile.extend({
  format:z.literal("vercel-runner-profile-v3"),vcpus:z.literal(4),providerMemoryMb:z.literal(8192),
}).strict();
export const vercelRunnerProfileSchema=z.discriminatedUnion("format",[legacyProfile,wholeVmProfile,wholeVmPerformanceProfile]).superRefine((v,ctx)=>{
  if(!v.imageReference.endsWith("@sha256:"+v.imageDigest))
    ctx.addIssue({code:z.ZodIssueCode.custom,message:"VERCEL_IMAGE_DIGEST_MISMATCH"});
});
export type VercelRunnerProfile=z.infer<typeof vercelRunnerProfileSchema>;
export const vercelProviderMemoryMb=(profile:VercelRunnerProfile):number=>profile.vcpus*2048;
/** VCR returns this one canonical hostless form. Preserve the pinned namespace,
 * repository and digest exactly; never normalize another registry or alias. */
export function matchesPinnedVercelImage(expected:string,observed:unknown):boolean {
  if(observed===expected)return true;
  return typeof observed==="string"&&/^vcr\.vercel\.com\/hunpeolabs\/feedcode-dsa\/(?:feedcode-json|feedcode-native)@sha256:[a-f0-9]{64}$/.test(expected)&&
    observed===expected.slice("vcr.vercel.com/".length);
}
/** Identity digest only. Schema/digest does NOT establish VM allocation,
 * memory enforcement, access, budget, receipt provenance or qualification. */
export function vercelRunnerProfileHash(raw:unknown):string {
  const profile=vercelRunnerProfileSchema.parse(raw);
  return createHash("sha256").update("feedcode-"+profile.format+"\n"+JSON.stringify(profile)).digest("hex");
}
