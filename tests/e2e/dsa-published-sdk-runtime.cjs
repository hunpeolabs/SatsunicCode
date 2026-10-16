// Reproducible owned demo SDK harness. Never deploy this runtime or seed production.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{spawn}=require('node:child_process');
const repo=path.resolve(__dirname,'../..'),node=path.join(repo,'node_modules/node/bin/node');
const {createAllocation,assertAllocation}=require('../release/e2e/runtime.cjs');
const projectId='demo-dsa-ui-sdk',host='127.0.0.1:28613';
const command=process.argv[2],allocation=process.argv[3];
async function main(){
 if(command==='prepare'){
  const directory=createAllocation('published'),functionsDir=path.join(directory,'functions');fs.mkdirSync(functionsDir);
  const webEnv=path.join(directory,'web-env');fs.mkdirSync(webEnv,{mode:0o700});
  fs.writeFileSync(path.join(webEnv,'.env.local'),`VITE_FIREBASE_ENV=emulator\nVITE_FIREBASE_EMULATOR_PROJECT_ID=${projectId}\nVITE_FIREBASE_AUTH_EMULATOR_PORT=28611\nVITE_FIREBASE_FUNCTIONS_EMULATOR_PORT=28612\nVITE_FIREBASE_FIRESTORE_EMULATOR_PORT=28613\nVITE_FIREBASE_STORAGE_EMULATOR_PORT=28618\n`,{flag:'wx',mode:0o600});
  fs.symlinkSync(path.join(repo,'node_modules'),path.join(functionsDir,'node_modules'),'dir');
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),sourceHashes={};
  const capture=file=>{const clean=file.split('?')[0];if(clean.startsWith(repo+path.sep)&&!clean.includes('/node_modules/')&&fs.existsSync(clean)&&fs.statSync(clean).isFile())sourceHashes[path.relative(repo,clean)]=sha(fs.readFileSync(clean));};
  const {build}=await import('vite');await build({root:repo,configFile:false,logLevel:'warn',plugins:[{name:'owned-backend-input-hashes',enforce:'pre',load(id){capture(id);return null;}}],build:{outDir:functionsDir,emptyOutDir:false,minify:false,target:'node22',lib:{entry:path.join(repo,'tests/integration/dsa-published-e2e-fixture.ts'),formats:['cjs'],fileName:()=> 'fixture.cjs'},rolldownOptions:{external:id=>!id.startsWith('.')&&!id.startsWith('/')}}});
  capture(path.join(repo,'firestore.rules'));capture(__filename);
  for(const[file,hash]of Object.entries(sourceHashes))if(sha(fs.readFileSync(path.join(repo,file)))!==hash)throw Error('BACKEND_INPUT_CHANGED_DURING_COMPILE');
  const backendSnapshot=path.join(directory,'backend-source-snapshot');
  for(const file of Object.keys(sourceHashes)){const target=path.join(backendSnapshot,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(repo,file),target);if(sha(fs.readFileSync(target))!==sourceHashes[file])throw Error('BACKEND_SNAPSHOT_MISMATCH');}
  fs.writeFileSync(path.join(directory,'backend-input-manifest.json'),JSON.stringify({scope:'COMPILED_LOCAL_SYNTHETIC_FIXTURE',sourceHashes,compiledFixtureSha256:sha(fs.readFileSync(path.join(functionsDir,'fixture.cjs')))},null,2));
  const appSnapshot=path.join(directory,'app-source-snapshot');
  for(const part of ['apps/web/src','apps/web/public','apps/web/index.html','packages/domain/src','packages/contracts/src','content/original','content/reference']){const target=path.join(appSnapshot,part);fs.mkdirSync(path.dirname(target),{recursive:true});fs.cpSync(path.join(repo,part),target,{recursive:true});}
  fs.symlinkSync(path.join(repo,'node_modules'),path.join(appSnapshot,'node_modules'),'dir');
  const appHashes={};const walk=directory=>{for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())walk(file);else if(entry.isFile())appHashes[path.relative(appSnapshot,file)]=sha(fs.readFileSync(file));}};walk(appSnapshot);
  for(const[file,hash]of Object.entries(appHashes))if(sha(fs.readFileSync(path.join(repo,file)))!==hash)throw Error('APP_INPUT_CHANGED_DURING_COPY');
  fs.writeFileSync(path.join(directory,'app-input-manifest.json'),JSON.stringify({scope:'EXACT_COPIED_APP_SOURCE_LOCAL_ONLY',sourceHashes:appHashes},null,2));
  fs.writeFileSync(path.join(functionsDir,'baseline.json'),JSON.stringify({at:Date.now()}));
  fs.copyFileSync(path.join(repo,'firestore.rules'),path.join(directory,'firestore.rules'));
  fs.writeFileSync(path.join(directory,'firebase.json'),JSON.stringify({functions:{source:'functions'},firestore:{rules:'firestore.rules'},emulators:{auth:{host:'127.0.0.1',port:28611},functions:{host:'127.0.0.1',port:28612},firestore:{host:'127.0.0.1',port:28613,websocketPort:28617},ui:{enabled:false},hub:{host:'127.0.0.1',port:28615},logging:{host:'127.0.0.1',port:28616},singleProjectMode:true}}));
  const admin=JSON.parse(fs.readFileSync(path.join(repo,'node_modules/firebase-admin/package.json'))),sdk=JSON.parse(fs.readFileSync(path.join(repo,'node_modules/firebase-functions/package.json')));
  fs.writeFileSync(path.join(functionsDir,'package.json'),JSON.stringify({name:'owned-local-dsa-e2e',private:true,main:'index.cjs',engines:{node:'22'},dependencies:{'firebase-admin':admin.version,'firebase-functions':sdk.version}}));
  fs.writeFileSync(path.join(functionsDir,'index.cjs'),`
if(process.env.FUNCTIONS_EMULATOR!=='true'||process.env.GCLOUD_PROJECT!==${JSON.stringify(projectId)}||process.env.FIRESTORE_EMULATOR_HOST!==${JSON.stringify(host)})throw Error('DEDICATED_DEMO_ONLY');
process.env.OTEL_PROPAGATORS='tracecontext';process.env.OTEL_METRICS_EXPORTER='none';
const{initializeApp}=require('firebase-admin/app');const{Firestore}=require('@google-cloud/firestore');const{onCall,HttpsError}=require('firebase-functions/v2/https');
const{createPublishedDsaE2eFixture}=require('./fixture.cjs');initializeApp({projectId:${JSON.stringify(projectId)},credential:{getAccessToken:async()=>{throw Error('REAL_ADC_DISABLED_IN_FIXTURE')}}});
const baselineAtMs=require('./baseline.json').at;let fixture;
const get=()=>fixture??=createPublishedDsaE2eFixture(new Firestore({projectId:${JSON.stringify(projectId)},host:${JSON.stringify(host)},ssl:false}),${JSON.stringify(projectId)},Date.now,{initializeSeed:false,baselineAtMs});
// Actual app chrome probes staff access. Demo owners have no grant: preserve that denial
// through the callable protocol instead of an absent endpoint's non-CORS404 response.
exports.getStudioSession=onCall({region:'us-central1',enforceAppCheck:false},async request=>{
if(!request.auth)throw new HttpsError('unauthenticated','Sign in first.');
throw new HttpsError('permission-denied','Studio access required.');});
for(const name of ['getPublishedDsaV1','getDsaExecutionCapabilitiesV1','createDsaRunV1','createDsaSubmissionV1','getDsaExecutionJobV1','cancelDsaExecutionV1'])exports[name]=onCall({region:'us-central1',enforceAppCheck:false,timeoutSeconds:60},async request=>{
const f=await get(),result=await f.handlers[name](request);
if((name==='createDsaRunV1'||name==='createDsaSubmissionV1')&&result.kind==='FOUND'&&result.job.state==='PREPARED'){f.configureOutcome(result.job.requestId,request.data.source==='OWNED WRONG FIXTURE'?'wrong':'accepted');await f.drainOwnedJob(request.auth.uid,result.job.requestId);}
return result;});
`);
  console.log(directory);return;
 }
 assertAllocation(allocation,'published');
 if(command==='start'){
  const child=spawn(node,[path.join(repo,'node_modules/firebase-tools/lib/bin/firebase.js'),'emulators:start','--only','auth,functions,firestore','--project',projectId,'--config',path.join(allocation,'firebase.json')],{cwd:allocation,stdio:'inherit',env:{...process.env,PATH:path.dirname(node)+path.delimiter+process.env.PATH,GOOGLE_APPLICATION_CREDENTIALS:'/dev/null'}});
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));child.on('exit',code=>{process.exitCode=code??1;});return;
 }
 if(command==='seed'){
  process.env.FIRESTORE_EMULATOR_HOST=host;process.env.FUNCTIONS_EMULATOR='true';process.env.GOOGLE_APPLICATION_CREDENTIALS='/dev/null';
  const{Firestore}=require('@google-cloud/firestore'),{createPublishedDsaE2eFixture}=require(path.join(allocation,'functions/fixture.cjs'));
  const db=new Firestore({projectId,host,ssl:false});
  try{await createPublishedDsaE2eFixture(db,projectId,Date.now,{baselineAtMs:JSON.parse(fs.readFileSync(path.join(allocation,'functions/baseline.json'))).at});console.log('Owned demo fixture seeded');}finally{await db.terminate();}return;
 }
 throw Error('Use prepare, start or seed. Allocate these ports before starting; seed fresh demo once only.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
