// Private proposal. Execution requires one separately approved diagnostic branch/run.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {sha,safeResults,summarizeReceipt,assessCoverage,matchesExpectedIdentity}=require('./safe-evidence.cjs');
function driverSource(original,canonicalDir,config,runtimeProxy){
  const anchor='const config = path.join(__dirname, "playwright.config.cjs");';
  if(original.split(anchor).length!==2)throw Error('CONFIG_ANCHOR_CHANGED');
  const expected=['runtime','inventory','general-runtime','evidence','published-web-env'];
  let output=original.replace(anchor,'const config = '+JSON.stringify(config)+';');
  for(const name of expected){const from='require("./'+name+'.cjs")';if(output.split(from).length!==2)throw Error('DRIVER_IMPORT_CHANGED');output=output.replace(from,name==='runtime'&&runtimeProxy?runtimeProxy:'require('+JSON.stringify(path.join(canonicalDir,name+'.cjs'))+')');}
  const seed='path.join(__dirname, "seed-general-studio.cjs")';if(output.split(seed).length!==2)throw Error('SEED_ANCHOR_CHANGED');output=output.replace(seed,JSON.stringify(path.join(canonicalDir,'seed-general-studio.cjs')));
  if(output.includes('__dirname'))throw Error('UNREVIEWED_DRIVER_PATH');return output;
}
function instrumentSpec(original,file,hook){
  // Bounded import grammar only; exact source hashes and roundtrip remain mandatory.
  const imports=[...original.matchAll(/^import\s*\{([^}]{1,2000})\}\s*from\s*["']@playwright\/test["'];?/gm)].filter(match=>match[1].split(',').some(name=>name.trim()==='test'));
  if(imports.length!==1)throw Error('TEST_IMPORT_NOT_UNIQUE');
  const marker='\nimport { installDiagnosticHooks } from '+JSON.stringify(hook)+';\ninstallDiagnosticHooks(test);\n';
  if(original.includes('installDiagnosticHooks'))throw Error('HOOK_ALREADY_PRESENT');
  const at=imports[0].index+imports[0][0].length,output=original.slice(0,at)+marker+original.slice(at);
  if(output.replace(marker,'')!==original)throw Error('SPEC_ROUNDTRIP_FAILED');
  return {output,originalSha256:sha(original),copiedSha256:sha(output),roundtrip:'BYTE_IDENTICAL'};
}
function allowedDelta(files){return Array.isArray(files)&&files.length>0&&files.every(file=>file==='.github/workflows/release.yml'||/^tests\/release\/e2e\/diagnostic\/[A-Za-z0-9.-]+$/.test(file));}
function assertDiagnosticBase(repo,baseCommit){
  if(!/^[a-f0-9]{40}$/.test(baseCommit))throw Error('BASE_COMMIT_MISMATCH');
  const ancestor=spawnSync('git',['merge-base','--is-ancestor',baseCommit,'HEAD'],{cwd:repo,encoding:'utf8',timeout:5000,maxBuffer:4096});
  const delta=spawnSync('git',['diff','--name-only',baseCommit,'HEAD'],{cwd:repo,encoding:'utf8',timeout:5000,maxBuffer:65536});
  const dirty=spawnSync('git',['diff','--quiet','HEAD'],{cwd:repo,timeout:5000,stdio:'ignore'});
  if(ancestor.status!==0||delta.status!==0||dirty.status!==0||!allowedDelta(delta.stdout.trim().split('\n')))throw Error('DIAGNOSTIC_BRANCH_SCOPE_CHANGED');
}
function readJson(file,max=20*1024*1024){if(fs.statSync(file).size>max)throw Error('JSON_SIZE_LIMIT');return JSON.parse(fs.readFileSync(file,'utf8'));}
function makePrivateTree(repo,packet,allocation,lane){
  const dir=path.join(allocation,'tree');fs.mkdirSync(dir);fs.mkdirSync(path.join(dir,'tests'));fs.mkdirSync(path.join(dir,'tests/e2e'));
  for(const name of ['package.json','tsconfig.json'])if(fs.existsSync(path.join(repo,name)))fs.symlinkSync(path.join(repo,name),path.join(dir,name),'file');
  for(const name of ['packages','apps','functions','content','node_modules'])fs.symlinkSync(path.join(repo,name),path.join(dir,name),'dir');
  for(const entry of fs.readdirSync(path.join(repo,'tests'),{withFileTypes:true}))if(entry.name!=='e2e')fs.symlinkSync(path.join(repo,'tests',entry.name),path.join(dir,'tests',entry.name),entry.isDirectory()?'dir':'file');
  const {getLane}=require(path.join(repo,'tests/release/e2e/inventory.cjs'));const specs=getLane(lane,'chromium').specs;const copied={};
  for(const entry of fs.readdirSync(path.join(repo,'tests/e2e'),{withFileTypes:true}))if(!specs.includes(entry.name))fs.symlinkSync(path.join(repo,'tests/e2e',entry.name),path.join(dir,'tests/e2e',entry.name),entry.isDirectory()?'dir':'file');
  for(const file of specs){if(file.includes('/')||!file.endsWith('.spec.ts'))throw Error('SPEC_PATH_NOT_SUPPORTED');const original=fs.readFileSync(path.join(repo,'tests/e2e',file),'utf8');const observed=file==='shared-layout.spec.ts'||file==='studio-hardening.spec.ts';const value=observed?instrumentSpec(original,file,path.join(packet,'hooks.cjs')):{output:original,originalSha256:sha(original),copiedSha256:sha(original),roundtrip:'BYTE_IDENTICAL'};fs.writeFileSync(path.join(dir,'tests/e2e',file),value.output,{flag:'wx',mode:0o600});copied[file]={originalSha256:value.originalSha256,copiedSha256:value.copiedSha256,roundtrip:value.roundtrip,observed};}
  const config=path.join(allocation,'playwright.config.cjs');fs.writeFileSync(config,`const base=require(${JSON.stringify(path.join(repo,'tests/release/e2e/playwright.config.cjs'))});module.exports={...base,testDir:${JSON.stringify(path.join(dir,'tests/e2e'))}};\n`,{flag:'wx',mode:0o600});
  const canonical=path.join(repo,'tests/release/e2e');const original=fs.readFileSync(path.join(canonical,'run-lane.cjs'),'utf8');const proxy='require('+JSON.stringify(path.join(packet,'runtime-proxy.cjs'))+').fromRepository('+JSON.stringify(repo)+',process.env.FEEDCODE_PRIVATE_DIAGNOSTIC_DIR)';const driver=driverSource(original,canonical,config,proxy);const driverPath=path.join(allocation,'run-lane.cjs');fs.writeFileSync(driverPath,driver,{flag:'wx',mode:0o600});
  return {specs,copied,driverPath,driverOriginalSha256:sha(original),driverSha256:sha(driver),configSha256:sha(fs.readFileSync(config))};
}
function reserveOutput(repo) {
  let parent=fs.realpathSync(repo);
  for(const name of ['.ai','local']) {
    parent=path.join(parent,name);
    try {fs.mkdirSync(parent,{mode:0o700});} catch(error) {if(error.code!=='EEXIST')throw error;}
    const stat=fs.lstatSync(parent);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('UNSAFE_DIAGNOSTIC_PARENT');
  }
  const out=path.join(parent,'ubuntu-read-diagnostic');fs.mkdirSync(out,{recursive:false,mode:0o700});return out;
}
async function main(){
  if(process.argv.slice(2).join(' ')!=='--execute-once')throw Error('EXPLICIT_EXECUTION_REQUIRED');
  const env=process.env,repo=process.cwd(),packet=__dirname,lane=env.DIAGNOSTIC_LANE;
  if(process.platform!=='linux'||process.version!=='v22.22.2'||env.GITHUB_EVENT_NAME!=='workflow_dispatch'||env.GITHUB_RUN_ATTEMPT!=='1'||env.GITHUB_REF!=='refs/heads/hunpeolabs/diagnose-ubuntu-read-failures-656abdc'||env.GITHUB_REPOSITORY!=='phamhungptithcm/SatsunicCode'||!['general','general-studio'].includes(lane)||!env.RUNNER_TEMP)throw Error('DIAGNOSTIC_EXECUTION_NOT_APPROVED');
  if(!/^[a-f0-9]{40}$/.test(env.DIAGNOSTIC_APPROVED_SHA||'')||env.GITHUB_SHA!==env.DIAGNOSTIC_APPROVED_SHA)throw Error('EXACT_SHA_REQUIRED');
  const git=spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8'});if(git.status||git.stdout.trim()!==env.GITHUB_SHA)throw Error('HEAD_MISMATCH');
  const npm=spawnSync('npm',['--version'],{encoding:'utf8',timeout:5000});
  const java=spawnSync('java',['-version'],{encoding:'utf8',timeout:5000});
  const javaMatch=(java.stderr||'').match(/version "(21(?:\.[0-9]+)*(?:[^"\s]*)?)"/);
  if(npm.status||npm.stdout.trim()!=='11.12.1'||java.status||!javaMatch)throw Error('TOOLCHAIN_MISMATCH');
  const toolchain={node:process.version,npm:'11.12.1',java:javaMatch[1],platform:process.platform,arch:process.arch,cpus:os.cpus().length,totalMemoryBytes:os.totalmem()};
  const manifest=readJson(path.join(packet,'manifest.json'));
  if(manifest.baseCommit!=='656abdc132c9720a3df0c5d83eddb8443d76c456')throw Error('BASE_COMMIT_MISMATCH');
  assertDiagnosticBase(repo,manifest.baseCommit);
  if(manifest.status!=='PRIVATE_DELTA_SOURCE_REVIEWED')throw Error('PACKET_NOT_EXECUTABLE');
  for(const[file,digest]of Object.entries(manifest.files)){if(!/^[A-Za-z0-9.-]+$/.test(file)||sha(fs.readFileSync(path.join(packet,file)))!==digest)throw Error('PACKET_HASH_MISMATCH');}
  for(const[file,digest]of Object.entries(manifest.sourceHashes)){if(file.split('/').includes('..')||path.isAbsolute(file)||sha(fs.readFileSync(path.join(repo,file)))!==digest)throw Error('SOURCE_HASH_MISMATCH');}
  if(sha(fs.readFileSync(path.join(repo,'.github/workflows/release.yml')))!==manifest.files['release.yml'])throw Error('WORKFLOW_HASH_MISMATCH');
  const out=reserveOutput(repo);const safe=path.join(out,'safe-artifact');fs.mkdirSync(safe);const telemetry=path.join(out,'private-telemetry');fs.mkdirSync(telemetry,{mode:0o700});
  fs.writeFileSync(path.join(safe,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  const allocation=fs.mkdtempSync(path.join(env.RUNNER_TEMP,'feedcode-read-diag-'));const prep=makePrivateTree(repo,packet,allocation,lane);
  const{inputSeal,builtWebSeal,sealDigest}=require(path.join(repo,'tests/release/e2e/evidence.cjs'));const seals={input:sealDigest(inputSeal()),build:sealDigest(builtWebSeal())};
  const runId=`read-diag-${env.GITHUB_RUN_ID}-1-${lane}`;const reportDir=path.join(allocation,'reports');const log=fs.openSync(path.join(allocation,'driver.log'),'wx',0o600);
  const execution=spawnSync(process.execPath,[prep.driverPath,lane,'--browser','chromium','--report-dir',reportDir,'--run-id',runId],{cwd:repo,env:{...env,FEEDCODE_PRIVATE_DIAGNOSTIC_DIR:telemetry,FEEDCODE_PRIVATE_DIAGNOSTIC_REPO:repo},stdio:['ignore',log,log],timeout:1200000,killSignal:'SIGTERM'});fs.closeSync(log);
  let complete=true,projected=null,discovered=null;const collected=new Map();const summary={format:'ubuntu-read-diagnostic-v1',commit:env.GITHUB_SHA,runId:env.GITHUB_RUN_ID,attempt:1,lane,toolchain,seals,endSeals:{input:sealDigest(inputSeal()),build:sealDigest(builtWebSeal())},privateDriverSha256:prep.driverSha256,originalDriverSha256:prep.driverOriginalSha256,specRoundtrip:prep.copied,executionExit:Number.isInteger(execution.status)?execution.status:null,coverage:'INCOMPLETE',production:'NOT_VERIFIED'};
  try{const receipt=readJson(path.join(reportDir,lane+'-chromium.json'));summary.receipt=summarizeReceipt(receipt);discovered=safeResults(readJson(path.join(reportDir,receipt.evidenceDirectory,'discovery.json')));const results=readJson(path.join(reportDir,receipt.evidenceDirectory,'results.json'));projected=safeResults(results);fs.writeFileSync(path.join(safe,'results.json'),JSON.stringify(projected)+'\n',{flag:'wx'});}catch{complete=false;summary.resultEvidence='MISSING_OR_INVALID';}
  const{validateSamplerReport}=require('./sampler.cjs');const{validateDiagnosticReport}=require('./read-observer.cjs');
  for(const file of fs.readdirSync(telemetry)){
    if(file==='emulator.descendants.json')continue;
    if(!/^[a-f0-9]{64}\.(observer|sampler)\.json$/.test(file)){complete=false;continue;}
    try{const value=readJson(path.join(telemetry,file),1024*1024);const valid=file.endsWith('.sampler.json')?validateSamplerReport(value):validateDiagnosticReport(value);if(!valid)throw Error('INVALID');collected.set(file,value);fs.writeFileSync(path.join(safe,file),JSON.stringify(value)+'\n',{flag:'wx'});if(value.coverage==='INCOMPLETE')complete=false;}catch{complete=false;}
  }
  try{const descendant=readJson(path.join(telemetry,'emulator.descendants.json'),1024*1024);if(!require('./descendants.cjs').validateReport(descendant))throw Error('INVALID');summary.descendants=descendant.coverage;fs.writeFileSync(path.join(safe,'emulator.descendants.json'),JSON.stringify(descendant)+'\n',{flag:'wx'});if(descendant.coverage==='INCOMPLETE')complete=false;}catch{complete=false;summary.descendants='MISSING_OR_INVALID';}
  const expected=readJson(path.join(packet,'expected-discovery.json'))[lane];
  summary.discoveryIdentityAndOrder=matchesExpectedIdentity(discovered,projected,expected)?'EXACT_MATCH':'MISMATCH_OR_MISSING';
  if(summary.discoveryIdentityAndOrder!=='EXACT_MATCH')complete=false;
  summary.collection=assessCoverage(lane,projected,collected);
  if(summary.collection.coverage==='INCOMPLETE'||summary.seals.input!==summary.endSeals.input||summary.seals.build!==summary.endSeals.build)complete=false;
  summary.coverage=complete?'COLLECTED_DIAGNOSTIC_ONLY':'INCOMPLETE';fs.writeFileSync(path.join(safe,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
  if(execution.status!==0||!complete||summary.receipt?.cleanup!=='FREE_BIND_VERIFIED')process.exitCode=1;
}
module.exports={driverSource,instrumentSpec,makePrivateTree,reserveOutput,allowedDelta,assertDiagnosticBase};
if(require.main===module)main().catch(()=>{process.stderr.write('DIAGNOSTIC_PREPARATION_OR_COLLECTION_FAILED\n');process.exitCode=1;});
