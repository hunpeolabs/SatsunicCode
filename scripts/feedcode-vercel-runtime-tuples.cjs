// Source-owned inventory only; does not execute programs or qualify a runtime.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),relative='content/original/dsa/public-index.generated.json',
  bytes=fs.readFileSync(path.join(root,relative)),index=JSON.parse(bytes),extensions={python:'py',javascript:'mjs',typescript:'ts',java:'java'};
const tuples=index.entries.flatMap(entry=>entry.languages.map(language=>({slug:entry.slug,revision:entry.revision,
  interface:entry.interface,hashFormat:entry.hashFormat,publicArtifactHash:entry.publicArtifactHash,language,
  validSourcePath:`tests/qualification/positive-programs/${entry.interface==='js-semantics-v1'?'native-':''}${language}/${entry.slug}.${extensions[language]}`})))
  .sort((a,b)=>`${a.revision}:${a.language}`.localeCompare(`${b.revision}:${b.language}`,'en'));
if(index.entries.length!==450||tuples.length!==1740||new Set(tuples.map(t=>`${t.revision}:${t.language}`)).size!==1740||
  tuples.some(t=>!extensions[t.language]))throw Error('ADVERTISED_TUPLE_INVENTORY_MISMATCH');
const output=path.join(root,'tests/qualification/runtime-tuples.generated.json');fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify({format:'feedcode-runtime-tuples-v1',status:'INVENTORY_ONLY_NOT_RUNTIME_QUALIFICATION',
  source:{path:relative,sha256:crypto.createHash('sha256').update(bytes).digest('hex')},tuples},null,2)+'\n');
console.log(JSON.stringify({tuples:tuples.length,programsPresent:tuples.filter(t=>fs.existsSync(path.join(root,t.validSourcePath))).length,
  runtimeExecution:'NOT_RUN',output}));
