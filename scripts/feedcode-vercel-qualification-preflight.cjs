// Read-only local source/packet inspection. No credential reader, SDK import,
// network, paid runner, ledger write or qualification claim.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),sha=raw=>crypto.createHash('sha256').update(raw).digest('hex');
const target={provider:'vercel-sandbox',firebaseProject:'satsuniccode',teamId:'team_dtLGNjdUdVHnPLE22vOJlugW',projectId:'prj_4AsB83CJcDdimYUe6aqieEoOWoIt'};
const report={format:'feedcode-vercel-qualification-preflight-v1',status:'NOT_READY',target,region:'sin1',
  operatorBudget:{combinedLimitMicroUsd:100000000,qualificationLimitMicroUsd:10000000},
  sourceRecipes:{},blockers:[],paidCalls:0,qualification:'NOT_RUN',authority:'NOT_GRANTED_BY_PREFLIGHT'};
report.nonimplementedPorts=['AUTHORITATIVE_FINAL_BILLING_PORT','PRODUCTION_RUNTIME_ACTIVATION'];
report.releaseBlockers=[...report.nonimplementedPorts,'FULL_DSA_SECURITY_PERFORMANCE_QUALIFICATION_NOT_RUN','AUTHENTICATED_PRODUCTION_ACCEPTANCE_NOT_RUN'];
for(const kind of ['base','native']){
  const name=kind==='base'?'feedcode-vercel-image-v1':'feedcode-vercel-native-image-v1',file=path.join(root,'.ai-agent-kit/runtime',name,'recipe.json');
  try{
    const bytes=fs.readFileSync(file),recipe=JSON.parse(bytes);
    if(recipe.platform!=='linux/amd64'||recipe.status!=='PREPARED_NOT_BUILT_NOT_QUALIFIED'||!Array.isArray(recipe.assets))throw Error('INVALID_RECIPE');
    for(const asset of recipe.assets){
      if(!/^[a-zA-Z0-9._/-]+$/.test(asset.name)||asset.name.includes('..'))throw Error('INVALID_ASSET');
      // Generated program assets have separate sealed generation ownership.
      const generated={'native/public-programs.json':'functions/src/execution/native-public-programs.json',
        'native/private-programs.json':'functions/src/execution/native-private-programs.generated.json'},
        actual=path.join(root,generated[asset.name]||'functions/runner/'+asset.name);
      if(!fs.existsSync(actual)||sha(fs.readFileSync(actual))!==asset.sha256)throw Error('SOURCE_DRIFT');
    }
    if(recipe.memoryEnforcement?.kind!=='cgroup-v2-learner-group'||recipe.memoryEnforcement.bytes!==536870912||recipe.memoryEnforcement.swapBytes!==0)
      throw Error('MEMORY_PROFILE_MISSING');
    report.sourceRecipes[kind]={sha256:sha(bytes),assets:recipe.assets.length,start:recipe.start,memoryEnforcement:recipe.memoryEnforcement};
  }catch{report.blockers.push(kind.toUpperCase()+'_RECIPE_MISSING_INVALID_OR_STALE');}
}
const packetArg=process.argv.indexOf('--packet'),packetPath=packetArg<0?undefined:process.argv[packetArg+1];
if(!packetPath)report.blockers.push('REVIEWED_CANDIDATE_PACKET_MISSING');
else{
  try{
    const bytes=fs.readFileSync(packetPath);if(bytes.length>262144)throw Error('OVERSIZE');
    const packet=JSON.parse(bytes);
    // Never echo a caller packet, which could accidentally contain credentials.
    if(packet.format!=='feedcode-vercel-qualification-candidate-v1'||!packet.target||Object.keys(packet.target).length!==Object.keys(target).length||
      Object.keys(target).some(key=>packet.target[key]!==target[key])||packet.region!=='sin1')throw Error('TARGET');
    report.candidatePacketSha256=sha(bytes);
    for(const gate of ['immutableBaseImage','immutableNativeImage','sdkSourcePin','credentialScope','combinedFinancialAuthority',
      'qualificationLedgerInitialized','durableQualificationEntry'])if(packet.gates?.[gate]!=='VERIFIED')report.blockers.push(gate.toUpperCase()+'_NOT_VERIFIED');
    for(const gate of ['learnerCgroupDelegation','rootProtectedFileRead','nativeBrowserSandbox','fullDsaQualification','authenticatedProductionAcceptance'])
      if(packet.gates?.[gate]!=='VERIFIED')report.blockers.push(gate.toUpperCase()+'_NOT_RUN');
  }catch{report.blockers.push('CANDIDATE_PACKET_INVALID');}
}
report.status=report.blockers.length?'NOT_READY':'PREREQUISITES_CLAIMED_REQUIRES_LIVE_REVALIDATION';
console.log(JSON.stringify(report));
process.exitCode=report.blockers.length?2:0;
