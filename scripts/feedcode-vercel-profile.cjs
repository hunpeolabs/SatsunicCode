// Pure identity assembly. No credential access, SDK import, network or execution.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const file = relative => sha(fs.readFileSync(path.join(root, relative)));
const identity = (domain, value) => sha(domain + '\n' + JSON.stringify(value));
function buildProfile(kind, imageReference, resourceModel='cgroup-v2-learner-group', vcpus=resourceModel==='whole-vm-v1'?2:1) {
  if(!['cgroup-v2-learner-group','whole-vm-v1'].includes(resourceModel))throw Error('INVALID_RESOURCE_MODEL');
  const wholeVm=resourceModel==='whole-vm-v1';
  if(!Number.isInteger(vcpus)||(wholeVm?![2,4].includes(vcpus):vcpus!==1))throw Error('INVALID_RESOURCE_ALLOCATION');
  const version=wholeVm?(vcpus===4?'v3':'v2'):'v1',providerMemoryMb=vcpus*2048;
  if (!['json', 'native'].includes(kind)) throw Error('INVALID_PROFILE_KIND');
  if (typeof imageReference !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/.test(imageReference))
    throw Error('IMMUTABLE_IMAGE_REFERENCE_REQUIRED');
  const recipePath = `.ai-agent-kit/runtime/feedcode-vercel-${kind === 'native' ? 'native-' : ''}image-${version}/recipe.json`;
  const recipe = JSON.parse(fs.readFileSync(path.join(root, recipePath), 'utf8'));
  if(wholeVm&&(recipe.managementUser!=='ubuntu'||recipe.sudoPackage!=='1.9.13p3-1+deb12u4'||
    JSON.stringify(recipe.configInstructions)!==JSON.stringify(['USER ubuntu','WORKDIR /opt/satscode','ENV HOME=/vercel','ENV SHELL=/bin/bash'])))throw Error('RECIPE_MANAGEMENT_IDENTITY_MISMATCH');
  const script = kind === 'native' ? 'native/main.py' : 'supervisor.py';
  const expectedStart = {cmd:'/usr/local/bin/python3.13', args:['-I', `/opt/satscode/${script}`],
    cwd:'/opt/satscode', sudo:true, stdin:true, detached:true};
  if (JSON.stringify(recipe.start) !== JSON.stringify(expectedStart)) throw Error('RECIPE_START_MISMATCH');
  const assets = recipe.assets.map(asset => {
    const mapped = asset.name === 'native/public-programs.json' ? 'functions/src/execution/native-public-programs.json' :
      asset.name === 'native/private-programs.json' ? 'functions/src/execution/native-private-programs.generated.json' :
      `functions/runner/${asset.name}`;
    if (!/^[a-zA-Z0-9_./-]+$/.test(asset.name) || asset.name.includes('..') || file(mapped) !== asset.sha256)
      throw Error('RECIPE_SOURCE_DRIFT');
    return {name:asset.name, sha256:asset.sha256};
  }).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  const memoryRevision = file(`functions/runner/${wholeVm?'whole-vm-memory.py':'memory-group.py'}`);
  const memory=recipe.memoryEnforcement;
  if (memory.revision !== memoryRevision || (wholeVm ?
    memory.kind!=='whole-vm-v1'||memory.vcpus!==vcpus||memory.providerMemoryMb!==providerMemoryMb||
      memory.learnerDedicatedMemoryBytes!==null||memory.memoryVerdictAvailable!==false :
    memory.kind!=='cgroup-v2-learner-group'||memory.bytes!==536870912||memory.swapBytes!==0||memory.delegationRequired!==true))
    throw Error('RECIPE_MEMORY_MISMATCH');
  // This is the literal image entrypoint file, including final LF; START invokes
  // Python directly. The latter is separately bound in startProtocolHash.
  const entrypointBytes = `#!/bin/sh\nexec /usr/local/bin/python3.13 -I /opt/satscode/${script}\n`;
  const commandBody = {command:expectedStart.cmd,args:expectedStart.args,cwd:expectedStart.cwd,
    env:{},sudo:true,attachStdin:true};
  const resourceFields=wholeVm?{resourceModel:'whole-vm-v1',providerMemoryMb,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false}:{learnerMemoryBytes:536870912};
  const resources = {region:'sin1',vcpus,providerMemoryMiB:providerMemoryMb,...resourceFields,
    sessionTimeoutMs:60000,persistent:false,networkPolicy:'deny-all',ports:[],mounts:[],
    memoryEnforcement:recipe.memoryEnforcement};
  return {
    format:`vercel-runner-profile-${version}`,
    target:{provider:'vercel-sandbox',firebaseProject:'satsuniccode',teamId:'team_dtLGNjdUdVHnPLE22vOJlugW',projectId:'prj_4AsB83CJcDdimYUe6aqieEoOWoIt'},
    sdkVersion:'3.8.0',imageReference,imageDigest:imageReference.split('@sha256:')[1],
    entrypointHash:sha(entrypointBytes),
    harnessHash:identity('feedcode-vercel-harness-v1',{kind,assets}),
    protocolHash:identity('feedcode-vercel-output-protocol-v1',{
      runnerProtocol:file('functions/src/execution/runner-protocol.ts'),
      grader:file(`functions/src/execution/${kind === 'native' ? 'native' : 'json'}-grader.ts`)}),
    resourceProfileHash:identity('feedcode-vercel-resources-v1',resources),
    startProtocolHash:identity('feedcode-vercel-start-protocol-v1',{commandBody,
      startFence:file('functions/src/execution/vercel-start.ts'),transport:file('functions/src/execution/vercel-transport.ts')}),
    region:'sin1',vcpus,persistent:false,networkPolicy:'deny-all',ports:[],mounts:[],
    sessionTimeoutMs:60000,...resourceFields,memoryEnforcementRevision:memoryRevision,
  };
}
module.exports = {buildProfile};
if (require.main === module) {
  try { process.stdout.write(JSON.stringify(buildProfile(process.argv[2], process.argv[3], process.argv[4], process.argv[5]===undefined?undefined:Number(process.argv[5])),null,2)+'\n'); }
  catch { process.stderr.write('VERCEL_PROFILE_ASSEMBLY_FAILED\n'); process.exitCode=1; }
}
