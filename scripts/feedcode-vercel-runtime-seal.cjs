// CI post-compile data generation only. No credentials, SDK, provider or deploy.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?
  Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
function generate(root,compatibleImplementationRevisions=[]){
  root=fs.realpathSync(root);
  if(!Array.isArray(compatibleImplementationRevisions)||compatibleImplementationRevisions.length>16||
    compatibleImplementationRevisions.some(x=>typeof x!=='string'||!/^[a-f0-9]{64}$/.test(x)))throw Error('INVALID_COMPATIBILITY_REVISIONS');
  const files={};
  function walk(relative){for(const name of fs.readdirSync(path.join(root,relative)).sort()){
    const rel=path.join(relative,name).split(path.sep).join('/'),full=path.join(root,rel),stat=fs.lstatSync(full);
    if(stat.isSymbolicLink())throw Error('COMPILED_SYMLINK_FORBIDDEN');
    if(stat.isDirectory())walk(rel);
    else if(stat.isFile()&&/\.(js|json)$/.test(name)&&rel!=='functions/src/dsa-runtime-source-seal.json')files[rel]=sha(fs.readFileSync(full));
  }}
  walk('');
  if(Object.keys(files).length<20||Object.keys(files).length>8192)throw Error('COMPILED_SOURCE_SET_INVALID');
  for(const required of ['dsa-callables.js','dsa-runtime.js','dsa-runtime-workers.js','dsa-runtime-source.js','dsa-runtime-credential.js'])
    if(!files['functions/src/'+required])throw Error('COMPILED_RUNTIME_MISSING');
  const seal={format:'feedcode-runtime-source-seal-v1',files,compatibleImplementationRevisions:[...new Set(compatibleImplementationRevisions)].sort()};
  const output=path.join(root,'functions/src/dsa-runtime-source-seal.json');
  fs.writeFileSync(output,JSON.stringify(seal,null,2)+'\n');
  return {implementationRevision:sha(JSON.stringify(canonical(seal))),files:Object.keys(files).length,
    compatibleImplementationRevisions:seal.compatibleImplementationRevisions,output};
}
module.exports={generate};
if(require.main===module){try{
  if(!process.argv[2])throw Error('COMPILED_ROOT_REQUIRED');
  const compatible=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):[];
  console.log(JSON.stringify(generate(process.argv[2],compatible)));
}catch{console.error('RUNTIME_SOURCE_SEAL_FAILED');process.exitCode=1;}}
