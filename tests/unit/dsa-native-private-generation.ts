/** Fixed repository-owned author data generation only. Never accepts or evaluates learner source. */
import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createHash} from 'node:crypto';
import {parse} from 'acorn';
import {z} from 'zod/v3';
import {javascriptSlugs} from '../../content/original/js/schema';
import * as fixtures from '../../content/private/js/fixtures';
import {javascriptKits,expectedAuthorCase,type SemanticKit} from '../../content/private/js/private';
import registry from '../../functions/src/execution/native-public-programs.json';
import {publicInvocations} from '../../content/original/js/public-invocations';
import {expectedPublicInvocation} from '../../content/private/js/public-invocation-expected';

const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const modeFor=(slug:string)=>({
  'apply-transform-over-each-element-in-array':'map','filter-elements-from-array':'filter','array-reduce-transformation':'reduce',
  debounce:'debounce',throttle:'throttle',
} as Record<string,string>)[slug];
export async function generateOwnedNativePrivateData(){
  const source=stripTypeScriptTypes(readFileSync('content/private/js/private.ts','utf8'));
  const tree=parse(source,{ecmaVersion:'latest',sourceType:'module'});
  const edits:{start:number;end:number;text:string}[]=[];
  const fixtureNames:string[]=[];
  const driverHelpers=['callbackReceiver','transforms','primitiveToken','descriptorObservation','groupKey','poolSize','taskDelay','iteratorObservation'];
  const helperText:string[]=[];
  const referenceHelpers:string[]=[];
  for(const raw of tree.body){
    const node=raw as any;
    if(node.type==='ImportDeclaration'){
      if(!['zod/v3','../../original/js/schema','./fixtures'].includes(node.source.value))throw Error('UNAPPROVED_AUTHOR_IMPORT');
      if(node.source.value==='./fixtures')for(const spec of node.specifiers)fixtureNames.push(spec.local.name);
      edits.push({start:node.start,end:node.end,text:''});continue;
    }
    const declaration=node.type==='ExportNamedDeclaration'?node.declaration:node;
    if(node.type==='ExportNamedDeclaration')edits.push({start:node.start,end:declaration.start,text:''});
    if(declaration.type==='FunctionDeclaration'){
      if(declaration.id.name==='kit')edits.push({start:declaration.body.start,end:declaration.body.end,text:'{ return value; }'});
      else if(!['runOwnedAuthorCase','expectedAuthorCase'].includes(declaration.id.name)){
        const text=source.slice(declaration.start,declaration.end);referenceHelpers.push(text);
        if(driverHelpers.includes(declaration.id.name))helperText.push(text);
      }
    }
    if(declaration.type==='VariableDeclaration')for(const field of declaration.declarations){
      if(field.id.type==='Identifier'&&driverHelpers.includes(field.id.name)){
        const text=`const ${field.id.name}=${source.slice(field.init.start,field.init.end)};`;
        helperText.push(text);referenceHelpers.push(text);
      }
    }
  }
  if(helperText.length!==driverHelpers.length)throw Error('INCOMPLETE_DRIVER_HELPER_ALLOWLIST');
  let ownedText=source;for(const edit of edits.sort((a,b)=>b.start-a.start))ownedText=ownedText.slice(0,edit.start)+edit.text+ownedText.slice(edit.end);
  const argumentsOwned=fixtureNames.map(name=>{
    const value=Reflect.get(fixtures,name);if(value===undefined)throw Error('MISSING_OWNED_AUTHOR_IMPORT');return value;
  });
  // The only evaluated text is this exact source-owned author module with an import allow-list.
  // Both reference/oracle declarations remain on the generator host; only drive/helper sources enter the image.
  const rawKits=new Function('z','javascriptSlugs',...fixtureNames,ownedText+'\nreturn javascriptKits;')(z,javascriptSlugs,...argumentsOwned) as SemanticKit[];
  if(rawKits.length!==30||new Set(rawKits.map(k=>k.slug)).size!==30)throw Error('INCOMPLETE_NATIVE_PRIVATE_KITS');
  const programs:unknown[]=[],banks:unknown[]=[],ownedReferences:unknown[]=[];
  for(const raw of rawKits){
    const binding=registry.programs.find(p=>p.binding.slug===raw.slug)?.binding;
    if(!binding)throw Error('MISSING_NATIVE_PUBLIC_BINDING');
    const mode=modeFor(raw.slug),capture=mode?`const mode=${JSON.stringify(mode)};`:'';
    const driverFactory=`(()=>{"use strict";${capture}\n${helperText.join('\n')}\nreturn (${raw.drive.toString()});})()`;
    if(/\b(?:reference|oracle|node:vm)\b/.test(driverFactory))throw Error('PRIVATE_EXPECTATION_OR_REFERENCE_IN_DRIVER');
    const programHash=digest(driverFactory);
    programs.push({format:'feedcode-native-private-program-v1',binding,programHash,driverFactory});
    const original=javascriptKits.find(k=>k.slug===raw.slug)!;
    const values=[...original.scenarios,original.maximumScenario];
    const rng=fixtures.seedRandom(parseInt(digest(raw.slug).slice(0,8),16));
    for(let i=0;i<8;i++)values.push(original.random(rng));
    const cases=[];let expectedBytes=0;
    for(let i=0;i<values.length;i++){
      const input=JSON.parse(JSON.stringify(original.schema.parse(values[i])));
      const expected=await expectedAuthorCase(original,input);
      const bytes=Buffer.byteLength(fixtures.canonicalObservationJson(expected),'utf8');
      expectedBytes+=bytes;
      cases.push({caseId:`case-${String(i+1).padStart(4,'0')}`,scenario:input,expected});
    }
    if(cases.length>256||expectedBytes>60000)throw Error(`PRIVATE_SUITE_PAYLOAD_EXCESS:${raw.slug}`);
    banks.push({format:'feedcode-native-private-bank-v1',binding,programHash,expectedBytes,cases});
    // Owned references are fixtures for local/qualification testing only; never included in image or runner input.
    ownedReferences.push({slug:raw.slug,moduleFactory:`(()=>{"use strict";${capture}\n${referenceHelpers.join('\n')}\nreturn (${raw.reference.toString()});})()`,
      wrongModuleFactory:`(()=>{"use strict";${capture}\n${referenceHelpers.join('\n')}\nreturn (${raw.wrong.toString()});})()`});
  }
  return {programs,banks,ownedReferences};
}
export async function writeOwnedNativePrivateData(){
  const data=await generateOwnedNativePrivateData();
  writeFileSync('functions/src/execution/native-private-programs.generated.json',JSON.stringify({format:'feedcode-native-private-program-registry-v1',programs:data.programs},null,2)+'\n');
  writeFileSync('functions/src/execution/native-private-banks.generated.json',JSON.stringify({format:'feedcode-native-private-bank-registry-v1',banks:data.banks},null,2)+'\n');
  writeFileSync('tests/unit/dsa-native-owned-private-modules.generated.json',JSON.stringify({format:'owned-native-reference-fixtures-only-v1',modules:data.ownedReferences},null,2)+'\n');
  const publicBanks=publicInvocations.map(p=>{const {witness,...program}=p;void witness;
    return {format:'dsa-native-bank-v1',binding:p.binding,mode:'run',publicExampleOrdinal:p.ordinal,
      comparison:'native-trace-v1',comparisonRevision:'native-comparison-v1',programHash:digest(JSON.stringify(program)),
      cases:[{caseId:'case-0001',expected:expectedPublicInvocation(p)}]};});
  writeFileSync('functions/src/execution/native-public-banks.generated.json',JSON.stringify({format:'feedcode-native-public-bank-registry-v1',banks:publicBanks},null,2)+'\n');
  return data;
}
