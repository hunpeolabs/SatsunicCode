import {createRequire as createRuntimeRequire} from "node:module";
const {artifactFile}=createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
/** Fixed source-owned reference modules and independent author expectations only; no learner loading. */
import {test,expect,type CDPSession} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import programs from '../../functions/src/execution/native-private-programs.generated.json' with {type:'json'};
import banks from '../../functions/src/execution/native-private-banks.generated.json' with {type:'json'};
import references from '../unit/dsa-native-owned-private-modules.generated.json' with {type:'json'};
const source=readFileSync(fileURLToPath(new URL('../../functions/runner/native/private-observer.js',import.meta.url)),'utf8');
const timings:{slug:string;caseId:string;language:string;durationMs:number}[]=[];
test.describe.configure({mode:'serial'});test.use({serviceWorkers:'block'});
async function call(cdp:CDPSession,id:string,body:string,args:{objectId?:string;value?:unknown}[]=[],byValue=true){
  const answer=await cdp.send('Runtime.callFunctionOn',{objectId:id,functionDeclaration:body,arguments:args,returnByValue:byValue});
  expect(answer.exceptionDetails).toBeUndefined();return answer.result;
}
for(const language of ['javascript','typescript'])for(const bank of banks.banks)for(const row of bank.cases)
  test(`owned ${language} private ${bank.binding.slug} ${row.caseId}`,async({page})=>{
    await page.route('**/*',route=>route.abort());await page.goto('about:blank');const cdp=await page.context().newCDPSession(page),start=performance.now();
    const program=programs.programs.find(p=>p.binding.slug===bank.binding.slug)!;
    const installed=await cdp.send('Runtime.evaluate',{expression:`(${source})(${JSON.stringify(program)})`,returnByValue:false});
    expect(installed.exceptionDetails).toBeUndefined();const observer=installed.result.objectId!;expect(observer).toBeTruthy();
    const reference=references.modules.find(r=>r.slug===bank.binding.slug)!;
    const env=`{clock:{get now(){return Date.now()},setTimeout:(f,ms)=>setTimeout(f,ms),clearTimeout:id=>clearTimeout(id)},realm:{Array,Function,Object,Number,String,Boolean,TypeError,Date,makeArray:()=>[],makeFunction:()=>function(){'use strict';return {receiver:this,args:Array.from(arguments)}},makeSumFunction:()=>((a,b)=>a+b)}}`;
    let expression=`(()=>{'use strict';const env=${env};return (${reference.moduleFactory})(env);})()`;
    if(language==='typescript')expression=stripTypeScriptTypes(`const owned:unknown=${expression};owned`);
    const loaded=await cdp.send('Runtime.evaluate',{expression,returnByValue:false});expect(loaded.exceptionDetails).toBeUndefined();
    await call(cdp,observer,'function(exports,scenario){this.start(exports,scenario);}',[{objectId:loaded.result.objectId},{value:row.scenario}]);
    let done=false;const deadline=performance.now()+5000;
    for(let polls=0;polls<2048&&performance.now()<deadline;polls++){
      const status=(await call(cdp,observer,'function(){return this.state();}')).value;
      expect(status.faulted,`${bank.binding.slug}/${row.caseId}`).toBe(false);
      if(status.finished){done=true;break;}
      if(status.brandExpected){const remote=await call(cdp,observer,'function(){return this.brandTarget();}',[],false);
        expect(remote.subtype).toBe(status.brandExpected);await call(cdp,observer,'function(){this.confirmBrand();}');
        if(remote.objectId)await cdp.send('Runtime.releaseObject',{objectId:remote.objectId});}
    }
    expect(done).toBe(true);const text=(await call(cdp,observer,'function(){return this.result();}')).value;
    expect(JSON.parse(text)).toEqual(row.expected);
    timings.push({slug:bank.binding.slug,caseId:row.caseId,language,durationMs:performance.now()-start});await cdp.detach();
  });
test.afterAll(()=>{
  const sorted=timings.map(x=>x.durationMs).sort((a,b)=>a-b);
  writeFileSync(artifactFile(fileURLToPath(new URL('../../docs/evidence/vercel-firebase-dsa-release-v1/native-engine-private-owned-timings.json',import.meta.url))),JSON.stringify({
    environment:'LOCAL_OWNED_CHROMIUM',scope:'source-owned private drivers with owned reference modules only',cases:timings,
    observerHash:createHash('sha256').update(source).digest('hex'),p50Ms:sorted[Math.ceil(sorted.length*.5)-1]??null,p95Ms:sorted[Math.ceil(sorted.length*.95)-1]??null,
    learnerExecution:false,vercelQualification:'NOT_RUN',productionRunSubmitLatency:'NOT_MEASURED'},null,2)+'\n');
});
