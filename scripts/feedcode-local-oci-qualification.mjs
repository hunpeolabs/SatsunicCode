/** Local-only actual image execution. Never imports learner program text on host. */
import {execFile} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile,appendFile,mkdir,lstat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const HASH=/^sha256:[a-f0-9]{64}$/;
const digest=b=>createHash('sha256').update(b).digest('hex');
export function docker(args,{input,timeout=15000,maxBuffer=220000}={}){
 return new Promise((accept,reject)=>{
  const p=execFile('docker',args,{timeout,maxBuffer,encoding:'buffer',env:{PATH:process.env.PATH,HOME:process.env.HOME}},(error,stdout,stderr)=>{
   if(error?.killed||error?.code==='ERR_CHILD_PROCESS_STDIO_MAXBUFFER')return reject(Error('LOCAL_DOCKER_TIMEOUT_OR_OVERFLOW'));
   if(error&&typeof error.code!=='number')return reject(Error('LOCAL_DOCKER_UNAVAILABLE'));
   accept({code:error?.code??0,stdout,stderr});
  });p.stdin.on('error',()=>{});p.stdin.end(input);
 });
}
function ok(r){if(r.code!==0)throw Error('LOCAL_DOCKER_COMMAND_FAILED');return r.stdout;}
export function diagnosticCategory(bytes){
 if(bytes.length>82||bytes.some(byte=>byte>127))return 'REDACTED';
 const value=bytes.toString('ascii').trim();
 return /^[A-Z_]{1,80}$/.test(value)?value:value===''?'EMPTY':'REDACTED';
}
export function parseFileTar(bytes,name,limit){
 if(bytes.length>limit+10240||bytes.length<1024||bytes.length%512!==0)throw Error('LOCAL_INVALID_FILE_ARCHIVE');
 const h=bytes.subarray(0,512),cstring=b=>b.toString('utf8').split('\0')[0];
 const oct=b=>{const s=cstring(b).trim();if(!/^[0-7]+$/.test(s))throw Error('LOCAL_INVALID_TAR_NUMBER');return parseInt(s,8);};
 const size=oct(h.subarray(124,136)),uid=oct(h.subarray(108,116)),mode=oct(h.subarray(100,108));
 const checksum=oct(h.subarray(148,156));let sum=0;for(let i=0;i<512;i++)sum+=i>=148&&i<156?32:h[i];
 const end=512+Math.ceil(size/512)*512;
 if(cstring(h.subarray(0,100))!==name||cstring(h.subarray(345,500))!==''||uid!==0||(mode&0o077)!==0||
  ![0,48].includes(h[156])||cstring(h.subarray(157,257))!==''||size>limit||sum!==checksum||
  end+1024>bytes.length||bytes.subarray(end).some(b=>b!==0))throw Error('LOCAL_UNSAFE_FILE_ARCHIVE');
 return Buffer.from(bytes.subarray(512,512+size));
}
export function createArguments(name,image,native){
 if(!/^feedcode-oci-[a-f0-9]{32}$/.test(name)||!HASH.test(image)||typeof native!=='boolean')throw Error('LOCAL_INVALID_CONTAINER_SPEC');
 return ['create','--name',name,'--label',`feedcode.local-qualification=${name}`,'--platform','linux/amd64','--network','none',
  '--memory','4g','--memory-swap','4g','--cpus','2','--pids-limit','256','--read-only',
  '--mount','type=volume,destination=/run/feedcode',
  '--tmpfs','/work:rw,nosuid,nodev,size=256m,mode=0755',
  '--tmpfs','/tmp:rw,nosuid,nodev,size=256m,mode=1777','--shm-size','128m','-i',
  '--entrypoint','/usr/bin/sudo',image,'-n','/usr/local/bin/python3.13','-I',native?'/opt/satscode/native/main.py':'/opt/satscode/supervisor.py'];
}
async function inspectOwned(run,id,name){
 const rows=JSON.parse(ok(await run(['inspect',id])).toString('utf8'));const row=rows[0];
 if(rows.length!==1||row?.Id!==id||row?.Config?.Labels?.['feedcode.local-qualification']!==name)throw Error('LOCAL_OWNERSHIP_MISMATCH');
 return row;
}
async function readProtected(run,id,name,limit){
 const path=`/run/feedcode/${name}`,r=await run(['cp',`${id}:${path}`,'-'],{maxBuffer:limit+10240});
 if(r.code!==0){
  // Only an exact missing-file response means absent; all other errors fail closed.
  const expected=`Error response from daemon: Could not find the file ${path} in container ${id}`;
  if(r.code===1&&r.stdout.length===0&&r.stderr.toString('utf8').trim()===expected)return undefined;
  throw Error('LOCAL_PROTECTED_FILE_READ_FAILED');
 }
 return parseFileTar(r.stdout,name,limit);
}
export async function executeOwnedCase({image,native,raw,onEvent=async()=>{}},run=docker){
 if(Buffer.byteLength(raw)>2097152)throw Error('LOCAL_INPUT_LIMIT');
 const name='feedcode-oci-'+randomUUID().replaceAll('-','');let id,volume,output,failure,exitCode,problem,cleaned=false;
 const began=performance.now();
 try{
  await onEvent({phase:'CREATE_INTENT',name,image});
  const created=await run(createArguments(name,image,native));
  id=ok(created).toString('ascii').trim();if(!/^[a-f0-9]{64}$/.test(id))throw Error('LOCAL_UNKNOWN_CREATE');
  await onEvent({phase:'CREATED',name,id});
  const before=await inspectOwned(run,id,name),mount=before.Mounts?.find(x=>x.Destination==='/run/feedcode');
  const mounts=before.Mounts??[],tmpfs=before.HostConfig?.Tmpfs??{};
  if(before.Image!==image||before.HostConfig.NetworkMode!=='none'||before.HostConfig.Privileged||
    before.HostConfig.ReadonlyRootfs!==true||before.HostConfig.Memory!==4294967296||before.HostConfig.MemorySwap!==4294967296||
    before.HostConfig.NanoCpus!==2000000000||before.HostConfig.PidsLimit!==256||before.HostConfig.ShmSize!==134217728||
    Object.keys(tmpfs).sort().join(',')!=='/tmp,/work'||tmpfs['/work']!=='rw,nosuid,nodev,size=256m,mode=0755'||tmpfs['/tmp']!=='rw,nosuid,nodev,size=256m,mode=1777'||
    (before.HostConfig.SecurityOpt??[]).length!==0||(before.HostConfig.CapAdd??[]).length!==0||before.Config.User!=='ubuntu'||
    mounts.filter(x=>x.Type==='volume').length!==1||mounts.some(x=>!['/run/feedcode','/work','/tmp'].includes(x.Destination)||!['volume','tmpfs'].includes(x.Type))||
    mount?.Type!=='volume'||!/^\w+$/.test(mount.Name))throw Error('LOCAL_CONTAINER_CONTRACT_MISMATCH');
  volume=mount.Name;
  await onEvent({phase:'CONTRACT_VERIFIED',name,id,volume});
  const result=await run(['start','-a','-i',id],{input:Buffer.from(raw),timeout:60000,maxBuffer:200000});exitCode=result.code;
  await onEvent({phase:'EXITED',name,id,exitCode,diagnostic:diagnosticCategory(result.stderr)});
  const after=await inspectOwned(run,id,name);
  if(after.State.Running||after.State.OOMKilled||!Number.isInteger(after.State.ExitCode)||after.State.ExitCode!==exitCode)throw Error('LOCAL_EXECUTION_STATE_INVALID');
  output=await readProtected(run,id,'result',90276);failure=await readProtected(run,id,'failure',4096);
  if(output&&result.stdout.compare(output)!==0)throw Error('LOCAL_OUTPUT_CHANNEL_MISMATCH');
  if(output&&exitCode!==0||failure&&exitCode===0)throw Error('LOCAL_EXIT_CHANNEL_MISMATCH');
 }catch(error){problem=error;await onEvent({phase:'EXECUTION_FAILED',name,id,error:/^[A-Z_]+$/.test(error.message)?error.message:'LOCAL_EXECUTION_FAILED'});}
 finally{
  // Reconcile only this unique name and ownership label after an uncertain create.
  if(!id||!/^[a-f0-9]{64}$/.test(id)){
   try{const found=JSON.parse(ok(await run(['inspect',name])).toString('utf8'));
    if(found.length===1&&/^[a-f0-9]{64}$/.test(found[0].Id)&&found[0].Config?.Labels?.['feedcode.local-qualification']===name&&found[0].Image===image)id=found[0].Id;
   }catch{/* The durable intent remains unresolved; never claim successful execution. */}
  }
  if(id&&/^[a-f0-9]{64}$/.test(id)){
   try{
    await inspectOwned(run,id,name);ok(await run(['rm','-f','-v',id]));
    const gone=await run(['inspect',id]);if(gone.code!==1||gone.stdout.toString('utf8').trim()!=='[]'||![`Error: No such object: ${id}`,`error: no such object: ${id}`].includes(gone.stderr.toString('utf8').trim()))throw Error('LOCAL_CONTAINER_CLEANUP_UNCONFIRMED');
    if(volume){const v=await run(['volume','inspect',volume]);if(v.code!==1||v.stderr.toString('utf8').trim()!==`Error response from daemon: get ${volume}: no such volume`)throw Error('LOCAL_VOLUME_CLEANUP_UNCONFIRMED');}
    await onEvent({phase:'CLEANED',name,id});
    cleaned=true;
   }catch{problem=Error('LOCAL_CLEANUP_UNCONFIRMED');}
  }
 }
 if(problem)throw problem;if(!cleaned)throw Error('LOCAL_CLEANUP_UNCONFIRMED');
 return {output,failure,exitCode,cleaned,durationMs:performance.now()-began};
}
export function parseOptions(args){
 const options={execute:false,prepare:false,start:0,count:1};const seen=new Set();
 for(let i=0;i<args.length;i++){
  const key=args[i];if(seen.has(key))throw Error('LOCAL_DUPLICATE_ARGUMENT');seen.add(key);
  if(key==='--execute-isolated'){options.execute=true;continue;}
  if(key==='--prepare'){options.prepare=true;continue;}
  if(!['--json-image','--native-image','--output','--start','--count','--seal','--seal-sha256'].includes(key)||!args[i+1])throw Error('LOCAL_INVALID_ARGUMENT');
  options[key.slice(2)]=args[++i];
 }
 for(const k of ['start','count']){if(!/^\d+$/.test(String(options[k])))throw Error('LOCAL_INVALID_RANGE');options[k]=Number(options[k]);}
 if(!Number.isSafeInteger(options.start)||!Number.isSafeInteger(options.count)||options.start<0||options.count<1||options.count>20892||options.start+options.count>20892)throw Error('LOCAL_INVALID_RANGE');
 if(options.execute&&options.prepare)throw Error('LOCAL_CONFLICTING_MODE');
 if((options.execute||options.prepare)&&(!HASH.test(options['json-image'])||!HASH.test(options['native-image'])||!options.output))throw Error('LOCAL_EXECUTION_ARGUMENTS_REQUIRED');
 if(options.execute&&(!options.seal||!/^[a-f0-9]{64}$/.test(options['seal-sha256'])))throw Error('LOCAL_REVIEWED_SOURCE_SEAL_REQUIRED');
 return options;
}
async function main(){
 const o=parseOptions(process.argv.slice(2));
 if(!o.execute&&!o.prepare){console.log(JSON.stringify({status:'PREPARED_NOT_RUN',localContainers:0,providerCalls:0,scope:'LOCAL_DOCKER_ONLY',start:o.start,count:o.count}));return;}
 const destination=resolve(o.output);await mkdir(destination,{mode:0o700});
 const d=await lstat(destination);if(!d.isDirectory()||d.isSymbolicLink()||(d.mode&0o077))throw Error('LOCAL_UNSAFE_OUTPUT_DIRECTORY');
 const images={};if(o.execute)for(const k of ['json-image','native-image']){
  const image=JSON.parse(ok(await docker(['image','inspect',o[k]])).toString('utf8'))[0];
  if(image.Id!==o[k]||image.Os!=='linux'||image.Architecture!=='amd64'||image.Config.User!=='ubuntu')throw Error('LOCAL_IMAGE_MISMATCH');
  images[k]={localImageId:image.Id,rootfs:image.RootFS,repoDigests:image.RepoDigests};
 }
 const {createServer}=await import('vite');const server=await createServer({configFile:false,root:ROOT,server:{middlewareMode:true},appType:'custom'});
 try{
  const driver=await server.ssrLoadModule('/tests/qualification/oci-correctness-driver.ts');
  const plan=[];for(const tuple of driver.advertisedTuples){const examples=await driver.exampleCount(tuple);
   for(const mode of ['submit','run'])for(const ordinal of mode==='submit'?[undefined]:Array.from({length:examples},(_,i)=>i))for(const variant of ['valid','wrong','invalid'])plan.push({tuple,mode,ordinal,variant});
  }
  if(plan.length!==20892)throw Error('LOCAL_INVENTORY_CHANGED');
  const sources={},programs={};
  const sourceFiles=[...server.moduleGraph.idToModuleMap.keys()].filter(f=>f.startsWith(ROOT+'/')&&!f.includes('/node_modules/')&&!f.includes('?'));
  sourceFiles.push(fileURLToPath(import.meta.url),join(ROOT,'package-lock.json'));
  if(!sourceFiles.includes(join(ROOT,'tests/qualification/oci-correctness-driver.ts')))throw Error('LOCAL_INCOMPLETE_SOURCE_GRAPH');
  for(const file of sourceFiles.sort()){try{sources[file.slice(ROOT.length+1)]=digest(await readFile(file));}catch{throw Error('LOCAL_SOURCE_SEAL_FAILED');}}
  for(const tuple of driver.advertisedTuples){const file=resolve(ROOT,tuple.validSourcePath);if(!file.startsWith(ROOT+'/')||(await lstat(file)).isSymbolicLink())throw Error('LOCAL_UNSAFE_PROGRAM_PATH');programs[tuple.validSourcePath]=digest(await readFile(file));}
  const seal={format:'feedcode-local-oci-source-seal-v1',jsonImage:o['json-image'],nativeImage:o['native-image'],sources,programs,total:plan.length};
  const sealBytes=Buffer.from(JSON.stringify(seal,null,2)+'\n');
  if(o.prepare){await writeFile(join(destination,'source-seal.json'),sealBytes,{flag:'wx',mode:0o600});console.log(JSON.stringify({status:'SOURCE_SEAL_PREPARED_NOT_EXECUTED',sha256:digest(sealBytes),localContainers:0,providerCalls:0}));return;}
  const approved=await readFile(resolve(o.seal));
  if(digest(approved)!==o['seal-sha256']||!approved.equals(sealBytes))throw Error('LOCAL_SOURCE_SEAL_CHANGED');
  const manifest={format:'feedcode-local-oci-campaign-v1',scope:'LOCAL_DOCKER_ONLY_NOT_PROVIDER_QUALIFICATION',images,sources,total:plan.length,start:o.start,count:o.count,providerCalls:0};
  await writeFile(join(destination,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
  let completed=0,passed=0;
  for(let index=o.start;index<o.start+o.count;index++){
   const c=plan[index];
   for(const [file,hash] of Object.entries(sources))if(digest(await readFile(join(ROOT,file)))!==hash)throw Error('LOCAL_SOURCE_DRIFT');
   if(digest(await readFile(join(ROOT,c.tuple.validSourcePath)))!==programs[c.tuple.validSourcePath])throw Error('LOCAL_PROGRAM_DRIFT');
   const p=await driver.prepareCase(ROOT,c.tuple,c.mode,c.ordinal,c.variant);
   if(c.variant==='valid'&&p.sourceHash!==programs[c.tuple.validSourcePath])throw Error('LOCAL_PROGRAM_DRIFT');
   const row={index,slug:c.tuple.slug,language:c.tuple.language,interface:c.tuple.interface,mode:c.mode,ordinal:c.ordinal,variant:c.variant,
    publicArtifactHash:c.tuple.publicArtifactHash,suiteDigest:p.suiteDigest,inputDigest:p.inputDigest,sourceHash:p.sourceHash,passed:false};
   try{
    const actual=await executeOwnedCase({image:o[c.tuple.interface==='js-semantics-v1'?'native-image':'json-image'],native:c.tuple.interface==='js-semantics-v1',raw:p.raw,
     onEvent:event=>appendFile(join(destination,'lifecycle.jsonl'),JSON.stringify({index,...event})+'\n',{mode:0o600})});
    Object.assign(row,driver.compareCase(p,actual.output,actual.failure),{durationMs:actual.durationMs,cleaned:actual.cleaned,
     outputHash:actual.output?digest(actual.output):null,failureHash:actual.failure?digest(actual.failure):null});
   }catch(error){row.error=/^[A-Z_]+$/.test(error.message)?error.message:'LOCAL_EXECUTION_OR_ORACLE_FAILED';}
   completed++;if(row.passed)passed++;
   await appendFile(join(destination,'rows.jsonl'),JSON.stringify(row)+'\n',{mode:0o600});
   console.log(JSON.stringify({index,completed,passed,scope:'LOCAL_DOCKER_ONLY'}));
   if(!row.passed)throw Error('LOCAL_CAMPAIGN_STOPPED_AT_FAILED_ROW');
  }
  await writeFile(join(destination,'summary.json'),JSON.stringify({status:'REQUESTED_RANGE_PASSED',completed,passed,total:plan.length,fullCoverage:o.start===0&&o.count===plan.length,providerQualified:false})+'\n',{flag:'wx',mode:0o600});
 }finally{await server.close();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(/^LOCAL_[A-Z_]+$/.test(error.message)?error.message:'LOCAL_CAMPAIGN_FAILED');process.exitCode=1;});
