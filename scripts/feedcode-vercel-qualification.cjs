// Explicit operator entry. Default mode reads no credentials, creates no SDK
// client or budget hold, and runs no paid job. No production DSA grant is issued.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),execute=process.argv.includes('--execute-paid');
if(!execute){console.log(JSON.stringify({status:'PREPARED_NOT_RUN',entry:'--execute-paid --packet <reviewed-private-packet> --credential-evidence <reviewed-scope-evidence> --source-seal <reviewed-source-seal>',
  paidCalls:0,qualification:'NOT_RUN',requiredEnvironment:['FEEDCODE_VERCEL_ACCESS_TOKEN (explicit non-JWT PAT or OAuth access token, never refresh token)',
    'FEEDCODE_VERCEL_TOKEN_EXPIRES_AT_MS','FEEDCODE_OPERATOR_QUALIFICATION_APPROVED=true',
    'GOOGLE_APPLICATION_CREDENTIALS or already-authenticated ADC for satsuniccode',
    'FEEDCODE_VERCEL_SDK_CANDIDATE (optional exact3.8.0 candidate directory)']}));process.exit(0);}
const journal={format:'feedcode-qualification-attempt-v1',attemptId:crypto.randomUUID(),recordedAt:new Date().toISOString(),
  stage:'EVIDENCE_PRECHECK',status:'IN_PROGRESS',qualification:'NOT_ESTABLISHED',credentialValuesWritten:false};
let journalFile,resultFile;
function writeAtomic(file,value){
  const temporary=file+'.pending-'+crypto.randomUUID();
  try{fs.writeFileSync(temporary,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(temporary,file);}
  finally{fs.rmSync(temporary,{force:true});}
}
function stage(value){journal.stage=value;journal.updatedAt=new Date().toISOString();writeAtomic(journalFile,journal);}
const safeFailures=new Set(['QUALIFICATION_OPERATOR_CONTEXT_REQUIRED','QUALIFICATION_EXPLICIT_CREDENTIAL_REQUIRED','QUALIFICATION_PACKET_REQUIRED',
  'QUALIFICATION_PACKET_INVALID','QUALIFICATION_SOURCE_SEAL_REQUIRED','QUALIFICATION_SOURCE_SEAL_INVALID','QUALIFICATION_SOURCE_DRIFT',
  'QUALIFICATION_SOURCE_INPUT_UNSEALED','QUALIFICATION_SOURCE_SEAL_MISMATCH','QUALIFICATION_TARGET_MISMATCH',
  'QUALIFICATION_CREDENTIAL_EVIDENCE_REQUIRED','QUALIFICATION_CREDENTIAL_EVIDENCE_MISMATCH','QUALIFICATION_CREDENTIAL_EVIDENCE_STALE',
  'QUALIFICATION_CREDENTIAL_SCOPE_DENIED','QUALIFICATION_CREDENTIAL_SCOPE_INVALID','QUALIFICATION_CREDENTIAL_SCOPE_MISMATCH',
  'QUALIFICATION_SDK_PIN_MISMATCH','QUALIFICATION_BUDGET_REVISION_MISMATCH','QUALIFICATION_EVIDENCE_ALREADY_EXISTS']);
async function main(){
  // Prove evidence storage exists and is writable BEFORE any credential/budget/
  // provider operation. An isolated checkout need not contain a docs directory.
  const evidenceDirectory=path.join(root,'docs/evidence/vercel-firebase-dsa-release-v1');
  fs.mkdirSync(evidenceDirectory,{recursive:true,mode:0o700});
  journalFile=path.join(evidenceDirectory,`operator-attempt-${journal.attemptId}.json`);
  fs.writeFileSync(journalFile,JSON.stringify(journal,null,2)+'\n',{flag:'wx',mode:0o600});
  stage('OPERATOR_CONTEXT');
  if(process.versions.node.split('.')[0]!=='22'||process.env.FIRESTORE_EMULATOR_HOST||process.env.FUNCTIONS_EMULATOR||
    process.env.FEEDCODE_OPERATOR_QUALIFICATION_APPROVED!=='true')throw Error('QUALIFICATION_OPERATOR_CONTEXT_REQUIRED');
  const at=Date.now(),token=process.env.FEEDCODE_VERCEL_ACCESS_TOKEN,expiry=Number(process.env.FEEDCODE_VERCEL_TOKEN_EXPIRES_AT_MS);
  if(!token||token.split('.').length===3||!Number.isSafeInteger(expiry)||expiry<=at+120000)throw Error('QUALIFICATION_EXPLICIT_CREDENTIAL_REQUIRED');
  const index=process.argv.indexOf('--packet'),packetPath=index<0?undefined:process.argv[index+1];
  if(!packetPath)throw Error('QUALIFICATION_PACKET_REQUIRED');
  const bytes=fs.readFileSync(packetPath);if(bytes.length>65536)throw Error('QUALIFICATION_PACKET_INVALID');
  stage('SOURCE_SEAL');
  const sealIndex=process.argv.indexOf('--source-seal'),sealPath=sealIndex<0?undefined:process.argv[sealIndex+1];
  if(!sealPath)throw Error('QUALIFICATION_SOURCE_SEAL_REQUIRED');
  const sealBytes=fs.readFileSync(sealPath);if(sealBytes.length>262144)throw Error('QUALIFICATION_SOURCE_SEAL_INVALID');
  const seal=JSON.parse(sealBytes);
  if(seal.format!=='feedcode-backend-source-seal-v1'||!seal.files||Object.keys(seal.files).length<20)throw Error('QUALIFICATION_SOURCE_SEAL_INVALID');
  const verifySource=()=>{for(const [relative,expected]of Object.entries(seal.files)){
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)||relative.split('/').includes('..')||!/^([a-f0-9]{64})$/.test(expected)||
      crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==expected)throw Error('QUALIFICATION_SOURCE_DRIFT');
  }};
  verifySource();
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'feedcode-qualification-entry-'));
  let app;
  try{
    stage('BUNDLE');
    const bundle=path.join(temporary,'entry.cjs');
    fs.symlinkSync(path.join(root,'node_modules'),path.join(temporary,'node_modules'),'dir');
    const inputs=new Set(),{build}=await import('vite');
    await build({root,configFile:false,logLevel:'silent',plugins:[{name:'qualification-sealed-source',enforce:'pre',load(id){
      const file=id.split('?')[0];if(file.startsWith(root+path.sep)&&!file.includes('/node_modules/')&&fs.existsSync(file)&&fs.statSync(file).isFile())
        inputs.add(path.relative(root,file).split(path.sep).join('/'));return null;
    }}],build:{outDir:temporary,emptyOutDir:false,minify:false,target:'node22',lib:{entry:path.join(root,'functions/src/execution/vercel-qualification-entry.ts'),
      formats:['cjs'],fileName:()=> 'entry.cjs'},rolldownOptions:{external:id=>!id.startsWith('.')&&!id.startsWith('/')}}});
    verifySource();
    for(const relative of inputs)if(!Object.hasOwn(seal.files,relative))throw Error('QUALIFICATION_SOURCE_INPUT_UNSEALED');
    const entry=require(bundle),rawPacket=JSON.parse(bytes),isFixture=rawPacket?.format==='feedcode-vercel-qualification-fixture-run-v1',
      packet=(isFixture?entry.qualificationFixtureRunPacketSchema:entry.qualificationRunPacketSchema).parse(rawPacket);
    if(isFixture){journal.fixtureId=packet.fixtureId;journal.fixtureVersion=packet.fixtureVersion;journal.fixtureHash=packet.expectedFixtureHash;}
    journal.reservationId=packet.id;journal.packetSha256=crypto.createHash('sha256').update(bytes).digest('hex');
    journal.sourceSealHash=packet.sourceSealHash;
    const requestedResultFile=path.join(evidenceDirectory,`operator-${isFixture?'fixture':'smoke'}-${packet.id}.json`);
    // Never overwrite a prior result or rerun a reservation under its filename.
    try{fs.writeFileSync(requestedResultFile,JSON.stringify({...journal,status:'VALIDATING_BEFORE_PAID_IO'},null,2)+'\n',{flag:'wx',mode:0o600});}
    catch(error){if(error?.code==='EEXIST')throw Error('QUALIFICATION_EVIDENCE_ALREADY_EXISTS');throw error;}
    resultFile=requestedResultFile;
    stage('PACKET_VALIDATION');
    if(crypto.createHash('sha256').update(sealBytes).digest('hex')!==packet.sourceSealHash)throw Error('QUALIFICATION_SOURCE_SEAL_MISMATCH');
    if(packet.profile.target.firebaseProject!=='satsuniccode'||packet.profile.target.teamId!=='team_dtLGNjdUdVHnPLE22vOJlugW'||
      packet.profile.target.projectId!=='prj_4AsB83CJcDdimYUe6aqieEoOWoIt'||packet.profile.region!=='sin1')throw Error('QUALIFICATION_TARGET_MISMATCH');
    const scopeIndex=process.argv.indexOf('--credential-evidence'),scopePath=scopeIndex<0?undefined:process.argv[scopeIndex+1];
    if(!scopePath)throw Error('QUALIFICATION_CREDENTIAL_EVIDENCE_REQUIRED');
    const scopeBytes=fs.readFileSync(scopePath);if(scopeBytes.length>4096||crypto.createHash('sha256').update(scopeBytes).digest('hex')!==packet.credentialScopeEvidenceHash)
      throw Error('QUALIFICATION_CREDENTIAL_EVIDENCE_MISMATCH');
    const scope=JSON.parse(scopeBytes),target=packet.profile.target;
    stage('CREDENTIAL_EVIDENCE');
    if(scope.format!=='feedcode-vercel-credential-scope-v1'||!['EXPLICIT_NON_JWT_PAT','EXPLICIT_NON_JWT_OAUTH_ACCESS_TOKEN'].includes(scope.tokenMode)||
      !/^[a-f0-9]{64}$/.test(scope.tokenSha256)||crypto.createHash('sha256').update(token).digest('hex')!==scope.tokenSha256||
      scope.teamId!==target.teamId||scope.projectId!==target.projectId||scope.status!=='VERIFIED'||
      !Number.isSafeInteger(scope.verifiedAtMs)||!Number.isSafeInteger(scope.expiresAtMs)||scope.verifiedAtMs>Date.now()||
      scope.expiresAtMs<=Date.now()||scope.expiresAtMs-scope.verifiedAtMs>900000)throw Error('QUALIFICATION_CREDENTIAL_EVIDENCE_STALE');
    // Read-only live authorization of THIS runtime token, before any paid SDK call.
    stage('CREDENTIAL_SCOPE_READ');
    const check=await fetch(`https://api.vercel.com/v9/projects/${target.projectId}?teamId=${target.teamId}`,{
      headers:{Authorization:`Bearer ${token}`},redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!check.ok)throw Error('QUALIFICATION_CREDENTIAL_SCOPE_DENIED');
    const reader=check.body?.getReader();let size=0;const parts=[];
    if(!reader)throw Error('QUALIFICATION_CREDENTIAL_SCOPE_INVALID');
    try{for(;;){const item=await reader.read();if(item.done)break;size+=item.value.byteLength;
      if(size>65536)throw Error('QUALIFICATION_CREDENTIAL_SCOPE_INVALID');parts.push(item.value);}}
    finally{void reader.cancel().catch(()=>{});}
    const project=JSON.parse(Buffer.concat(parts).toString('utf8'));
    if(project.id!==target.projectId||project.accountId!==target.teamId||project.sandbox?.region!==packet.profile.region)
      throw Error('QUALIFICATION_CREDENTIAL_SCOPE_MISMATCH');
    const candidate=process.env.FEEDCODE_VERCEL_SDK_CANDIDATE||path.join(root,'functions/node_modules/@vercel/sandbox'),
      sdk=await entry.loadPinnedVercelSdk(candidate);
    if(sdk.sourcePinHash!==packet.expectedSdkPinHash)throw Error('QUALIFICATION_SDK_PIN_MISMATCH');
    const admin=require('firebase-admin/app');
    stage('BUDGET_AUTHORITY_READ');
    app=admin.initializeApp({projectId:'satsuniccode'},'feedcode-qualification-'+crypto.randomUUID());
    const db=require('firebase-admin/firestore').getFirestore(app),authority=(await db.doc('executionBudgetAuthority/runner-main').get()).data();
    if(authority?.revision!==packet.budgetAuthorityRevision)throw Error('QUALIFICATION_BUDGET_REVISION_MISMATCH');
    const budget=entry.createVercelQualificationBudget(db,packet.profile.target,Date.now,packet.budgetAuthorityRevision),
      common={sdk,token,network:globalThis.fetch,budget,onStage:value=>stage((isFixture?'FIXTURE_':'SMOKE_')+value)},
      result=isFixture?await entry.runVercelQualificationFixture({...common,packet}):await entry.runVercelQualificationSmoke({...common,profile:packet.profile,id:packet.id,
        amountMicroUsd:packet.amountMicroUsd,case:packet.case});
    const evidence={recordedAt:new Date().toISOString(),packetSha256:crypto.createHash('sha256').update(bytes).digest('hex'),result,
      providerMode:'ACTUAL_VERIFIED_SCOPE_SDK_CALLS',credentialValuesWritten:false};
    journal.result=result;journal.status=result.passed?(isFixture?'FIXTURE_PASSED_NOT_FULL_QUALIFICATION':'SMOKE_PASSED_NOT_FULL_QUALIFICATION'):(isFixture?'FIXTURE_FAILED':'SMOKE_FAILED');
    writeAtomic(resultFile,evidence);stage('COMPLETE');
    console.log(JSON.stringify({status:journal.status,evidenceFile:resultFile,journalFile,
      totalMs:result.totalMs,totalSeconds:result.totalSeconds,cleanup:result.cleanup,money:result.money}));
    process.exitCode=result.passed?0:2;
  }finally{
    if(app)await require('firebase-admin/app').deleteApp(app);
    fs.rmSync(temporary,{recursive:true,force:true});
  }
}
main().catch(error=>{
  journal.status='BLOCKED_OR_UNCERTAIN';journal.failureCode=safeFailures.has(error?.message)?error.message:'QUALIFICATION_BLOCKED_OR_UNCERTAIN';
  journal.updatedAt=new Date().toISOString();
  try{if(journalFile)writeAtomic(journalFile,journal);if(resultFile)writeAtomic(resultFile,journal);}catch{/* Never retry paid IO because evidence storage failed. */}
  console.error(JSON.stringify({status:'QUALIFICATION_BLOCKED_OR_UNCERTAIN_NO_BLIND_RETRY',stage:journal.stage,
    failureCode:journal.failureCode,...(journalFile?{journalFile}:{}),...(resultFile?{evidenceFile:resultFile}:{})}));process.exitCode=2;
});
