// Pure identity assembly. No credential access, SDK import, network or execution.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const file = relative => sha(fs.readFileSync(path.join(root, relative)));
const identity = (domain, value) => sha(domain + '\n' + JSON.stringify(value));
function buildProfile(kind, imageReference) {
  if (!['json', 'native'].includes(kind)) throw Error('INVALID_PROFILE_KIND');
  if (typeof imageReference !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/.test(imageReference))
    throw Error('IMMUTABLE_IMAGE_REFERENCE_REQUIRED');
  const recipePath = `.ai-agent-kit/runtime/feedcode-vercel-${kind === 'native' ? 'native-' : ''}image-v1/recipe.json`;
  const recipe = JSON.parse(fs.readFileSync(path.join(root, recipePath), 'utf8'));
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
  const memoryRevision = file('functions/runner/memory-group.py');
  if (recipe.memoryEnforcement.revision !== memoryRevision || recipe.memoryEnforcement.bytes !== 536870912)
    throw Error('RECIPE_MEMORY_MISMATCH');
  // This is the literal image entrypoint file, including final LF; START invokes
  // Python directly. The latter is separately bound in startProtocolHash.
  const entrypointBytes = `#!/bin/sh\nexec /usr/local/bin/python3.13 -I /opt/satscode/${script}\n`;
  const commandBody = {command:expectedStart.cmd,args:expectedStart.args,cwd:expectedStart.cwd,
    env:{},sudo:true,attachStdin:true};
  const resources = {region:'sin1',vcpus:1,providerMemoryMiB:2048,learnerMemoryBytes:536870912,
    sessionTimeoutMs:60000,persistent:false,networkPolicy:'deny-all',ports:[],mounts:[],
    memoryEnforcement:recipe.memoryEnforcement};
  return {
    format:'vercel-runner-profile-v1',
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
    region:'sin1',vcpus:1,persistent:false,networkPolicy:'deny-all',ports:[],mounts:[],
    sessionTimeoutMs:60000,learnerMemoryBytes:536870912,memoryEnforcementRevision:memoryRevision,
  };
}
module.exports = {buildProfile};
if (require.main === module) {
  try { process.stdout.write(JSON.stringify(buildProfile(process.argv[2], process.argv[3]),null,2)+'\n'); }
  catch { process.stderr.write('VERCEL_PROFILE_ASSEMBLY_FAILED\n'); process.exitCode=1; }
}
