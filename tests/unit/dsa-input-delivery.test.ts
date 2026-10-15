import { describe, it, expect } from 'vitest';
import { consumeInputDelivery, finishInputDelivery, inputDeliverySchema } from '../../functions/src/execution/input-delivery';
const id='00000000-0000-4000-8000-000000000001', other='00000000-0000-4000-8000-000000000002';
const hash='a'.repeat(64);
const prepared=()=>({format:'feedcode-input-delivery-v1',ownerUid:'owned',requestId:id,attemptId:id,dispatchId:hash,
  providerId:'sb-owned123456',imageId:'im-owned',policyHash:hash,sourceHash:hash,suiteDigest:hash,inputDigest:hash,
  receiptDigest:hash,state:'PREPARED',revision:0,preparedAtMs:1000,expiresAtMs:16000,changedAtMs:1000});
describe('one-use input delivery transitions',()=>{
  it('consumes before I/O and cannot consume twice',()=>{
    const consumed=consumeInputDelivery(prepared(),id,1001);
    expect(consumed.state).toBe('CONSUMED');
    expect(()=>consumeInputDelivery(consumed,other,1002)).toThrow('ALREADY_CONSUMED');
  });
  it.each([999,16000,16001,NaN])('rejects expired/reversed/invalid clock %s',now=>{
    expect(()=>consumeInputDelivery(prepared(),id,now)).toThrow();
  });
  it.each([true,false])('records acknowledgement=%s without restoring permission',ack=>{
    const record=finishInputDelivery(consumeInputDelivery(prepared(),id,1001),id,ack,1002);
    expect(record.state).toBe(ack?'ACKNOWLEDGED':'UNKNOWN');
    expect(()=>consumeInputDelivery(record,other,1003)).toThrow();
    expect(finishInputDelivery(record,id,ack,1003)).toEqual(record);
    expect(()=>finishInputDelivery(record,id,!ack,1003)).toThrow('FINAL');
  });
  it('rejects foreign acknowledgement and clock reversal',()=>{
    const record=consumeInputDelivery(prepared(),id,1002);
    expect(()=>finishInputDelivery(record,other,true,1003)).toThrow('OWNER_MISMATCH');
    expect(()=>finishInputDelivery(record,id,true,1001)).toThrow('OWNER_MISMATCH');
  });
  it('rejects forged revisions, missing consumption identity and extended readiness',()=>{
    for(const patch of [{revision:1},{state:'UNKNOWN',revision:2},{expiresAtMs:16001},{changedAtMs:1001}])
      expect(()=>inputDeliverySchema.parse({...prepared(),...patch})).toThrow();
  });
});
