import {createHash,randomUUID} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import {compareNativeCases,nativeBankDigest,nativeInputProjection,prepareNativeInput,resolveNativeBank} from '../../functions/src/execution/native-grader';
import {publicInvocations} from '../../content/original/js/public-invocations';
import {decodeNativeRunnerFrame,decodeJsonRunnerFrame,decodeAsciiNativeRunnerEnvelope} from '../../functions/src/execution/runner-protocol';
import {canonicalJson} from '../../functions/src/execution/json-grader';
const bytes=(value:unknown)=>new TextEncoder().encode(canonicalJson(value));
const sha=(value:string|Uint8Array)=>createHash('sha256').update(value).digest('hex');
function select(p:typeof publicInvocations[number],mode:'run'|'submit'){
  return {problemRevision:p.binding.revision,publicArtifactHash:p.binding.publicArtifactHash,hashFormat:p.binding.hashFormat,interface:p.binding.interface,
    language:'javascript',mode,...(mode==='run'?{publicExampleOrdinal:p.ordinal}:{})};
}
describe('native expected-bank projection and comparison; data only, never execution/proof authority',()=>{
  it('covers90public and30private native bindings without forwarding expected outcomes',()=>{
    for(const p of publicInvocations)for(const mode of (p.ordinal===0?['run','submit']:['run']) as ('run'|'submit')[]){
      const selection=select(p,mode),bank=resolveNativeBank(selection),request={schemaVersion:'dsa-execution-v1',...selection,requestId:randomUUID(),source:'OWNED INERT DATA'};
      const input=prepareNativeInput(request,bank),wire=JSON.parse(input.rawInput),projection=nativeInputProjection(bank);
      expect(input.sourceHash).toBe(sha(request.source));expect(input.inputDigest).toBe(sha(input.rawInput));
      expect(projection.bankDigest).toBe(nativeBankDigest(bank));expect(wire).not.toHaveProperty('expected');
      if(mode==='submit'){
        expect(wire.cases.every((c:Record<string,unknown>)=>Object.keys(c).sort().join(',')==='caseId,scenario')).toBe(true);
        expect(wire).not.toHaveProperty('driverFactory');
      }else expect(wire.program).not.toHaveProperty('witness');
      const outputs=bank.cases.map(c=>({caseId:c.caseId,exitCode:0,stdout:bytes(c.expected)}));
      expect(compareNativeCases(bank,outputs).verdict).toBe('ACCEPTED');
      outputs[0]!.stdout=bytes([]);expect(compareNativeCases(bank,outputs).verdict).toBe('WRONG_ANSWER');
    }
  });
  it('rejects foreign source selection, missing/duplicate/reordered output and debug text',()=>{
    const p=publicInvocations[0]!,selection=select(p,'submit'),bank=resolveNativeBank(selection);
    const input={schemaVersion:'dsa-execution-v1',...selection,requestId:randomUUID(),source:'OWNED INERT DATA'};
    expect(()=>prepareNativeInput({...input,publicArtifactHash:'f'.repeat(64)},bank)).toThrow('BINDING');
    const outputs=bank.cases.map(c=>({caseId:c.caseId,exitCode:0,stdout:bytes(c.expected)}));
    expect(()=>compareNativeCases(bank,outputs.slice(1))).toThrow('INCOMPLETE');
    expect(()=>compareNativeCases(bank,[outputs[0]!,outputs[0]!,...outputs.slice(2)])).toThrow('INVALID_NATIVE_BUNDLE');
    outputs[0]!.stdout=new TextEncoder().encode('[] debug');expect(()=>compareNativeCases(bank,outputs)).toThrow();
  });
  it('distinguishes native frame magic from JSON-solve and retains only detached untrusted trace bytes',()=>{
    const payload=bytes([]),frame=Buffer.alloc(24+payload.length);frame.write('DSAN0001');frame.writeUInt16BE(1,8);frame.writeUInt32BE(payload.length,20);frame.set(payload,24);
    const decoded=decodeNativeRunnerFrame(frame,['case-0001'],new Uint8Array());expect(decoded.observations[0]!.stdout).toEqual(payload);
    expect(()=>decodeJsonRunnerFrame(frame,['case-0001'],new Uint8Array())).toThrow('INVALID_RUNNER_FRAME');
    const digest='a'.repeat(64),wire=`DSAB0001:${digest}:${sha(frame)}:${frame.toString('base64')}\n`;
    expect(decodeAsciiNativeRunnerEnvelope(wire,digest,['case-0001'],new Uint8Array()).observations).toHaveLength(1);
    expect(()=>decodeAsciiNativeRunnerEnvelope(wire,'b'.repeat(64),['case-0001'],new Uint8Array())).toThrow();
    frame.fill(0);expect(decoded.observations[0]!.stdout).toEqual(payload);
  });
});
