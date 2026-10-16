import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod";
import { boundedDsaRuntimeRead } from "./dsa-runtime-read";

const hash=z.string().regex(/^[a-f0-9]{64}$/);
const admissionSchema=z.object({
  format:z.literal("feedcode-runtime-canary-admission-v1"),runtimeRevision:hash,
  actorUidSha256:hash,utcDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expiresAtMs:z.number().int().positive().max(8640000000000000),
}).strict();
type CanaryManifest=Readonly<{expiresAtMs:number;limits:Readonly<{daily:number;concurrent:number}>}>;

/** Additional server-only restriction; never supplies qualification or budget.
 * Exactly one immutable owner/day plus the existing atomic shared daily quota
 * bounds new Run and Submit jobs together. No authorization decision is cached. */
export async function permitsDsaRuntimeCanary(db:Firestore,revision:string,ownerUid:string,
  manifest:CanaryManifest,clock:()=>number=Date.now):Promise<boolean>{
  try{
    if(!hash.safeParse(revision).success||manifest.limits.daily!==2||manifest.limits.concurrent!==1)return false;
    const snapshot=await boundedDsaRuntimeRead(()=>db.doc(`executionRuntimeCanaryAdmissions/${revision}`).get(),5000);
    const parsed=admissionSchema.safeParse(snapshot.exists?snapshot.data():undefined);
    if(!parsed.success)return false;
    const gate=parsed.data,now=clock();
    // Equal deadlines bind the coordinator's transactional policy expiry to the
    // canary window; a read begun before expiry cannot open a later UTC day.
    return Number.isSafeInteger(now)&&now>0&&gate.runtimeRevision===revision&&
      gate.expiresAtMs===manifest.expiresAtMs&&now<gate.expiresAtMs&&
      new Date(now).toISOString().slice(0,10)===gate.utcDay&&
      new Date(gate.expiresAtMs).toISOString().slice(0,10)===gate.utcDay&&
      createHash("sha256").update(ownerUid,"utf8").digest("hex")===gate.actorUidSha256;
  }catch{return false;}
}
