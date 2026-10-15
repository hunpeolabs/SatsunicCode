import { z } from "zod/v3";
/** Pure two-slot planning. Caller MUST read and write both slots together with
 * the owning dispatch/money fence in one transaction; no SDK or I/O authority.
 * A timeout/TTL alone never releases possibly running provider capacity. */
const hash=z.string().regex(/^[a-f0-9]{64}$/), instant=z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const vercelCapacityBindingSchema=z.object({providerScopeHash:hash,dispatchId:hash,
  attemptId:z.string().uuid(),requestId:z.string().uuid(),ownerUid:z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),policyHash:hash}).strict();
export type VercelCapacityBinding=z.infer<typeof vercelCapacityBindingSchema>;
export const vercelCapacitySlotSchema=vercelCapacityBindingSchema.extend({format:z.literal("vercel-capacity-v1"),
  slot:z.union([z.literal(0),z.literal(1)]),generation:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  state:z.enum(["HELD","FREE"]),changedAtMs:instant,cleanupProofHash:hash.optional()}).strict().superRefine((v,ctx)=>{
    if((v.state==="FREE")!==(v.cleanupProofHash!==undefined))ctx.addIssue({code:z.ZodIssueCode.custom,message:"INVALID_CAPACITY_RELEASE"});
  });
export type VercelCapacitySlot=z.infer<typeof vercelCapacitySlotSchema>;
const keys=["providerScopeHash","dispatchId","attemptId","requestId","ownerUid","policyHash"] as const;
const same=(slot:VercelCapacitySlot,binding:VercelCapacityBinding)=>keys.every(key=>slot[key]===binding[key]);
export function planVercelCapacityAcquire(rawSlots: readonly unknown[], rawBinding:VercelCapacityBinding,atMs:number):
  {kind:"FULL"}|{kind:"REPLAY";slot:VercelCapacitySlot}|{kind:"ACQUIRED";slot:VercelCapacitySlot} {
  const binding=vercelCapacityBindingSchema.parse(rawBinding);instant.parse(atMs);
  if(rawSlots.length!==2)throw Error("INVALID_VERCEL_SLOT_SNAPSHOT");
  const slots=rawSlots.map((raw,index)=>{
    if(raw===undefined)return undefined;
    const slot=vercelCapacitySlotSchema.parse(raw);
    if(slot.slot!==index||slot.providerScopeHash!==binding.providerScopeHash||atMs<slot.changedAtMs)
      throw Error("INVALID_VERCEL_SLOT_SCOPE");
    if(slot.dispatchId===binding.dispatchId&&!same(slot,binding))throw Error("VERCEL_SLOT_BINDING_CONFLICT");
    return slot;
  });
  const existing=slots.find(slot=>slot&&same(slot,binding));
  if(existing){if(existing.state==="FREE")throw Error("VERCEL_SLOT_RELEASED_FINAL");return {kind:"REPLAY",slot:existing};}
  const free=slots.findIndex(slot=>!slot||slot.state==="FREE");if(free<0)return {kind:"FULL"};
  const generation=(slots[free]?.generation??0)+1;
  return {kind:"ACQUIRED",slot:vercelCapacitySlotSchema.parse({...binding,format:"vercel-capacity-v1",
    slot:free,generation,state:"HELD",changedAtMs:atMs})};
}
/** cleanupProofHash MUST come from a verified exact association/cleanup proof;
 * a well-formed hash is not sufficient authority. Financial settlement remains separate. */
export function planVercelCapacityRelease(raw:unknown,rawBinding:VercelCapacityBinding,generation:number,
  cleanupProofHash:string,atMs:number):{replay:boolean;slot:VercelCapacitySlot} {
  const slot=vercelCapacitySlotSchema.parse(raw),binding=vercelCapacityBindingSchema.parse(rawBinding);
  hash.parse(cleanupProofHash);instant.parse(atMs);
  if(!same(slot,binding)||slot.generation!==generation||atMs<slot.changedAtMs)throw Error("FOREIGN_VERCEL_CAPACITY_RELEASE");
  if(slot.state==="FREE"){
    if(slot.cleanupProofHash!==cleanupProofHash)throw Error("CONFLICTING_VERCEL_CLEANUP_PROOF");
    return {replay:true,slot};
  }
  return {replay:false,slot:vercelCapacitySlotSchema.parse({...slot,state:"FREE",cleanupProofHash,changedAtMs:atMs})};
}
