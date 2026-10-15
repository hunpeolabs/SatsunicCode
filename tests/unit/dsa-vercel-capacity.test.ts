import {describe,it,expect} from "vitest";
import {planVercelCapacityAcquire as take,planVercelCapacityRelease as release,type VercelCapacityBinding} from "../../functions/src/execution/vercel-capacity";
const h="a".repeat(64),proof="f".repeat(64);
const binding=(i:number):VercelCapacityBinding=>({providerScopeHash:h,dispatchId:String(i).repeat(64),policyHash:h,
  attemptId:`00000000-0000-4000-8000-00000000000${i}`,requestId:`00000000-0000-4000-8000-00000000001${i}`,ownerUid:`owner${i}`});
describe("provider global two-slot planning; not transactional or provider proof",()=>{
  it("two distinct actors occupy2slots; third remainsFULL even nextday",()=>{
    const a=take([undefined,undefined],binding(1),1000);if(a.kind!=="ACQUIRED")throw Error("fixture");
    const b=take([a.slot,undefined],binding(2),1001);if(b.kind!=="ACQUIRED")throw Error("fixture");
    expect(take([a.slot,b.slot],binding(3),1002)).toEqual({kind:"FULL"});
    expect(take([a.slot,b.slot],binding(3),100000000)).toEqual({kind:"FULL"});
    expect(take([a.slot,b.slot],binding(1),1002)).toMatchObject({kind:"REPLAY",slot:a.slot});
  });
  it("verified-cleanup release replays once and recycled generation fences oldrelease",()=>{
    const a=take([undefined,undefined],binding(1),1000);if(a.kind!=="ACQUIRED")throw Error("fixture");
    const freed=release(a.slot,binding(1),1,proof,1001);expect(freed.replay).toBe(false);
    expect(release(freed.slot,binding(1),1,proof,1002).replay).toBe(true);
    expect(()=>take([freed.slot,undefined],binding(1),1002)).toThrow("RELEASED_FINAL");
    const next=take([freed.slot,undefined],binding(2),1003);if(next.kind!=="ACQUIRED")throw Error("fixture");
    expect(next.slot.generation).toBe(2);
    expect(()=>release(next.slot,binding(1),1,proof,1004)).toThrow();
    expect(()=>release(next.slot,binding(2),1,proof,1004)).toThrow();
  });
  it("scope,actor,policy,proof and clock mismatches failclosed",()=>{
    const a=take([undefined,undefined],binding(1),1000);if(a.kind!=="ACQUIRED")throw Error("fixture");
    for(const b of [{...binding(1),ownerUid:"other"},{...binding(1),policyHash:"b".repeat(64)},
      {...binding(1),providerScopeHash:"b".repeat(64)}])expect(()=>take([a.slot,undefined],b,1001)).toThrow();
    expect(()=>take([a.slot],binding(2),1001)).toThrow();
    expect(()=>take([a.slot,undefined],binding(2),999)).toThrow();
    const freed=release(a.slot,binding(1),1,proof,1001);
    expect(()=>release(freed.slot,binding(1),1,"b".repeat(64),1002)).toThrow();
  });
});
