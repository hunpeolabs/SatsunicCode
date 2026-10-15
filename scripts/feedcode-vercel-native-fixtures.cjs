// Generate owned program text only. Never evaluate a program on the host.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{parse}=require('acorn');
const root=path.resolve(__dirname,'..'),input='tests/unit/dsa-native-owned-fixtures.ts',text=fs.readFileSync(path.join(root,input),'utf8'),
  start=text.indexOf('= {')+2;
if(start<2)throw Error('OWNED_NATIVE_DATA_MISSING');
const expression=parse('('+text.slice(start).replace(/;\s*$/,'')+')',{ecmaVersion:'latest'}).body[0].expression;
if(expression.type!=='ObjectExpression')throw Error('OWNED_NATIVE_DATA_INVALID');
const modules=new Map(expression.properties.map(p=>{
  if(p.type!=='Property'||p.computed||p.value.type!=='Literal'||typeof p.value.value!=='string'||p.key.type!=='Literal'||
    typeof p.key.value!=='string')throw Error('OWNED_NATIVE_DATA_INVALID');return [p.key.value,p.value.value];}));
if(modules.size!==30)throw Error('OWNED_NATIVE_DATA_INCOMPLETE');
const files={};
for(const [slug,source]of modules)for(const language of ['javascript','typescript']){
  if(!/^[a-z0-9-]+$/.test(slug))throw Error('INVALID_OWNED_SLUG');
  const relative=`tests/qualification/positive-programs/native-${language}/${slug}.${language==='typescript'?'ts':'mjs'}`,
    full=path.join(root,relative),raw=(language==='typescript'?'// @ts-nocheck -- owned executable fixture; target runtime strips types.\nconst owned: unknown = ':'const owned = ')+source+';\nexport default owned;\n';
  fs.mkdirSync(path.dirname(full),{recursive:true});fs.writeFileSync(full,raw);
  files[relative]=crypto.createHash('sha256').update(raw).digest('hex');
}
const output=path.join(root,'tests/qualification/native-fixtures.generated.json');
fs.writeFileSync(output,JSON.stringify({format:'feedcode-owned-native-fixtures-v1',status:'SOURCE_ONLY_NOT_EXECUTED',
  source:{path:input,sha256:crypto.createHash('sha256').update(text).digest('hex')},files},null,2)+'\n');
console.log(JSON.stringify({programs:Object.keys(files).length,status:'SOURCE_ONLY_NOT_EXECUTED'}));
