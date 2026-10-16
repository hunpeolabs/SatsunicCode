import {describe,it,expect} from "vitest";
import type {Firestore} from "firebase-admin/firestore";
import {initialRuntimeRecoveryEnvelope,reserveRuntimeRecovery} from "../../functions/src/execution/runtime-recovery-envelope";
import {budgetDispatchId} from "../../functions/src/execution/budget";
const h="a".repeat(64),now=1792110000000;
function setup(){
 const ownerUid="synthetic-owner",requestId="10000000-0000-4000-8000-000000000001",dispatchId=budgetDispatchId({ownerUid,requestId}),
  binding={dispatchId,ownerUid,requestId,runtimeRevision:h,profileHash:h,registrationDigest:h,fixedPolicyHash:h},
  rows=new Map<string,unknown>(),path=`executionRuntimeRecoveryEnvelopes/${dispatchId}`;
 let chain=Promise.resolve(),writesCount=0;
 const db={doc:(path:string)=>({path}),runTransaction:<T>(fn:(tx:{get:(r:{path:string})=>Promise<{exists:boolean;data:()=>unknown}>;set:(r:{path:string},v:unknown)=>void})=>Promise<T>)=>{
  const run=chain.then(async()=>{const writes=new Map<string,unknown>();const result=await fn({get:async r=>({exists:rows.has(r.path),data:()=>rows.get(r.path)}),set:(r,v)=>writes.set(r.path,structuredClone(v))});for(const [p,v]of writes){rows.set(p,v);writesCount++;}return result});chain=run.then(()=>undefined,()=>undefined);return run;
 }} as unknown as Firestore;
 return {binding,rows,path,db,writes:()=>writesCount};
}
describe("durable runtime observation allowance; synthetic store only",()=>{
 it("grants only one concurrent primary and burns it across a simulated crash",async()=>{
  const s=setup();s.rows.set(s.path,initialRuntimeRecoveryEnvelope(s.binding,now));
  const first=await Promise.all(Array.from({length:12},()=>reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:true,nowMs:now})));
  expect(first.filter(r=>r.kind==="PRIMARY")).toHaveLength(1);expect(first.filter(r=>r.kind==="WAIT")).toHaveLength(11);
  expect((await reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:true,nowMs:now+120001})).kind).toBe("ATTENTION");
  const writes=s.writes();expect((await reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:true,nowMs:now+120002})).notify).toBe(false);expect(s.writes()).toBe(writes);
 });
 it("a scheduler before primary does not consume the initial grant",async()=>{
  const s=setup();s.rows.set(s.path,initialRuntimeRecoveryEnvelope(s.binding,now));
  expect((await reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:false,nowMs:now})).kind).toBe("WAIT");
  expect((await reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:true,nowMs:now})).kind).toBe("PRIMARY");
 });
 it("legacy missing envelope never mints primary authority",async()=>{
  const s=setup();expect((await reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:true,nowMs:now})).kind).toBe("ATTENTION");
  expect(s.rows.get(s.path)).toMatchObject({primary:"LEGACY_BLOCKED",recoveryCount:3});
 });
 it("rejects another runtime or a clock rollback before changing the reservation",async()=>{
  const s=setup();s.rows.set(s.path,initialRuntimeRecoveryEnvelope(s.binding,now));const before=structuredClone(s.rows.get(s.path));
  await expect(reserveRuntimeRecovery(s.db,{...s.binding,runtimeRevision:"b".repeat(64)},{primaryEligible:true,nowMs:now})).rejects.toThrow("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
  await expect(reserveRuntimeRecovery(s.db,s.binding,{primaryEligible:true,nowMs:now-1})).rejects.toThrow("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
  expect(s.rows.get(s.path)).toEqual(before);
 });
 it("refuses invalid dispatch identity before any transaction",async()=>{
  const s=setup();await expect(reserveRuntimeRecovery(s.db,{...s.binding,dispatchId:h},{primaryEligible:true,nowMs:now})).rejects.toThrow("RUNTIME_RECOVERY_IDENTITY_MISMATCH");
  expect(s.rows.size).toBe(0);
 });
});
