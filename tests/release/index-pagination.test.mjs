import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {GoogleAuth} from 'google-auth-library';
import {deployIndexes,verifyIndexes} from '../../scripts/release/provider.mjs';
const desired=(collectionGroup)=>({collectionGroup,queryScope:'COLLECTION',fields:[{fieldPath:'status',order:'ASCENDING'},{fieldPath:'createdAt',order:'DESCENDING'}]});
const observed=(index,state='READY')=>({name:`projects/satsuniccode/databases/(default)/collectionGroups/${index.collectionGroup}/indexes/fixture`,queryScope:index.queryScope,fields:[...index.fields,{fieldPath:'__name__',order:'DESCENDING'}],state});
async function fixture(t,indexes){const root=await mkdtemp(path.join(os.tmpdir(),'index-contract-'));await writeFile(path.join(root,'firestore.indexes.json'),JSON.stringify({indexes,fieldOverrides:[]}));t.after(()=>rm(root,{recursive:true}));t.mock.method(GoogleAuth.prototype,'getAccessToken',async()=> 'LOCAL_SYNTHETIC_TEST_TOKEN');return root;}
function response(value,status=200){return new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});}
test('Both deploy and verification omit unsupported pageSize and retain returned token traversal',async(t)=>{
 const indexes=[desired('first'),desired('second')],root=await fixture(t,indexes),calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{const u=new URL(url);assert.equal(options.method,'GET');assert.equal(u.searchParams.has('pageSize'),false);calls.push(u);return u.searchParams.has('pageToken')?(assert.equal(u.searchParams.get('pageToken'),'second+page/token'),response({indexes:[observed(indexes[1])]})):response({indexes:[observed(indexes[0])],nextPageToken:'second+page/token'});});
 const result=await deployIndexes(root);assert.deepEqual(result,{indexes:2,fieldOverrides:0,deletedIndexes:0});assert.equal(calls.length,4);assert.deepEqual(calls.map(x=>x.searchParams.has('pageToken')),[false,true,false,true]);
});
test('Missing declared index still creates exactly once and requires READY readback',async(t)=>{
 const index=desired('new'),root=await fixture(t,[index]);let reads=0;const writes=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{const u=new URL(url);assert.equal(u.searchParams.has('pageSize'),false);if(options.method==='GET')return response({indexes:++reads===1?[]:[observed(index)]});assert.equal(options.method,'POST');writes.push(JSON.parse(options.body));return response({done:true});});
 await deployIndexes(root);assert.deepEqual(writes,[{queryScope:index.queryScope,fields:index.fields}]);assert.equal(reads,2);
});
test('Index list provider rejection remains fail closed before any create',async(t)=>{
 const root=await fixture(t,[desired('denied')]);const calls=[];t.mock.method(globalThis,'fetch',async(url,options)=>{calls.push(options.method);return response({},400);});
 await assert.rejects(deployIndexes(root),{message:'PROVIDER_HTTP_400'});await assert.rejects(verifyIndexes(root),{message:'PROVIDER_HTTP_400'});assert.deepEqual(calls,['GET','GET']);
});
test('Index existence without READY does not pass verification',async(t)=>{
 const index=desired('not-ready'),root=await fixture(t,[index]);let reads=0;t.mock.method(globalThis,'setTimeout',(callback)=>{queueMicrotask(callback);return 0;});t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(options.method,'GET');reads++;return response({indexes:[observed(index,'CREATING')]});});
 await assert.rejects(verifyIndexes(root),{message:'PROVIDER_READINESS_TIMEOUT'});assert.equal(reads,120);
});
