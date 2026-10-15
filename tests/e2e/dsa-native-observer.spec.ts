import {createRequire as createRuntimeRequire} from "node:module";
const {artifactFile}=createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
/** Owned fixtures only. This host browser is not Linux/Vercel qualification and accepts no learner input. */
import {test,expect,type CDPSession} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import {publicInvocations} from '../../content/original/js/public-invocations';
import {expectedPublicInvocation} from '../../content/private/js/public-invocation-expected';
import {ownedNativeModules} from '../unit/dsa-native-owned-fixtures';
const observerPath=fileURLToPath(new URL('../../functions/runner/native/observer.js',import.meta.url));
const observerSource=readFileSync(observerPath,'utf8');
const timings:{caseId:string;language:string;durationMs:number}[]=[];
test.describe.configure({mode:'serial'});
test.use({serviceWorkers:'block'});
async function command(cdp:CDPSession,objectId:string,body:string,args:{objectId?:string;value?:unknown}[]=[],byValue=true){
  const answer=await cdp.send('Runtime.callFunctionOn',{objectId,functionDeclaration:body,arguments:args,returnByValue:byValue});
  if(answer.exceptionDetails)throw Error('Owned observer command failed: '+JSON.stringify(answer.exceptionDetails));
  return answer.result;
}
for(const language of ['javascript','typescript'])for(const p of publicInvocations)test(`owned ${language} ${p.caseId} ${p.binding.slug}`,async({page})=>{
  await page.route('**/*',route=>route.abort());await page.goto('about:blank');
  const cdp=await page.context().newCDPSession(page);const start=performance.now();
  const {witness,...program}=p;void witness;
  const expression=`(()=>{const frame=document.createElement('iframe');document.body.appendChild(frame);return frame.contentWindow.eval(${JSON.stringify('('+observerSource+')')})(window,${JSON.stringify(program)});})()`;
  const installed=await cdp.send('Runtime.evaluate',{expression,returnByValue:false});
  expect(installed.exceptionDetails).toBeUndefined();const observer=installed.result.objectId!;expect(observer).toBeTruthy();
  const owned=ownedNativeModules[p.binding.slug];expect(owned).toBeTruthy();
  const ownedExpression=language==='typescript'?stripTypeScriptTypes(`(()=>{'use strict';const exports:Record<string,unknown>=(${owned});return exports;})()`):`(()=>{'use strict';return (${owned});})()`;
  const loaded=await cdp.send('Runtime.evaluate',{expression:ownedExpression,returnByValue:false});
  expect(loaded.exceptionDetails).toBeUndefined();expect(loaded.result.objectId).toBeTruthy();
  await command(cdp,observer,'function(module){this.start(module);}',[{objectId:loaded.result.objectId}]);
  let done=false;const deadline=performance.now()+5000;
  for(let polls=0;polls<2048&&performance.now()<deadline;polls++){
    const status=(await command(cdp,observer,'function(){return this.state();}')).value;
    expect(status.faulted,`Observer rejected ${p.caseId}`).toBe(false);
    if(status.finished){done=true;break;}
    if(status.brandExpected){
      const remote=await command(cdp,observer,'function(){return this.brandTarget();}',[],false);
      expect(remote.subtype).toBe(status.brandExpected);
      await command(cdp,observer,'function(){this.confirmBrand();}');
      if(remote.objectId)await cdp.send('Runtime.releaseObject',{objectId:remote.objectId});
    }
  }
  expect(done).toBe(true);
  const text=(await command(cdp,observer,'function(){return this.result();}')).value;
  expect(JSON.parse(text)).toEqual(expectedPublicInvocation(p));
  timings.push({caseId:p.caseId,language,durationMs:performance.now()-start});
  await cdp.detach();
});
test.afterAll(()=>{
  const samples=timings.map(x=>x.durationMs).sort((a,b)=>a-b);
  const report={environment:'LOCAL_OWNED_CHROMIUM',metric:'owned-fixture observer construction/load/CDP observation only',
    cases:timings,sourceHash:createHash('sha256').update(observerSource).digest('hex'),
    p50Ms:samples[Math.ceil(samples.length*.5)-1]??null,p95Ms:samples[Math.ceil(samples.length*.95)-1]??null,
    learnerExecution:false,vercelQualification:'NOT_RUN',productionRunSubmitLatency:'NOT_MEASURED'};
  writeFileSync(artifactFile(fileURLToPath(new URL('../../docs/evidence/vercel-firebase-dsa-release-v1/native-engine-owned-browser-timings.json',import.meta.url))),JSON.stringify(report,null,2)+'\n');
});
