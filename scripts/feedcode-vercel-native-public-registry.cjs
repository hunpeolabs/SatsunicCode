// Generate source-owned public data only. Never load learner or private reference source.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {stripTypeScriptTypes} = require('node:module');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
async function main() {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'feedcode-native-data-'));
  try {
    for(const name of ['public-invocation-schema','public-invocations']) {
      const source=fs.readFileSync(path.join(root,`content/original/js/${name}.ts`),'utf8');
      const compiled=stripTypeScriptTypes(source).replaceAll('"./public-invocation-schema"','"./public-invocation-schema.mjs"');
      fs.writeFileSync(path.join(directory,name+'.mjs'),compiled);
    }
    const owned=await import(pathToFileURL(path.join(directory,'public-invocations.mjs')).href);
    const programs=owned.publicInvocations.map(p=>{
      const {witness,...program}=p;
      if(!witness)throw Error('MISSING_PUBLIC_WITNESS');
      return program;
    });
    if(programs.length!==90||new Set(programs.map(p=>p.caseId)).size!==90)throw Error('INCOMPLETE_REGISTRY');
    fs.writeFileSync(path.join(root,'functions/src/execution/native-public-programs.json'),
      JSON.stringify({format:'feedcode-native-public-registry-v1',programs},null,2)+'\n');
    console.log('Generated 90 public input programs; witnesses excluded; no learner execution.');
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
