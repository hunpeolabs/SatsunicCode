// Fixed owned OCI campaign. No credential/SDK/provider/production operations.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const readJson=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const tuples=readJson('tests/qualification/runtime-tuples.generated.json'),execute=process.argv.includes('--execute-local'),preflight=process.argv.includes('--preflight-local'),prepareSeal=process.argv.includes('--prepare-source-seal'),prepareBanks=process.argv.includes('--prepare-banks');
if(!execute&&!preflight&&!prepareSeal&&!prepareBanks){
  const missing=tuples.tuples.filter(t=>!fs.existsSync(path.join(root,t.validSourcePath)));
  console.log(JSON.stringify({status:'PREPARED_NOT_EXECUTED',advertisedTuples:tuples.tuples.length,validProgramsPresent:1740-missing.length,
    missingPrograms:missing.length,providerCalls:0,entry:'--preflight-local or --execute-local (requires all1740 owned programs)'}));process.exit(0);
}
async function bundleDriver(tmp){
  const {build}=await import('vite'),inputs=new Set();
  fs.symlinkSync(path.join(root,'node_modules'),path.join(tmp,'node_modules'),'dir');
  await build({root,configFile:false,logLevel:'silent',plugins:[{name:'campaign-source-coverage',enforce:'pre',load(id){
    const file=id.split('?')[0];if(file.startsWith(root+path.sep)&&!file.includes('/node_modules/')&&fs.existsSync(file)&&fs.statSync(file).isFile())
      inputs.add(path.relative(root,file).split(path.sep).join('/'));return null;
  }}],build:{outDir:tmp,emptyOutDir:false,minify:false,target:'node22',
    lib:{entry:path.join(root,'tests/qualification/oci-correctness-driver.ts'),formats:['cjs'],fileName:()=> 'driver.cjs'},
    rolldownOptions:{external:id=>!id.startsWith('.')&&!id.startsWith('/')&&!id.startsWith('\0')}}});
  return inputs;
}
async function main(){
  if(process.versions.node.split('.')[0]!=='22')throw Error('NODE22_REQUIRED');
  if(prepareBanks){
    const index=process.argv.indexOf('--prepare-banks'),output=process.argv[index+1];if(!output)throw Error('PRIVATE_BANK_OUTPUT_REQUIRED');
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'feedcode-oci-banks-'));
    try{
      const inputs=await bundleDriver(tmp),sourceHashes=Object.fromEntries([...inputs].sort().map(file=>[file,sha(fs.readFileSync(path.join(root,file)))])),
        driver=require(path.join(tmp,'driver.cjs')),banks={},registrations=[];
      for(const tuple of driver.advertisedTuples){const count=await driver.exampleCount(tuple);
        for(const ordinal of [undefined,...Array.from({length:count},(_,i)=>i)]){
          const prepared=await driver.prepareCase(root,tuple,ordinal===undefined?'submit':'run',ordinal,'wrong');
          banks[prepared.suiteDigest]=prepared.bank;
          registrations.push({revision:tuple.revision,slug:tuple.slug,interface:tuple.interface,language:tuple.language,
            hashFormat:tuple.hashFormat,publicArtifactHash:tuple.publicArtifactHash,mode:prepared.mode,
            ...(ordinal===undefined?{}:{ordinal}),suiteDigest:prepared.suiteDigest});
        }
      }
      for(const [file,hash]of Object.entries(sourceHashes))if(sha(fs.readFileSync(path.join(root,file)))!==hash)throw Error('BANK_SOURCE_DRIFT');
      fs.writeFileSync(output,JSON.stringify({format:'feedcode-owned-runtime-banks-v1',status:'UNQUALIFIED_FIXTURE_DATA',
        sourceHashes,banks,registrations},null,2)+'\n',{flag:'wx',mode:0o600});
      console.log(JSON.stringify({status:'UNQUALIFIED_FIXTURE_DATA',banks:Object.keys(banks).length,registrations:registrations.length,
        output,sha256:sha(fs.readFileSync(output)),providerCalls:0}));return;
    }finally{fs.rmSync(tmp,{recursive:true,force:true});}
  }
  if(prepareSeal){
    const index=process.argv.indexOf('--prepare-source-seal'),output=process.argv[index+1];if(!output)throw Error('SOURCE_SEAL_OUTPUT_REQUIRED');
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'feedcode-oci-source-'));
    try{
      const inputs=await bundleDriver(tmp),required=['scripts/feedcode-vercel-local-campaign.cjs','tests/qualification/runtime-tuples.generated.json',
        'docs/evidence/first-production-release/vercel-image-build.json','package-lock.json','functions/package-lock.json'],
        missing=tuples.tuples.filter(row=>!fs.existsSync(path.join(root,row.validSourcePath))).map(row=>row.validSourcePath),
        paths=[...new Set([...inputs,...required,...tuples.tuples.map(row=>row.validSourcePath).filter(file=>!missing.includes(file))])].sort(),files={};
      for(const file of paths){if(fs.lstatSync(path.join(root,file)).isSymbolicLink())throw Error('SOURCE_SYMLINK_FORBIDDEN');files[file]=sha(fs.readFileSync(path.join(root,file)));}
      for(const file of paths)if(files[file]!==sha(fs.readFileSync(path.join(root,file))))throw Error('SOURCE_CHANGED_DURING_SEAL');
      fs.writeFileSync(output,JSON.stringify({format:missing.length?'feedcode-local-campaign-source-seal-draft-v1':'feedcode-local-campaign-source-seal-v1',
        files,missingPrograms:missing},null,2)+'\n',{flag:'wx',mode:0o600});
      console.log(JSON.stringify({status:missing.length?'DRAFT_INCOMPLETE':'SOURCE_SEALED_NOT_EXECUTED',files:paths.length,missingPrograms:missing.length,
        output,sourceSealSha256:sha(fs.readFileSync(output)),providerCalls:0}));return;
    }finally{fs.rmSync(tmp,{recursive:true,force:true});}
  }
  let seal,sealHash;
  const verifySeal=()=>{if(!seal)return;for(const [relative,expected]of Object.entries(seal.files)){
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)||relative.split('/').includes('..')||!/^[a-f0-9]{64}$/.test(expected)||
      fs.lstatSync(file).isSymbolicLink()||sha(fs.readFileSync(file))!==expected)throw Error('LOCAL_CAMPAIGN_SOURCE_DRIFT');
  }};
  if(execute){
    const index=process.argv.indexOf('--source-seal');if(index<0||!process.argv[index+1])throw Error('LOCAL_CAMPAIGN_SOURCE_SEAL_REQUIRED');
    const bytes=fs.readFileSync(process.argv[index+1]);if(bytes.length>2097152)throw Error('LOCAL_CAMPAIGN_SOURCE_SEAL_INVALID');
    seal=JSON.parse(bytes);sealHash=sha(bytes);
    if(seal.format!=='feedcode-local-campaign-source-seal-v1'||!seal.files||Object.keys(seal.files).length<1740)
      throw Error('LOCAL_CAMPAIGN_SOURCE_SEAL_INVALID');
    for(const required of ['scripts/feedcode-vercel-local-campaign.cjs','tests/qualification/oci-correctness-driver.ts',
      'tests/qualification/runtime-tuples.generated.json','docs/evidence/first-production-release/vercel-image-build.json',
      ...tuples.tuples.map(row=>row.validSourcePath)])if(!seal.files[required])throw Error('LOCAL_CAMPAIGN_SOURCE_UNSEALED');
    verifySeal();
  }
  const imageEvidence=readJson('docs/evidence/first-production-release/vercel-image-build.json'),
    images=Object.fromEntries(['json','native'].map((kind,index)=>[kind,imageEvidence.images[index].localImageConfigId]));
  for(const id of Object.values(images))if(!/^sha256:[a-f0-9]{64}$/.test(id))throw Error('EXACT_IMAGE_CONFIG_REQUIRED');
  for(const id of Object.values(images)){
    const actual=cp.execFileSync('docker',['--context','desktop-linux','image','inspect',id,'--format','{{.Id}}'],{encoding:'utf8',timeout:10000}).trim();
    if(actual!==id)throw Error('LOCAL_IMAGE_CONFIG_MISMATCH');
  }
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'feedcode-oci-campaign-'));fs.chmodSync(tmp,0o700);
  const report={format:'feedcode-local-oci-correctness-evidence-v1',status:'RUNNING',scope:'LOCAL_FUNCTIONAL_EVIDENCE_NOT_PROVIDER_QUALIFICATION',
    startedAt:new Date().toISOString(),images,sourceEvidenceSha256:sha(fs.readFileSync(path.join(root,'docs/evidence/first-production-release/vercel-image-build.json'))),
    tupleInventorySha256:sha(fs.readFileSync(path.join(root,'tests/qualification/runtime-tuples.generated.json'))),
    ...(sealHash?{sourceSealSha256:sealHash}:{}),providerCalls:0,rows:[],limits:['Docker/amd64 emulation wall time is not provider or full Run/Submit latency','No qualification records, progress or monetary settlement written']};
  const reportPath=path.join(root,'docs/evidence/vercel-firebase-dsa-release-v1',`local-oci-campaign-${crypto.randomUUID()}.json`),
    save=()=>fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{mode:0o600});
  async function run(kind,raw){
    const name='feedcode-owned-case-'+crypto.randomUUID().replaceAll('-','').slice(0,16),started=performance.now(),
      script=kind==='native'?'/opt/satscode/native/main.py':'/opt/satscode/supervisor.py';
    let result,failure;
    try{
      const processResult=await new Promise((resolve,reject)=>{
        const child=cp.spawn('docker',['--context','desktop-linux','run','--pull','never','--platform','linux/amd64','--name',name,
          '--network','none','--cpus','1','--memory','2g','--memory-swap','2g','--pids-limit','256','-i',
          '--entrypoint','/usr/local/bin/python3.13',images[kind],'-I',script],{stdio:['pipe','pipe','pipe']}),
          stdout=[],stderr=[];let bytes=0,settled=false;
        const timeout=setTimeout(()=>{child.kill('SIGKILL');},70000);
        child.on('error',e=>{clearTimeout(timeout);if(!settled){settled=true;reject(e);}});
        for(const [stream,parts]of [[child.stdout,stdout],[child.stderr,stderr]])stream.on('data',chunk=>{
          bytes+=chunk.length;if(bytes>1048576)child.kill('SIGKILL');else parts.push(chunk);});
        child.stdin.on('error',()=>undefined);child.stdin.end(raw);
        child.on('close',(code,signal)=>{clearTimeout(timeout);if(!settled){settled=true;resolve({code,signal,
          stdout:Buffer.concat(stdout),stderr:Buffer.concat(stderr)});}});
      });
      for(const outputName of ['result','failure']){
        const file=path.join(tmp,crypto.randomUUID()+'.bin');
        // Fixed protected path only; no shell or container EXEC is used.
        try{
          cp.execFileSync('docker',['--context','desktop-linux','cp',`${name}:/run/feedcode/${outputName}`,file],{stdio:'ignore',timeout:10000});
          const limit=outputName==='result'?90276:4096;
          if(fs.statSync(file).size>limit)throw Error('PROTECTED_OUTPUT_TOO_LARGE');
          const bytes=fs.readFileSync(file);if(outputName==='result')result=bytes;else failure=bytes;
        }catch{if(fs.existsSync(file))throw Error('PROTECTED_OUTPUT_READ_FAILED');}
      }
      return {processResult,result,failure,durationMs:performance.now()-started};
    }finally{try{cp.execFileSync('docker',['--context','desktop-linux','rm','-f',name],{stdio:'ignore',timeout:10000});}catch{}}
  }
  try{
    const probe=await run('json',JSON.stringify({format:'feedcode-json-input-v1',language:'python',source:'def solve(value):\n    return value\n',inputs:[{owned:true}]}));
    const blocked=probe.processResult.stderr.includes(Buffer.from('MEMORY_CGROUP_UNAVAILABLE'));
    report.preflight={exitCode:probe.processResult.code,durationMs:probe.durationMs,durationSeconds:probe.durationMs/1000,
      stdoutSha256:sha(probe.processResult.stdout),stderrSha256:sha(probe.processResult.stderr)};
    if(blocked){report.status='BLOCKED_LOCAL_CGROUP_DELEGATION';save();process.exitCode=2;console.log(JSON.stringify({status:report.status,reportPath}));return;}
    if(probe.processResult.code!==0||!probe.result)throw Error('EXACT_IMAGE_PREFLIGHT_FAILED');
    if(preflight&&!execute){report.status='LOCAL_ENGINE_PROBE_ONLY_NOT_TUPLE_CAMPAIGN';save();return;}
    const missing=tuples.tuples.filter(t=>!fs.existsSync(path.join(root,t.validSourcePath)));
    if(missing.length)throw Error('MEANINGFUL_OWNED_PROGRAMS_MISSING');
    const inputs=await bundleDriver(tmp);
    if([...inputs].some(file=>!seal.files[file]))throw Error('LOCAL_CAMPAIGN_COMPILED_SOURCE_UNSEALED');verifySeal();
    const driver=require(path.join(tmp,'driver.cjs'));
    for(const tuple of driver.advertisedTuples){
      const count=await driver.exampleCount(tuple);
      for(const ordinal of [undefined,...Array.from({length:count},(_,i)=>i)])for(const variant of ['valid','wrong','invalid']){
        report.active={revision:tuple.revision,slug:tuple.slug,language:tuple.language,mode:ordinal===undefined?'submit':'run',
          ...(ordinal===undefined?{}:{ordinal}),variant,stage:'PREPARATION'};
        const prepared=await driver.prepareCase(root,tuple,ordinal===undefined?'submit':'run',ordinal,variant);
        if(variant==='valid'&&prepared.sourceHash!==seal.files[tuple.validSourcePath])throw Error('LOCAL_CAMPAIGN_PROGRAM_DRIFT');
        report.active.stage='RUNTIME';
        const observed=await run(tuple.interface==='js-semantics-v1'?'native':'json',prepared.raw);
        report.active.stage='GRADING';
        const verdict=driver.compareCase(prepared,observed.result,observed.failure);
        report.rows.push({revision:tuple.revision,language:tuple.language,interface:tuple.interface,mode:prepared.mode,
          ...(ordinal===undefined?{}:{ordinal}),variant,sourceHash:prepared.sourceHash,suiteDigest:prepared.suiteDigest,
          inputDigest:prepared.inputDigest,outputSha256:sha(observed.result??observed.failure??Buffer.alloc(0)),
          durationMs:observed.durationMs,durationSeconds:observed.durationMs/1000,...verdict});
        save();if(!verdict.passed)throw Error('OWNED_CORRECTNESS_CASE_FAILED');
      }
    }
    verifySeal();report.status='LOCAL_FUNCTIONAL_MATRIX_PASSED_NOT_PROVIDER_QUALIFICATION';save();
  }catch(error){report.status='LOCAL_CAMPAIGN_FAILED_OR_INCOMPLETE';
    const categories=new Set(['OWNED_CORRECTNESS_CASE_FAILED','MEANINGFUL_OWNED_PROGRAMS_MISSING','LOCAL_CAMPAIGN_SOURCE_DRIFT',
      'LOCAL_CAMPAIGN_COMPILED_SOURCE_UNSEALED','LOCAL_CAMPAIGN_PROGRAM_DRIFT','INVALID_RUNNER_FRAME','INVALID_PROTECTED_FAILURE',
      'AMBIGUOUS_PROTECTED_OUTPUT','OWNED_BANK_CHANGED','OWNED_BANK_REVISION_MISMATCH','OWNED_SOURCE_LIMIT',
      'PROTECTED_OUTPUT_MISSING_OR_INVALID','AUTHOR_ORACLE_DISAGREEMENT','AUTHOR_WRONG_MODEL_UNDETECTED','EXACT_IMAGE_PREFLIGHT_FAILED']);
    report.failureCategory=categories.has(error?.message)?error.message:'LOCAL_DEPENDENCY_UNAVAILABLE';
    save();throw Error('LOCAL_CAMPAIGN_FAILED_OR_INCOMPLETE');}
  finally{fs.rmSync(tmp,{recursive:true,force:true});}
  console.log(JSON.stringify({status:report.status,rows:report.rows.length,reportPath}));
}
main().catch(()=>{console.error('LOCAL_CAMPAIGN_FAILED_OR_INCOMPLETE');process.exitCode=1;});
