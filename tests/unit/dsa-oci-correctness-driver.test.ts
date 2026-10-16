import {describe,it,expect} from 'vitest';
import {compareCase,sha,type Tuple} from '../qualification/oci-correctness-driver';
import {runnerInputProjection,fixtureBankDigest} from '../../functions/src/execution/json-grader';
import {JSON_COMPARISON_REVISION} from '../../packages/domain/src/execution-comparison';

type Prepared=Parameters<typeof compareCase>[0];
function prepared(variant:Prepared['variant']='wrong'):Prepared {
 const bank={format:'dsa-json-bank-v1',problemRevision:'dsa-001-v1',comparison:'exact-json-v1',
  comparisonRevision:JSON_COMPARISON_REVISION,cases:[{caseId:'case-0000',input:null,expected:true},{caseId:'case-0001',input:null,expected:false}]};
 const projection=runnerInputProjection(bank);
 return {variant,bank,tuple:{interface:'json-solve-v1'} as Tuple,mode:'submit',ordinal:undefined,
  raw:'owned input',schedule:projection.schedule,suiteDigest:fixtureBankDigest(bank),inputDigest:sha('owned input'),sourceHash:sha('owned source'),artifact:undefined} as Prepared;
}
function envelope(p:Prepared,values:string[],codes=[0,0]){
 const records=values.map((value,i)=>{const bytes=Buffer.from(value),r=Buffer.alloc(8+bytes.length);r.writeUInt16BE(i,0);r.writeUInt16BE(codes[i]??0,2);r.writeUInt32BE(bytes.length,4);bytes.copy(r,8);return r;});
 const header=Buffer.alloc(16);header.write('DSAJ0001');header.writeUInt16BE(records.length,8);const frame=Buffer.concat([header,...records]);
 return Buffer.from(`DSAB0001:${p.inputDigest}:${sha(frame)}:${frame.toString('base64')}\n`);
}
function failure(p:Prepared,phase='EXECUTE',category='RUNTIME_ERROR',inputDigest=p.inputDigest){
 return Buffer.from(JSON.stringify({format:'feedcode-runner-phase-failure-v1',inputDigest,phase,category}));
}
describe('local OCI correctness oracle does not mistake execution failure for semantic rejection',()=>{
 it('requires complete well-formed zero-exit semantic outcomes',()=>{
  const good=prepared('valid'),wrong=prepared('wrong');
  expect(compareCase(good,envelope(good,['true','false']),undefined)).toEqual({passed:true,observed:'ACCEPTED'});
  expect(compareCase(wrong,envelope(wrong,['false','false']),undefined)).toEqual({passed:true,observed:'WRONG_ANSWER'});
  expect(compareCase(wrong,envelope(wrong,['true','false']),undefined).passed).toBe(false);
  expect(compareCase(good,envelope(good,['false','false']),undefined).passed).toBe(false);
 });
 it.each(['RUNTIME_ERROR','TIME_LIMIT','MEMORY_LIMIT','INFRASTRUCTURE'])('does not count %s as wrong-answer proof',category=>{
  const p=prepared();expect(compareCase(p,undefined,failure(p,category==='INFRASTRUCTURE'?'SUPERVISE':'EXECUTE',category)).passed).toBe(false);
 });
 it('rejects nonzero exits even when output values would mismatch',()=>{
  const p=prepared();expect(()=>compareCase(p,envelope(p,['false','false'],[1,0]),undefined)).toThrow('INVALID_OWNED_EXECUTION_BUNDLE');
 });
 it('validates later payloads after an earlier semantic mismatch',()=>{
  const p=prepared();expect(()=>compareCase(p,envelope(p,['false','not json']),undefined)).toThrow();
 });
 it('rejects conflicting, absent, incomplete, foreign and oversized results',()=>{
  const p=prepared(),out=envelope(p,['true','false']);
  expect(()=>compareCase(p,out,failure(p))).toThrow('AMBIGUOUS_PROTECTED_OUTPUT');
  expect(()=>compareCase(p,undefined,undefined)).toThrow();
  expect(()=>compareCase(p,envelope(p,['false']),undefined)).toThrow();
  expect(()=>compareCase({...p,inputDigest:sha('foreign')},out,undefined)).toThrow();
  expect(()=>compareCase(p,Buffer.alloc(90277),undefined)).toThrow();
 });
 it('only the invalid program exact compile failure passes',()=>{
  const p=prepared('invalid');
  expect(compareCase(p,undefined,failure(p,'COMPILE','COMPILE_ERROR')).passed).toBe(true);
  expect(compareCase(p,undefined,failure(p,'EXECUTE','RUNTIME_ERROR')).passed).toBe(false);
  expect(compareCase(p,envelope(p,['false','false']),undefined).passed).toBe(false);
  expect(()=>compareCase(p,undefined,failure(p,'COMPILE','COMPILE_ERROR',sha('foreign')))).toThrow();
  expect(()=>compareCase(p,undefined,Buffer.alloc(4097))).toThrow();
  expect(()=>compareCase(p,undefined,Buffer.from([0xff]))).toThrow();
 });
});
