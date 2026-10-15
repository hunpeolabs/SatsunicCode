import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const require=createRequire(import.meta.url);
const a=require('../../scripts/release/firebase-build-identity.cjs');
const valid={allowed:['iam.serviceAccounts.actAs'],missing:[],passed:true};
test('Checks exactly declared runtime runner and builder with live permission port',async()=>{
 const calls=[];await a.checkDedicatedServiceAccountIam('satsuniccode',async(...args)=>{calls.push(args);return valid;},{});
 assert.deepEqual(calls.map(x=>x[2]),['release-runtime','release-runner-runtime','release-builder'].map(x=>`projects/satsuniccode/serviceAccounts/${x}@satsuniccode.iam.gserviceaccount.com`));
 for(const x of calls){assert.equal(x[0],'https://iam.googleapis.com');assert.equal(x[1],'v1');assert.deepEqual(x[3],['iam.serviceAccounts.actAs']);assert.equal(x[4],'satsuniccode');}
});
test('Wrong project or informational bypass denied before network',async()=>{
 let calls=0;const port=async()=>{calls++;return valid;};
 await assert.rejects(a.checkDedicatedServiceAccountIam('other',port,{}),{message:'UNTRUSTED_IAM_PROJECT'});
 await assert.rejects(a.checkDedicatedServiceAccountIam('satsuniccode',port,{FIREBASE_SKIP_INFORMATIONAL_IAM:'true'}),{message:'IAM_CHECK_BYPASS_FORBIDDEN'});assert.equal(calls,0);
});
test('Every identity denial malformed result and request failure stop with no retry or raw error',async()=>{
 for(let deny=0;deny<3;deny++){
 let calls=0;await assert.rejects(a.checkDedicatedServiceAccountIam('satsuniccode',async()=>++calls===deny+1?{...valid,passed:false}:valid,{}),{message:'DEDICATED_SERVICE_ACCOUNT_ACTAS_REQUIRED'});assert.equal(calls,deny+1);
 }
 for(const result of [null,{}, {passed:true}, {...valid,allowed:[]},{...valid,missing:['iam.serviceAccounts.actAs']},{...valid,allowed:['extra','iam.serviceAccounts.actAs']}])await assert.rejects(a.checkDedicatedServiceAccountIam('satsuniccode',async()=>result,{}),{message:'DEDICATED_SERVICE_ACCOUNT_ACTAS_REQUIRED'});
 let calls=0;await assert.rejects(a.checkDedicatedServiceAccountIam('satsuniccode',async()=>{calls++;throw new Error('SECRET');},{}),{message:'DEDICATED_SERVICE_ACCOUNT_IAM_CHECK_FAILED'});assert.equal(calls,1);
});
test('Real pinned preload replaces only legacy precheck and preserves other checks',()=>{
 const script=`const c=require('firebase-tools/lib/deploy/functions/checkIam.js');const iam=require('firebase-tools/lib/gcp/iam.js');const calls=[];iam.testResourceIamPermissions=async(...args)=>{calls.push(args[2]);return {allowed:['iam.serviceAccounts.actAs'],missing:[],passed:true};};c.checkServiceAccountIam('satsuniccode').then(()=>console.log(JSON.stringify({calls,http:typeof c.checkHttpIam,services:typeof c.ensureServiceAgentRoles})));`;
 const value=JSON.parse(execFileSync(process.execPath,['--require',path.resolve('scripts/release/firebase-build-identity.cjs'),'-e',script],{encoding:'utf8',timeout:10000,env:{...process.env,FIREBASE_SKIP_INFORMATIONAL_IAM:''}}));assert.equal(value.calls.length,3);assert.ok(value.calls.every(x=>!x.includes('appspot')&&!x.includes('compute')));assert.equal(value.http,'function');assert.equal(value.services,'function');a.validateIamUpstream();
});
