/** Fixed owned incorrect algorithms only. No hostile exploit, learner source or provider execution. */
import {test,expect,type CDPSession} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {stripTypeScriptTypes} from 'node:module';
import programs from '../../functions/src/execution/native-private-programs.generated.json' with {type:'json'};
import banks from '../../functions/src/execution/native-private-banks.generated.json' with {type:'json'};
import modules from '../unit/dsa-native-owned-private-modules.generated.json' with {type:'json'};
const source=readFileSync(fileURLToPath(new URL('../../functions/runner/native/private-observer.js',import.meta.url)),'utf8');
const canonical=(value:unknown):string=>JSON.stringify((function normalize(v:unknown):unknown{
  return Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,normalize(Reflect.get(v,k))])):v;
})(value));
test.describe.configure({mode:'serial'});test.use({serviceWorkers:'block'});
async function call(cdp:CDPSession,id:string,body:string,args:{objectId?:string;value?:unknown}[]=[],byValue=true){
  const r=await cdp.send('Runtime.callFunctionOn',{objectId:id,functionDeclaration:body,arguments:args,returnByValue:byValue});
  expect(r.exceptionDetails).toBeUndefined();return r.result;
}
for(const language of ['javascript','typescript'])for(const bank of banks.banks)test(`reject owned incorrect ${language}/${bank.binding.slug}`,async({context})=>{
  let caught=false;
  for(const row of bank.cases){
    const page=await context.newPage();await page.route('**/*',route=>route.abort());await page.goto('about:blank');
    try {
      const cdp=await context.newCDPSession(page),program=programs.programs.find(p=>p.binding.slug===bank.binding.slug)!;
      const init=await cdp.send('Runtime.evaluate',{expression:`(${source})(${JSON.stringify(program)})`,returnByValue:false});expect(init.exceptionDetails).toBeUndefined();
      const id=init.result.objectId!,owned=modules.modules.find(p=>p.slug===bank.binding.slug)!;
      const env=`{clock:{get now(){return Date.now()},setTimeout:(f,ms)=>setTimeout(f,ms),clearTimeout:id=>clearTimeout(id)},realm:{Array,Function,Object,Number,String,Boolean,TypeError,Date,makeArray:()=>[],makeFunction:()=>function(){'use strict';return {receiver:this,args:Array.from(arguments)}},makeSumFunction:()=>((a,b)=>a+b)}}`;
      let expression=`(()=>{'use strict';const env=${env};return (${owned.wrongModuleFactory})(env);})()`;
      if(language==='typescript')expression=stripTypeScriptTypes(`const owned:unknown=${expression};owned`);
      const loaded=await cdp.send('Runtime.evaluate',{expression,returnByValue:false});expect(loaded.exceptionDetails).toBeUndefined();
      await call(cdp,id,'function(exports,scenario){this.start(exports,scenario);}',[{objectId:loaded.result.objectId},{value:row.scenario}]);
      for(let polls=0;polls<2048;polls++){
        const state=(await call(cdp,id,'function(){return this.state();}')).value;
        if(state.faulted){caught=true;break;}
        if(state.brandExpected){const value=await call(cdp,id,'function(){return this.brandTarget();}',[],false);
          if(value.subtype!==state.brandExpected){caught=true;break;}
          await call(cdp,id,'function(){this.confirmBrand();}');
          if(value.objectId)await cdp.send('Runtime.releaseObject',{objectId:value.objectId});}
        if(state.finished){const text=(await call(cdp,id,'function(){return this.result();}')).value;
          caught=canonical(JSON.parse(text))!==canonical(row.expected);break;}
      }
      await cdp.detach();
    }finally{await page.close();}
    if(caught)break;
  }
  expect(caught,'No private witness rejected this known incorrect algorithm').toBe(true);
});
