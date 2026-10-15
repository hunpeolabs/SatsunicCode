import { describe,it,expect } from "vitest";
import { consumeVercelStart,finishVercelStart,vercelStartSchema } from "../../functions/src/execution/vercel-start";
const nonce="00000000-0000-4000-8000-000000000001",other="00000000-0000-4000-8000-000000000002",h="a".repeat(64);
const initial=()=>({format:"vercel-start-fence-v1",provider:"vercel-sandbox",ownerUid:"inert",requestId:nonce,
  attemptId:other,dispatchId:h,providerScopeHash:h,receiptHash:h,imageDigest:h,sessionId:"session_inert",
  sandboxName:"dsa-inert",sourceHash:h,suiteDigest:h,runtimeProfileHash:h,commandBodyHash:h,
  state:"PREPARED",revision:0,preparedAtMs:1000,changedAtMs:1000,expiresAtMs:15000});
describe("private Vercel START transitions; no provider or dispatch authority",()=>{
  it("consumes once and ACK binds command ID; duplicate cannot mint start",()=>{
    const consumed=consumeVercelStart(initial(),nonce,1001);
    expect(()=>consumeVercelStart(consumed,other,1002)).toThrow("ALREADY_CONSUMED");
    const done=finishVercelStart(consumed,nonce,{acknowledged:true,commandId:"cmd_inert"},1002);
    expect(done).toMatchObject({state:"ACKNOWLEDGED",revision:2,commandId:"cmd_inert"});
    expect(()=>finishVercelStart(done,nonce,{acknowledged:true,commandId:"cmd_other"},1003)).toThrow();
  });
  it("lost ACK remainsUNKNOWN, including after expiry; never becomes freshPREPARED",()=>{
    const consumed=consumeVercelStart(initial(),nonce,1001);
    const lost=finishVercelStart(consumed,nonce,{acknowledged:false},16000);
    expect(lost.state).toBe("UNKNOWN");
    expect(()=>consumeVercelStart(lost,other,16001)).toThrow();
    expect(()=>finishVercelStart(lost,nonce,{acknowledged:true,commandId:"cmd_inert"},16001)).toThrow();
  });
  it("foreign nonce, missing command, reversed clock and expiredACK failclosed",()=>{
    const consumed=consumeVercelStart(initial(),nonce,1001);
    expect(()=>finishVercelStart(consumed,other,{acknowledged:true,commandId:"cmd_inert"},1002)).toThrow();
    expect(()=>finishVercelStart(consumed,nonce,{acknowledged:true},1002)).toThrow();
    expect(()=>finishVercelStart(consumed,nonce,{acknowledged:false},1000)).toThrow();
    expect(()=>finishVercelStart(consumed,nonce,{acknowledged:true,commandId:"cmd_inert"},15000)).toThrow();
    expect(()=>consumeVercelStart(initial(),nonce,15000)).toThrow();
  });
  it("rejects extra authority, malformed resource/image identity and impossiblephase",()=>{
    for(const value of [{...initial(),provider:"other"},{...initial(),imageDigest:"mutablelatest"},
      {...initial(),permit:true},{...initial(),commandId:"prestarted"},{...initial(),expiresAtMs:20000}])
      expect(vercelStartSchema.safeParse(value).success).toBe(false);
  });
});
