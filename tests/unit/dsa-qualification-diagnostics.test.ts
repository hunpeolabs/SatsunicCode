import {describe,it,expect} from 'vitest';
import {qualificationFailureDiagnostic as inspect} from '../../functions/src/execution/vercel-qualification-diagnostics';
describe('sanitized qualification failure diagnostics',()=>{
 it('retains only fixed HTTP status and recognized code',()=>{expect(inspect({response:new Response('{}',{status:403}),message:'secret',json:{error:{code:'forbidden',message:'secret'}}})).toMatchObject({category:'HTTP_ERROR',httpStatus:403,providerCode:'forbidden'});});
 it('distinguishes SDK schema failures on a successful HTTP response',()=>{expect(inspect({response:new Response('{}'),message:'Response JSON is not valid: private-body'})).toMatchObject({category:'SDK_RESPONSE_SCHEMA_INVALID',httpStatus:200});});
 it('redacts arbitrary provider code and all raw data',()=>{const secret='owned-secret-token';const value=inspect({response:new Response('{}',{status:500}),message:secret,text:secret,json:{error:{code:secret,message:secret}}});expect(JSON.stringify(value)).not.toContain(secret);expect(value.providerCode).toBe('UNRECOGNIZED_REDACTED');});
 it('recognizes exact transport boundary errors only',()=>{expect(inspect(Error('VERCEL_REQUEST_REPLAY'))).toEqual({category:'TRANSPORT_BOUNDARY',boundaryCode:'VERCEL_REQUEST_REPLAY'});expect(inspect(Error('VERCEL_REQUEST_REPLAY secret'))).toEqual({category:'IO_UNCLASSIFIED'});});
 it.each([null,undefined,{},'secret',Object.defineProperty({},'response',{get(){throw Error('secret');}})])('handles unknown errors without copying them',value=>{expect(inspect(value)).toEqual({category:'IO_UNCLASSIFIED'});});
});

import {loadPinnedVercelSdk} from '../../functions/src/execution/vercel-sdk';
const sdkDirectory=process.env.DSA_VERCEL_SDK_CANDIDATE;
describe.runIf(Boolean(sdkDirectory))('diagnostics against actual pinned SDK errors with synthetic HTTP',()=>{
 it.each([403,200])('classifies SDK response status %s without retaining raw body',async(status)=>{
  const sdk=await loadPinnedVercelSdk(sdkDirectory);let caught:unknown;
  try{await sdk.get({teamId:'team_owned',projectId:'prj_owned',token:'owned-opaque',name:'dsa-owned',resume:false,
   fetch:async()=>new Response(JSON.stringify({error:{code:'forbidden',message:'private-owned-value'}}),{status,headers:{'content-type':'application/json'}})});}catch(error){caught=error;}
  expect(caught).toBeDefined();const result=inspect(caught);expect(result.httpStatus).toBe(status);
  expect(result.category).toBe(status===200?'SDK_RESPONSE_SCHEMA_INVALID':'HTTP_ERROR');expect(result.providerCode).toBe('forbidden');
  expect(JSON.stringify(result)).not.toContain('private-owned-value');
 });
});

describe('bounded untrusted cause hints; never confirmed cause or fix authority',()=>{
 const http=(code:unknown,message:unknown)=>inspect({response:new Response('{}',{status:400}),json:{error:{code,message}}});
 it.each([
  ['opaque','exec: "sudo": executable file not found in $PATH','MISSING_SUDO_EXECUTABLE'],
  ['opaque','spawn /usr/bin/sudo ENOENT','MISSING_SUDO_EXECUTABLE'],
  ['opaque','unable to find user ubuntu: no matching entries in passwd file','MISSING_SERVICE_USER'],
  ['opaque','exec: "/usr/local/bin/python3.13": no such file or directory','MISSING_COMMAND_EXECUTABLE'],
  ['opaque','chdir /opt/satscode: no such file or directory','INVALID_WORKING_DIRECTORY'],
  ['opaque','request validation failed','REQUEST_VALIDATION'],
  ['opaque','sudo was requested','UNCLASSIFIED'],
  ['opaque','sudo: /opt/missing: command not found','UNCLASSIFIED'],
  ['opaque','unknown error','UNCLASSIFIED'],
  ['opaque','exec: "sudo": executable file not found; unknown user ubuntu','AMBIGUOUS'],
 ])('classifies only static bounded pattern %s / %s', (code,message,causeHint)=>{
  const result=http(code,message);expect(result.causeHint).toBe(causeHint);
  expect(result.hintAuthority).toBe('UNTRUSTED_PROVIDER_TEXT_PATTERN_NOT_CONFIRMED_CAUSE');
  expect(JSON.stringify(result)).not.toContain(message);expect(Object.isFrozen(result)).toBe(true);
 });
 it('hashes only bounded eligible code with fixed namespace, never message',async()=>{
  const {createHash}=await import('node:crypto'),result=http('owned_code','private-owned-value');
  expect(result.providerCodeHash).toBe(createHash('sha256').update('feedcode-provider-error-code-v1\nowned_code').digest('hex'));
  expect(result.causeHint).toBe('UNCLASSIFIED');expect(JSON.stringify(result)).not.toContain('owned_code');
  expect(JSON.stringify(result)).not.toContain('private-owned-value');
 });
 it.each(['a'.repeat(65),'eyJ.a.signature','https://example.com','a@b.com','MixedToken123','код','with space','unknown1',''])('does not hash ineligible code %s',code=>{
  const result=http(code,'private-owned-value');expect(result.providerCodeHash).toBeUndefined();expect(result.causeHint).toBeUndefined();
  if(code)expect(JSON.stringify(result)).not.toContain(code);
 });
 it('does not inspect oversized message or copy secret-bearing text',()=>{
  const result=http('opaque','x'.repeat(4097)+' exec: "sudo": executable file not found');expect(result.causeHint).toBe('UNCLASSIFIED');
  const secret='private-owned-secret';const hint=http('opaque','exec: "sudo": executable file not found '+secret);
  expect(hint.causeHint).toBe('MISSING_SUDO_EXECUTABLE');expect(JSON.stringify(hint)).not.toContain(secret);
 });
 it('never invokes accessors at error/json/error/code/message levels',()=>{
  let accessed=0;const getter={get(){accessed++;throw Error('private-owned-secret');}},outer=Object.defineProperty({},'response',getter);
  expect(inspect(outer)).toEqual({category:'IO_UNCLASSIFIED'});
  for(const key of ['code','message']){const body=Object.defineProperty({},key,getter);inspect({response:new Response('{}',{status:400}),json:{error:body}});}
  inspect({response:new Response('{}',{status:400}),json:Object.defineProperty({},'error',getter)});
  inspect(Object.defineProperty({response:new Response('{}',{status:400})},'json',getter));
  expect(accessed).toBe(0);
 });
 it('rejects proxies before descriptor/prototype/property traps',()=>{
  let traps=0;const value=new Proxy({}, {get(){traps++;throw Error('private');},getOwnPropertyDescriptor(){traps++;throw Error('private');},getPrototypeOf(){traps++;throw Error('private');}});
  expect(inspect(value)).toEqual({category:'IO_UNCLASSIFIED'});
  inspect({response:new Response('{}',{status:400}),json:value});
  inspect({response:new Response('{}',{status:400}),json:{error:value}});expect(traps).toBe(0);
 });
 it('ignores inherited fields, arrays and coercion hooks',()=>{
  let invoked=0;const inherited=Object.create({code:'sudo_not_found',message:'unknown user ubuntu'});
  const result=inspect({response:new Response('{}',{status:400}),json:{error:inherited}});expect(result.causeHint).toBeUndefined();
  expect(inspect(Object.create({response:new Response('{}',{status:400})}))).toEqual({category:'IO_UNCLASSIFIED'});
  for(const value of [[],null,{toString(){invoked++;return 'sudo_not_found';}}])expect(http(value,value).causeHint).toBeUndefined();
  expect(invoked).toBe(0);
 });
 it('does not invoke shadowed response status getters and rejects fake responses',()=>{
  let invoked=0;const response=new Response('{}',{status:400});Object.defineProperty(response,'status',{get(){invoked++;throw Error('private');}});
  expect(inspect({response}).httpStatus).toBe(400);expect(invoked).toBe(0);
  expect(inspect({response:Object.create(Response.prototype)})).toEqual({category:'IO_UNCLASSIFIED'});
 });
 it('deduplicates matching hints and marks conflicting exact code/message as ambiguous',()=>{
  expect(http('sudo_not_found','exec: "sudo": executable file not found').causeHint).toBe('MISSING_SUDO_EXECUTABLE');
  expect(http('user_not_found','exec: "sudo": executable file not found').causeHint).toBe('AMBIGUOUS');
 });
});
