import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createArguments,parseFileTar,parseOptions,executeOwnedCase,diagnosticCategory} from '../../scripts/feedcode-local-oci-qualification.mjs';
const image='sha256:'+'a'.repeat(64),id='b'.repeat(64),volume='c'.repeat(64);
function tar(name,body,overrides={}){
 const b=Buffer.from(body),out=Buffer.alloc(512+Math.ceil(b.length/512)*512+1024),h=out.subarray(0,512);
 h.write(name);const oct=(n,start,length)=>h.write(n.toString(8).padStart(length-1,'0')+'\0',start,length);
 oct(overrides.mode??0o600,100,8);oct(overrides.uid??0,108,8);oct(0,116,8);oct(b.length,124,12);h[156]=overrides.type??48;
 h.fill(32,148,156);oct(h.reduce((a,v)=>a+v,0),148,8);b.copy(out,512);return out;
}
const response=(code=0,stdout='',stderr='')=>({code,stdout:Buffer.from(stdout),stderr:Buffer.from(stderr)});
test('diagnostic category excludes non-ASCII, mixed text and oversized payloads',()=>{
 assert.equal(diagnosticCategory(Buffer.from('SUPERVISION_FAILED\n')),'SUPERVISION_FAILED');
 assert.equal(diagnosticCategory(Buffer.alloc(0)),'EMPTY');
 for(const bytes of [Buffer.from([193,194,195]),Buffer.from('A'.repeat(83)),Buffer.from('error: private data'),Buffer.from('A\nB')])assert.equal(diagnosticCategory(bytes),'REDACTED');
});
function fake({badCleanup=false,unsafeImage=false,extraMount=false,badPids=false,lowercaseMissing=false}={}){
 let name,removed=false;const calls=[];
 const run=async args=>{calls.push(args);
  if(args[0]==='create'){name=args[args.indexOf('--name')+1];return response(0,id);}
  if(args[0]==='inspect'){
   if(removed)return response(1,'[]',badCleanup?'daemon unavailable':lowercaseMissing?`error: no such object: ${id}`:`Error: No such object: ${id}`);
   return response(0,JSON.stringify([{Id:id,Image:image,Config:{User:'ubuntu',Labels:{'feedcode.local-qualification':name}},
    HostConfig:{NetworkMode:unsafeImage?'bridge':'none',Privileged:false,ReadonlyRootfs:true,Memory:4294967296,MemorySwap:4294967296,NanoCpus:2000000000,
     PidsLimit:badPids?0:256,ShmSize:134217728,Tmpfs:{'/work':'rw,nosuid,nodev,size=256m,mode=0755','/tmp':'rw,nosuid,nodev,size=256m,mode=1777'}},
    Mounts:[{Destination:'/run/feedcode',Type:'volume',Name:volume},...(extraMount?[{Destination:'/secret',Type:'bind'}]:[])],State:{Running:false,OOMKilled:false,ExitCode:0}}]));
  }
  if(args[0]==='start')return response(0,'owned result');
  if(args[0]==='cp')return args[1].endsWith('/result')?response(0,tar('result','owned result')):response(1,'',`Error response from daemon: Could not find the file /run/feedcode/failure in container ${id}`);
  if(args[0]==='rm'){removed=true;return response(0,id);}
  if(args[0]==='volume')return response(1,'[]',`Error response from daemon: get ${volume}: no such volume`);
  throw Error('UNEXPECTED_FAKE_COMMAND');
 };return {run,calls};
}
test('safe default and exact options deny injection and unchecked allocations',()=>{
 assert.equal(parseOptions([]).execute,false);
 for(const args of [['--unknown'],['--count','-1'],['--count','20893'],['--execute-isolated'],['--count','1','--count','2']])assert.throws(()=>parseOptions(args));
 assert.throws(()=>createArguments('name; rm',image,false));assert.throws(()=>createArguments('feedcode-oci-'+'d'.repeat(32),'latest',false));
 const a=createArguments('feedcode-oci-'+'d'.repeat(32),image,false);assert(a.includes('--read-only'));assert(a.includes('none'));assert(a.includes('4g'));
 assert(!a.some(x=>x.includes('type=bind')||x.includes('privileged')||x.includes('docker.sock')));
});
test('protected archives require a single regular root-only bounded file',()=>{
 assert.equal(parseFileTar(tar('result','owned'),'result',90276).toString(),'owned');
 for(const opts of [{uid:65534},{mode:0o644},{type:50}])assert.throws(()=>parseFileTar(tar('result','owned',opts),'result',90276));
 assert.throws(()=>parseFileTar(tar('../result','owned'),'result',90276));
 assert.throws(()=>parseFileTar(tar('result','long'),'result',2));
 const extra=tar('result','owned');extra[extra.length-1]=1;assert.throws(()=>parseFileTar(extra,'result',90276));
});
test('real path contract plus disposal is necessary before returning results',async()=>{
 const f=fake(),events=[];const r=await executeOwnedCase({image,native:false,raw:'owned',onEvent:async e=>events.push(e.phase)},f.run);
 assert.equal(r.cleaned,true);assert.equal(r.output.toString(),'owned result');assert.equal(r.failure,undefined);
 assert.deepEqual(events,['CREATE_INTENT','CREATED','CONTRACT_VERIFIED','EXITED','CLEANED']);assert.equal(f.calls.filter(a=>a[0]==='create').length,1);
});
test('observed lowercase Docker missing-object response confirms exact cleanup',async()=>{
 const f=fake({lowercaseMissing:true});assert.equal((await executeOwnedCase({image,native:false,raw:'owned'},f.run)).cleaned,true);
});
test('cleanup failures and unsafe container contract cannot pass',async()=>{
 for(const options of [{badCleanup:true},{unsafeImage:true},{extraMount:true},{badPids:true}]){const f=fake(options);await assert.rejects(executeOwnedCase({image,native:false,raw:'owned'},f.run));assert(f.calls.some(a=>a[0]==='rm'));}
});
test('failed durable intent prevents container creation',async()=>{
 const f=fake();await assert.rejects(executeOwnedCase({image,native:false,raw:'owned',onEvent:async()=>{throw Error('disk full');}},f.run));assert(!f.calls.some(a=>a[0]==='create'));
});
