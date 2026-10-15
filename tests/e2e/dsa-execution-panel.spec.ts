import {createRequire as createRuntimeRequire} from "node:module";
const {artifactDirectory}=createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
import {test,expect,type Page,type TestInfo} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {createServer,type ViteDevServer} from 'vite';
import react from '@vitejs/plugin-react';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
declare global {
  interface Window {
    __fixtureMode?: string;
    __fixture: {
      counts: {create: number; read: number; cancel: number};
      lastId?: string; lost: boolean; hold: boolean; bad: boolean; notFound: boolean; readDelay: number;
      complete(verdict?: string): void; release(): void; setOwner(owner: string | null): void;
      infra(): void;
      authError?: boolean;
    };
  }
}
const root=fileURLToPath(new URL('../../',import.meta.url)),port=Number(process.env.DSA_EXECUTION_UI_PORT);
if(process.env.DSA_EXECUTION_UI_RUN!=='1'||!Number.isInteger(port)||port<28000||port>29999)throw Error('Allocated isolated UI runtime required');
test.describe.configure({mode:'serial'});test.use({serviceWorkers:'block'});
let server:ViteDevServer,fixture:string;const origin=`http://127.0.0.1:${port}`;
const evidence=artifactDirectory(join(root,'docs/evidence/dsa-execution-ui-v1/ui-panel'));
test.beforeAll(async()=>{
  fixture=await mkdtemp(join(tmpdir(),'feedcode-execution-ui-'));await mkdir(evidence,{recursive:true});
  await writeFile(join(fixture,'index.html'),'<html lang="en"><head><title>Owned UI fixture</title></head><body><div id="root"></div><script type="module" src="/entry.jsx"></script></body></html>');
  await writeFile(join(fixture,'entry.jsx'),`
import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
import Panel from ${JSON.stringify('/@fs'+join(root,'apps/web/src/features/workspace/DsaExecutionPanel.tsx'))};
import {DsaSessionRequired} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/features/workspace/dsa-execution-errors.ts'))};
import {LanguageProvider,useLanguage} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/i18n.tsx'))};
const mode=window.__fixtureMode??'';let job=JSON.parse(sessionStorage.getItem('owned-fixture-job')??'null'),release;
const counts={create:Number(sessionStorage.getItem('owned-fixture-count')??0),read:0,cancel:0};
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const wire=()=>job?{schemaVersion:'dsa-execution-job-v1',kind:'FOUND',job}:{schemaVersion:'dsa-execution-job-v1',kind:'NOT_FOUND',requestId:window.__fixture.lastId};
const persist=()=>sessionStorage.setItem('owned-fixture-job',JSON.stringify(job));
window.__fixture={counts,lastId:job?.requestId,lost:false,hold:false,bad:false,notFound:false,readDelay:0,complete(verdict='ACCEPTED'){job={...job,state:'EVALUATED',revision:1,changedAtMs:job.createdAtMs+1,result:{kind:'TRUSTED_EVALUATION',verdict}};persist();},infra(){job={...job,state:'FAILED_INFRA',revision:1,changedAtMs:job.createdAtMs+1};persist();},release(){release?.();}};
const port={capabilities:async input=>{const checkedAtMs=Date.now();return ({...input,schemaVersion:'dsa-execution-capabilities-v1',checkedAtMs,expiresAtMs:checkedAtMs+30000,
run:mode==='unavailable'?{available:false,reason:'RUNNER_NOT_QUALIFIED'}:{available:true,policyRevision:'a'.repeat(64)},submit:mode==='unavailable'?{available:false,reason:'RUNNER_NOT_QUALIFIED'}:{available:true,policyRevision:'a'.repeat(64)}});},
create:async input=>{counts.create++;sessionStorage.setItem('owned-fixture-count',String(counts.create));window.__fixture.lastId=input.requestId;
const {schemaVersion,source,...selection}=input;job={...selection,sourceHash:await hash(source),state:'PREPARED',revision:0,createdAtMs:Date.now(),changedAtMs:Date.now()};job.changedAtMs=job.createdAtMs;persist();
if(window.__fixture.hold)await new Promise(resolve=>{release=resolve;});if(window.__fixture.lost)throw Error('owned simulated lost response');
return window.__fixture.bad?{...wire(),job:{...job,sourceHash:'b'.repeat(64)}}:wire();},
read:async input=>{counts.read++;if(window.__fixture.authError)throw new DsaSessionRequired();if(window.__fixture.readDelay)await new Promise(resolve=>setTimeout(resolve,window.__fixture.readDelay));return window.__fixture.notFound?{schemaVersion:'dsa-execution-job-v1',kind:'NOT_FOUND',requestId:input.requestId}:wire();},
cancel:async()=>{counts.cancel++;job={...job,state:'CANCELLED',revision:1,changedAtMs:job.createdAtMs+1};persist();return {schemaVersion:'dsa-execution-cancel-v1',kind:'CANCELLED',job};}};
const context={schemaVersion:'dsa-execution-v1',problemRevision:'dsa-001-v1',hashFormat:'dsa-public-artifact-v1',publicArtifactHash:'a'.repeat(64),interface:'json-solve-v1',language:'python',publicExampleOrdinal:0};
function App(){const [owner,setOwner]=useState('fixture-owner-a'),[source,setSource]=useState('OWNED INERT UI DATA'),{locale,toggle}=useLanguage();document.documentElement.lang=locale;window.__fixture.setOwner=setOwner;
return <main><h1>Local UI fixture</h1><p>Synthetic responses only. No source execution, Firebase auth or provider qualification.</p><button onClick={toggle}>Language</button>
<label htmlFor="source">Owned source fixture</label><textarea id="source" value={source} onChange={e=>setSource(e.target.value)}/>
<Panel owner={owner} context={context} source={source} port={port}/></main>;}
createRoot(document.getElementById('root')).render(<LanguageProvider><App/></LanguageProvider>);
`);
  await writeFile(join(fixture,'style.css'),'');
  server=await createServer({root:fixture,configFile:false,plugins:[react()],cacheDir:join(fixture,'cache'),
    resolve:{alias:{react:join(root,'node_modules/react'),'react-dom':join(root,'node_modules/react-dom')}},
    server:{host:'127.0.0.1',port,strictPort:true,fs:{strict:true,allow:[fixture,join(root,'apps/web/src'),join(root,'packages/contracts/src'),join(root,'node_modules')]}}});
  await server.listen();
});
test.afterAll(async()=>{await server?.close();if(fixture)await rm(fixture,{recursive:true,force:true});});
test.beforeEach(async({page})=>{
  page.on('request',request=>{expect(new URL(request.url()).origin).toBe(origin);});
  await page.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const style=document.createElement('style');style.textContent='body{background:#101815;color:#e3efec;font:16px system-ui;margin:20px}main{max-width:720px;margin:auto}textarea{display:block;width:95%;min-height:100px;background:#15201d;color:#e3efec}label{display:block;margin-top:16px}button{min-height:44px}';document.head.append(style);});});
});
const shot=async(page:Page,info:TestInfo,state:string)=>page.screenshot({path:join(evidence,`${info.project.name}-${state}.png`),fullPage:true});
test('Run and Submit render distinct confirmed results and accessible controls',async({page},info)=>{
  await page.goto(origin);await expect(page.getByRole('button',{name:'Run',exact:true})).toBeEnabled();await shot(page,info,'ready-en');
  await page.getByRole('button',{name:'Run',exact:true}).click();await expect(page.getByRole('status')).toContainText('Request sent');await shot(page,info,'pending-en');
  await page.evaluate(()=>window.__fixture.complete());await page.getByRole('button',{name:'Check result',exact:true}).click();await expect(page.getByRole('status')).toContainText('Example passed');await shot(page,info,'run-result-en');
  await page.getByRole('button',{name:'Submit',exact:true}).click();await page.evaluate(()=>window.__fixture.complete('WRONG_ANSWER'));await page.getByRole('button',{name:'Check result',exact:true}).click();await expect(page.getByRole('status')).toContainText('Wrong answer');
  expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(2);
  expect((await new AxeBuilder({page}).include('.dsa-execution-panel').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
});
test('lost ACK, reload and confirmed cancellation never repeat create',async({page},info)=>{
  await page.goto(origin);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();await page.evaluate(()=>{window.__fixture.lost=true;});
  await page.getByRole('button',{name:'Submit',exact:true}).click();await expect(page.getByRole('status')).toContainText('not confirmed');await shot(page,info,'unknown-en');await page.reload();
  await expect(page.getByRole('status')).toContainText('not confirmed');await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Check result',exact:true}).click();await expect(page.getByRole('button',{name:'Cancel request',exact:true})).toBeVisible();await page.getByRole('button',{name:'Cancel request',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('cancelled before execution');expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(1);await shot(page,info,'cancelled-en');
});
test('sign-out hides an in-flight old account result',async({page},info)=>{
  await page.goto(origin);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();await page.evaluate(()=>{window.__fixture.hold=true;});await page.getByRole('button',{name:'Submit',exact:true}).click();
  await page.evaluate(()=>{window.__fixture.setOwner(null);window.__fixture.release();});await expect(page.getByRole('status')).toContainText('Sign in');await shot(page,info,'signed-out-en');
  await page.evaluate(()=>window.__fixture.setOwner('fixture-owner-b'));await expect(page.getByRole('status')).toContainText('Run checks');expect(await page.getByRole('status').textContent()).not.toContain('accepted');
});
test('foreign result and missing job remain unknown',async({page})=>{
  await page.goto(origin);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();await page.evaluate(()=>{window.__fixture.bad=true;});await page.getByRole('button',{name:'Submit',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('not confirmed');await page.evaluate(()=>{window.__fixture.notFound=true;});await page.getByRole('button',{name:'Check result',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('not confirmed');expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(1);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeDisabled();
});
test('unavailable and storage failure prevent create',async({page},info)=>{
  await page.addInitScript(()=>{window.__fixtureMode='unavailable';});await page.goto(origin);await expect(page.getByRole('status')).toContainText('unavailable for this selection');await shot(page,info,'unavailable-en');
  await expect(page.getByRole('button',{name:'Run',exact:true})).toBeDisabled();expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(0);
});
test('journal storage failure preserves the draft and stops I/O',async({page},info)=>{
  await page.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('feedcode-execution-v1:'))throw new DOMException('owned quota fault','QuotaExceededError');return original.call(this,k,v);};});
  await page.goto(origin);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();await page.getByLabel('Owned source fixture').fill('OWNED CHANGED INERT DATA');await page.getByRole('button',{name:'Submit',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('recovery could not be saved');await expect(page.getByLabel('Owned source fixture')).toHaveValue('OWNED CHANGED INERT DATA');expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(0);await shot(page,info,'storage-failure-en');
});
test('Vietnamese mobile and keyboard recovery keep the original request',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});await page.addInitScript(()=>localStorage.setItem('satsuniccode.locale','vi'));await page.goto(origin);
  const submit=page.getByRole('button',{name:'Nộp bài',exact:true});await expect(submit).toBeEnabled();await page.evaluate(()=>{window.__fixture.lost=true;});await submit.focus();await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Chưa xác nhận');await shot(page,info,'unknown-vi-mobile');await page.getByRole('button',{name:'Language',exact:true}).click();await expect(page.getByRole('status')).toContainText('not confirmed');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(1);
});
test('total waiting duration renders in seconds without a cross-host subtraction',async({page},info)=>{
  await page.goto(origin);await expect(page.getByRole('button',{name:'Run',exact:true})).toBeEnabled();await page.getByRole('button',{name:'Run',exact:true}).click();await page.evaluate(()=>{window.__fixture.complete();window.__fixture.readDelay=1200;});
  await page.getByRole('button',{name:'Check result',exact:true}).click();await expect(page.locator('.dsa-execution-duration')).toContainText(/\d.*s$/);await shot(page,info,'duration-en');
  expect((await page.request.get(origin+'/ @fs'.replace(' ','')+join(root,'content/private/js/private.ts'))).status()).toBe(403);
});
test('all terminal verdicts have localized messages and preserve editable source',async({page},info)=>{
  await page.goto(origin);
  for(const [verdict,en,vi] of [
    ['ACCEPTED','Submission accepted','Bài nộp được chấp nhận'],
    ['WRONG_ANSWER','Wrong answer','Kết quả chưa đúng'],
    ['COMPILE_ERROR','Compile error','Lỗi biên dịch'],
    ['RUNTIME_ERROR','Runtime error','Lỗi khi chạy'],
    ['TIME_LIMIT','Time limit exceeded','Vượt giới hạn thời gian'],
    ['MEMORY_LIMIT','Memory limit exceeded','Vượt giới hạn bộ nhớ'],
  ]){
    await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();
    await page.getByRole('button',{name:'Submit',exact:true}).click();
    await page.evaluate(v=>window.__fixture.complete(v),verdict);
    await page.getByLabel('Owned source fixture').fill('OWNED NEW DRAFT AFTER REQUEST');
    await page.getByRole('button',{name:'Check result',exact:true}).click();
    await expect(page.getByRole('status')).toHaveText(en!);
    await expect(page.getByText('This result applies to the code sent in this request.')).toBeVisible();
    await page.getByRole('button',{name:'Language',exact:true}).click();
    await expect(page.getByRole('status')).toHaveText(vi!);
    await expect(page.getByLabel('Owned source fixture')).toHaveValue('OWNED NEW DRAFT AFTER REQUEST');
    await shot(page,info,`verdict-${verdict!.toLowerCase()}-vi`);
    await page.getByRole('button',{name:'Language',exact:true}).click();
  }
  await page.getByRole('button',{name:'Submit',exact:true}).click();
  await page.evaluate(()=>window.__fixture.infra());
  await page.getByRole('button',{name:'Check result',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('No graded result is available');
  await expect(page.getByText('This result applies to the code sent in this request.')).toHaveCount(0);
  await shot(page,info,'infra-failure-en');
});
test('text expansion and keyboard focus remain usable on narrow screens',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});await page.goto(origin);
  await expect(page.getByRole('button',{name:'Run',exact:true})).toBeEnabled();
  await page.addStyleTag({content:'.dsa-execution-panel{font-size:200%}.dsa-execution-panel button{font-size:inherit}'});
  await page.getByRole('button',{name:'Run',exact:true}).focus();
  await expect(page.getByRole('button',{name:'Run',exact:true})).toBeFocused();
  // Safari/macOS uses Option-Tab for all clickable controls with default navigation preferences.
  const next=info.project.name==='webkit'&&process.platform==='darwin'?'Alt+Tab':'Tab';
  await page.keyboard.press(next);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeFocused();
  await page.keyboard.press(next);await expect(page.getByRole('button',{name:'Check availability',exact:true})).toBeFocused();
  await page.getByRole('button',{name:'Language',exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect((await new AxeBuilder({page}).include('.dsa-execution-panel').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  await shot(page,info,'expanded-vi-mobile');
});
test('expired session preserves the request and resumes readback without another admission',async({page},info)=>{
  await page.goto(origin);await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'Submit',exact:true}).click();
  await page.evaluate(()=>{window.__fixture.authError=true;});
  await page.getByRole('button',{name:'Check result',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Sign in again');
  await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Check result',exact:true})).toBeEnabled();
  await shot(page,info,'session-required-en');
  await page.evaluate(()=>{window.__fixture.authError=false;window.__fixture.complete();});
  await page.getByRole('button',{name:'Check result',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Submission accepted');
  expect(await page.evaluate(()=>window.__fixture.counts.create)).toBe(1);
});
