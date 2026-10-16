// Pure local native image preparation. No Vercel import, credentials, paid build or learner execution.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const resourceArgs=process.argv.slice(2);
if(resourceArgs.length>1||resourceArgs.some(arg=>!['--whole-vm-4gb','--whole-vm-8gb'].includes(arg)))throw Error('INVALID_RECIPE_ARGUMENT');
const performanceVm=resourceArgs.includes('--whole-vm-8gb'),wholeVm=resourceArgs.length===1,
  version=performanceVm?'v3':wholeVm?'v2':'v1';
const base=JSON.parse(fs.readFileSync(path.join(root,`.ai-agent-kit/runtime/feedcode-vercel-image-${version}/recipe.json`),'utf8'));
const pin=JSON.parse(fs.readFileSync(path.join(root,'functions/runner/native/runtime-pin.json'),'utf8'));
if(pin.architecture!=='linux/amd64'||pin.sandboxRequired!==true||!/^\d+\.\d+\.\d+\.\d+-\d+~deb12u\d+$/.test(pin.chromiumPackage))throw Error('INVALID_NATIVE_RUNTIME_PIN');
const names=['native/main.py','native/cdp.py','native/request.py','native/observer.js','native/private-observer.js','native/parse-source.mjs','native/runtime-pin.json'];
const assets=names.map(name=>{const raw=fs.readFileSync(path.join(root,'functions/runner',name));return {name,sha256:crypto.createHash('sha256').update(raw).digest('hex'),base64:raw.toString('base64')};});
const programs=fs.readFileSync(path.join(root,'functions/src/execution/native-public-programs.json'));
assets.push({name:'native/public-programs.json',sha256:crypto.createHash('sha256').update(programs).digest('hex'),base64:programs.toString('base64')});
const privatePrograms=fs.readFileSync(path.join(root,'functions/src/execution/native-private-programs.generated.json'));
const privateRegistry=JSON.parse(privatePrograms);
if(privateRegistry.programs.length!==30||/"(?:expected|reference|oracle)"\s*:/.test(privatePrograms.toString('utf8')))throw Error('INVALID_PRIVATE_INPUT_REGISTRY');
assets.push({name:'native/private-programs.json',sha256:crypto.createHash('sha256').update(privatePrograms).digest('hex'),base64:privatePrograms.toString('base64')});
const python=source=>`RUN /usr/local/bin/python3.13 -I -c 'import base64;exec(base64.b64decode("${Buffer.from(source).toString('base64')}"))'`;
const manifest=`import hashlib,json,pathlib; root=pathlib.Path('/opt/satscode'); p=root/'runtime-manifest.json'; m=json.loads(p.read_text()); sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest(); m['assets']={str(p.relative_to(root)):sha(p) for p in root.rglob('*') if p.is_file() and p.name!='runtime-manifest.json'}; m['native']={'format':'feedcode-native-browser-v1','browser':'/usr/lib/chromium/chromium','browserSha256':sha('/usr/lib/chromium/chromium'),'sandboxSha256':sha('/usr/lib/chromium/chrome-sandbox'),'product':'Chrome/${pin.chromiumPackage.split('-')[0]}','package':'${pin.chromiumPackage}','sandboxRequired':True}; p.write_text(json.dumps(m,sort_keys=True))`;
const hashFile=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const nativeProfile={
  observerHash:crypto.createHash('sha256').update(JSON.stringify({publicObserver:hashFile('functions/runner/native/observer.js'),privateObserver:hashFile('functions/runner/native/private-observer.js'),privatePrograms:crypto.createHash('sha256').update(privatePrograms).digest('hex')})).digest('hex'),
  clockHash:crypto.createHash('sha256').update('native-microtask-virtual-timer-v1:'+hashFile('functions/runner/native/observer.js')+':'+hashFile('functions/runner/native/private-observer.js')).digest('hex'),
  schemaHash:crypto.createHash('sha256').update(hashFile('functions/runner/native/request.py')+':'+hashFile('functions/src/execution/native-grader.ts')+':'+hashFile('functions/src/execution/runner-protocol.ts')).digest('hex'),
};
const nativeCommands=[
  // Apt validates signed Debian repository metadata; TLS transport and exact browser packages are retained.
  "RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources",
  `RUN apt-get update && apt-get install -y --no-install-recommends chromium=${pin.chromiumPackage} chromium-common=${pin.chromiumPackage} chromium-sandbox=${pin.chromiumPackage} && rm -rf /var/lib/apt/lists/*`,
  'COPY native-assets/ /opt/satscode/',
  'RUN chmod -R go-w /opt/satscode/native && /usr/lib/chromium/chromium --version',
  'RUN printf "#!/bin/sh\\nexec /usr/local/bin/python3.13 -I /opt/satscode/native/main.py\\n" > /opt/satscode/entrypoint && chmod0555 /opt/satscode/entrypoint'.replace('chmod0555','chmod 0555'),
  python(manifest),
  python(`import json,pathlib; p=pathlib.Path('/opt/satscode/runtime-manifest.json'); m=json.loads(p.read_text()); m['native']['profile']=${JSON.stringify(nativeProfile)}; p.write_text(json.dumps(m,sort_keys=True))`),
];
const recipe={format:`feedcode-vercel-native-image-recipe-${version}`,status:'PREPARED_NOT_BUILT_NOT_QUALIFIED',platform:base.platform,
  baseImage:base.baseImage,importedImages:base.importedImages,chromiumPin:pin,nativeProfile,
  assets:[...base.assets,...assets.map(({name,sha256})=>({name,sha256}))],commands:[...base.commands,...nativeCommands],
  entrypoint:['/opt/satscode/entrypoint'],
  start:{cmd:'/usr/local/bin/python3.13',args:['-I','/opt/satscode/native/main.py'],cwd:'/opt/satscode',sudo:true,stdin:true,detached:true},
  memoryEnforcement:base.memoryEnforcement,
  ...(base.configInstructions?{configInstructions:base.configInstructions,managementUser:base.managementUser,sudoPackage:base.sudoPackage}:{}),
  gates:{vcrImageReady:'NOT_RUN',nativeMemoryEnforcement:'IMPLEMENTED_NOT_QUALIFIED',exactProviderQualification:'NOT_RUN'},paidBuilds:0};
const out=path.join(root,`.ai-agent-kit/runtime/feedcode-vercel-native-image-${version}`);fs.mkdirSync(out,{recursive:true});
for(const asset of assets){const target=path.join(out,'native-assets',asset.name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,Buffer.from(asset.base64,'base64'));}
fs.writeFileSync(path.join(out,'recipe.json'),JSON.stringify(recipe,null,2)+'\n');
fs.writeFileSync(path.join(out,'Dockerfile'),`FROM ${recipe.baseImage}\n${[...recipe.commands,...(recipe.configInstructions||[])].join('\n')}\n`);
console.log(JSON.stringify({status:recipe.status,assets:recipe.assets.length,chromium:pin.chromiumPackage,recipeSha256:crypto.createHash('sha256').update(JSON.stringify(recipe)).digest('hex'),paidBuilds:0}));
