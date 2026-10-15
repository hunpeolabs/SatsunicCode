import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { createDsaExecutionApi } from "./execution/api";
import { buildDsaExecutionRegistration } from "./execution/registration";
import { getServerDsaPublicRegistry } from "./execution/public-registry";
import { metadataHash, qualifiedDsaFixedPolicyHash, type DsaProofVerifierPort } from "./execution/proofs";
import { vercelRunnerProfileSchema, vercelRunnerProfileHash } from "./execution/vercel-identity";
import type { ConfiguredExecutionProvider } from "./execution/controller";
import { parseDsaReaderBinding } from "../../packages/contracts/src/dsa-public";
import { boundedDsaRuntimeRead } from "./dsa-runtime-read";

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const manifestSchema = z.object({format:z.literal("feedcode-runtime-manifest-v1"),
  implementationRevision:hash,enabled:z.boolean(),expiresAtMs:z.number().int().positive(),
  profiles:z.array(z.object({profile:vercelRunnerProfileSchema,qualificationHash:hash}).strict()).min(1).max(2),
  registrationShards:z.array(hash).min(1).max(256),
  limits:z.object({daily:z.number().int().min(1).max(20),concurrent:z.literal(1)}).strict(),
}).strict();
const qualificationSchema = z.object({format:z.literal("feedcode-runtime-profile-qualification-v1"),
  status:z.literal("QUALIFIED"),profileHash:hash,implementationRevision:hash,
  evidenceHash:hash,qualifiedAtMs:z.number().int().positive(),expiresAtMs:z.number().int().positive(),
}).strict();
const shardSchema = z.object({format:z.literal("feedcode-runtime-registration-shard-v1"),
  entries:z.array(z.unknown()).min(1).max(128)}).strict();
const fail = async ():Promise<never> => {throw Error("PROVIDER_PORT_UNAVAILABLE");};

/** Read-only runtime configuration. This module never reads a provider secret,
 * imports the SDK or writes qualification, policies or financial controls. */
export async function loadDsaRuntime(db:Firestore, revision:string, clock:()=>number=Date.now, recoveryOnly=false,
  sourceIdentity?:Readonly<{revision:string;compatibleImplementationRevisions:readonly string[]}>) {
  hash.parse(revision);
  const began=clock(),deadline=performance.now()+10000,
    read=(path:string)=>boundedDsaRuntimeRead(()=>db.doc(path).get(),Math.min(10000,deadline-performance.now())),
    manifest=manifestSchema.parse((await read(`executionRuntimeManifests/${revision}`)).data());
  if(metadataHash(manifest)!==revision||(!recoveryOnly&&(!manifest.enabled||manifest.expiresAtMs<=began)))throw Error("DSA_CONFIGURATION_UNAVAILABLE");
  if(!sourceIdentity||(manifest.implementationRevision!==sourceIdentity.revision&&
    (!recoveryOnly||!sourceIdentity.compatibleImplementationRevisions.includes(manifest.implementationRevision))))
    throw Error("DSA_DEPLOYED_SOURCE_MISMATCH");
  const registry=getServerDsaPublicRegistry(), profiles=new Map<string,z.infer<typeof vercelRunnerProfileSchema>>();
  let expiresAtMs=Math.min(began+30000,manifest.expiresAtMs);
  for(const entry of manifest.profiles){
    const profile=entry.profile, profileHash=vercelRunnerProfileHash(profile),
      qualification=qualificationSchema.parse((await read(`executionRuntimeQualifications/${entry.qualificationHash}`)).data());
    if(metadataHash(qualification)!==entry.qualificationHash||qualification.profileHash!==profileHash||
      qualification.implementationRevision!==manifest.implementationRevision||qualification.qualifiedAtMs>began||
      (!recoveryOnly&&qualification.expiresAtMs<=began)||qualification.expiresAtMs<=qualification.qualifiedAtMs||profiles.has(profileHash)||
      profile.region!=="sin1"||profile.target.teamId!=="team_dtLGNjdUdVHnPLE22vOJlugW"||
      profile.target.projectId!=="prj_4AsB83CJcDdimYUe6aqieEoOWoIt")throw Error("QUALIFICATION_UNAVAILABLE");
    profiles.set(profileHash,profile);expiresAtMs=Math.min(expiresAtMs,qualification.expiresAtMs);
  }
  const entries:unknown[]=[],seen=new Set<string>();let bytes=0;
  for(let offset=0;offset<manifest.registrationShards.length;offset+=4){
    if(clock()-began>10000)throw Error("DSA_CONFIGURATION_UNAVAILABLE");
    const batch=manifest.registrationShards.slice(offset,offset+4);
    if(new Set(batch).size!==batch.length||batch.some(id=>seen.has(id)))throw Error("INVALID_EXECUTION_REGISTRATION");
    batch.forEach(id=>seen.add(id));
    const shards=await Promise.all(batch.map(async id=>{
      const shard=shardSchema.parse((await read(`executionRuntimeRegistrationShards/${id}`)).data());
      if(metadataHash(shard)!==id)throw Error("INVALID_EXECUTION_REGISTRATION");
      return shard;
    }));
    for(const shard of shards){bytes+=Buffer.byteLength(JSON.stringify(shard));
      if(bytes>33554432)throw Error("INVALID_EXECUTION_REGISTRATION");entries.push(...shard.entries);}
  }
  const artifacts=new Map<string,unknown>();
  for(const raw of entries){
    const binding=parseDsaReaderBinding(z.object({publicBinding:z.unknown()}).passthrough().parse(raw).publicBinding);
    if(!artifacts.has(binding.revision))artifacts.set(binding.revision,await registry.artifacts.get(binding));
  }
  const executions=buildDsaExecutionRegistration(entries,artifacts,registry.registration),policyHashes=new Set<string>();
  for(const raw of entries){
    const policy=(raw as {policy:import("./execution/proofs").DsaFixedPolicy}).policy,
      profile=profiles.get(policy.vercel?.profileHash??"");
    if(!profile||policy.imageId!==profile.imageDigest||policy.entrypointHash!==profile.entrypointHash||
      policy.harnessHash!==profile.harnessHash||policy.protocolHash!==profile.protocolHash||
      policy.resourceProfileHash!==profile.resourceProfileHash||policy.vercel?.startProtocolHash!==profile.startProtocolHash||
      policy.vercel.memoryEnforcementRevision!==profile.memoryEnforcementRevision||policy.vercel.imageReference!==profile.imageReference||
      policy.vercel.sdkVersion!==profile.sdkVersion||metadataHash(policy.target)!==metadataHash(profile.target))
      throw Error("INVALID_EXECUTION_REGISTRATION");
    policyHashes.add(qualifiedDsaFixedPolicyHash(policy));
  }
  const enabled=()=>!recoveryOnly&&clock()>=began&&clock()<expiresAtMs;
  const verifier:DsaProofVerifierPort=Object.freeze({implementationRevision:manifest.implementationRevision,
    dsaReadiness:(fixedHash:string,atMs:number)=>enabled()&&atMs>=began&&atMs<expiresAtMs&&policyHashes.has(fixedHash)?
      {kind:"READY" as const,implementationRevision:manifest.implementationRevision,policyHash:fixedHash,
        observedAtMs:began,expiresAtMs}:{kind:"UNAVAILABLE" as const},
    receipt:fail,outcome:fail,finalCost:fail,receiptDsa:fail,outcomeDsa:fail,finalCostDsa:fail});
  const provider:ConfiguredExecutionProvider=Object.freeze({get available(){return enabled();},
    implementationRevision:manifest.implementationRevision,dsaReadiness:verifier.dsaReadiness,
    createOnce:fail,readKnown:fail,createDsaOnce:fail,readDsaKnown:fail});
  if(!recoveryOnly&&!enabled())throw Error("DSA_CONFIGURATION_UNAVAILABLE");
  const api=createDsaExecutionApi({db,executions,publications:registry.registration,limits:manifest.limits,
    verifier,dsaVerifier:verifier,provider,clock});
  return Object.freeze({api,manifest,executions,profiles,expiresAtMs,enabled,readiness:verifier.dsaReadiness});
}
