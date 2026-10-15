import { createRequire as createRuntimeRequire } from "node:module";
const { assertAllocation, artifactDirectory } = createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
/** Actual browser Firebase SDK/Auth/onCall/Firestore demo; provider is explicitly inert. */
import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdtemp, writeFile, readFile, rm, mkdir, realpath, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Firestore } from '@google-cloud/firestore';
import { performance } from 'node:perf_hooks';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { parseDsaPublicArtifact, hashPublicArtifact } from '../../packages/contracts/src/dsa-public';
const root=fileURLToPath(new URL('../../',import.meta.url));
const runtime=process.env.DSA_PUBLISHED_SDK_RUNTIME;
if (process.env.DSA_PUBLISHED_SDK_RUN !== "1") throw Error("OWNED_DEMO_OPT_IN_REQUIRED");
assertAllocation(runtime, "published");
const origin='http://127.0.0.1:28614';let server:ViteDevServer,fixture:string;
test.describe.configure({mode:'serial'});test.use({serviceWorkers:'block'});
test.beforeAll(async()=>{
 fixture=await realpath(await mkdtemp(join(tmpdir(),'feedcode-dsa-sdk-browser-')));
 await symlink(join(root,'node_modules'),join(fixture,'node_modules'),'dir');
 const registry=JSON.parse(await readFile(join(root,'functions/src/execution/public-artifacts.generated.json'),'utf8'));
 const artifact=parseDsaPublicArtifact(registry.artifacts.find((a:{interface:string})=>a.interface==='js-semantics-v1'));
 const binding={slug:artifact.slug,revision:artifact.revision,interface:artifact.interface,hashFormat:'dsa-public-artifact-v1',publicArtifactHash:await hashPublicArtifact(artifact,async bytes=>createHash('sha256').update(bytes).digest('hex'))};
 const publication=(locale:'en'|'vi')=>({id:`ui-${locale}`,revision:1,publishedAtMs:1000,dependencies:[],input:{format:'studio-dsa-bound-v1',kind:'challenge',track:'dsa',slug:artifact.slug,locale,binding,title:artifact.title[locale],difficulty:artifact.difficulty,rights:'Owned public fixture',outcome:'Solve the task',relatedIds:[]}});
 await writeFile(join(fixture,'native-public.json'),JSON.stringify({schemaVersion:'dsa-published-reader-v1',state:'PUBLISHED',pair:{format:'dsa-publication-pair-v1',binding,versions:{en:'ui-en--1',vi:'ui-vi--1'},publishedAtMs:1000},en:publication('en'),vi:publication('vi'),publicArtifact:artifact}));
 await writeFile(join(fixture,'index.html'),'<html lang="en"><head><title>Demo SDK qualification</title></head><body><div id="root"></div><script type="module" src="/entry.jsx"></script></body></html>');
 await writeFile(join(fixture,'firebase.ts'),`
import {initializeApp} from 'firebase/app';import {initializeAuth,connectAuthEmulator,browserSessionPersistence} from 'firebase/auth';
import {getFunctions,connectFunctionsEmulator} from 'firebase/functions';import {initializeFirestore,connectFirestoreEmulator} from 'firebase/firestore';
import {getFirestore as getFirestoreLite,connectFirestoreEmulator as connectFirestoreLiteEmulator} from 'firebase/firestore/lite';
export const app=initializeApp({projectId:'demo-dsa-ui-sdk',apiKey:'owned-demo-key',authDomain:'demo-dsa-ui-sdk.firebaseapp.com'});
export const auth=initializeAuth(app,{persistence:browserSessionPersistence}),functions=getFunctions(app,'us-central1'),db=initializeFirestore(app,{experimentalForceLongPolling:true});
export const litePublicDb=getFirestoreLite(app);connectFirestoreLiteEmulator(litePublicDb,'127.0.0.1',28613);
connectAuthEmulator(auth,'http://127.0.0.1:28611',{disableWarnings:true});connectFunctionsEmulator(functions,'127.0.0.1',28612);connectFirestoreEmulator(db,'127.0.0.1',28613);
export const authReady=Promise.resolve(),isEmulator=true,studioAppCheckConfigured=true,googleOneTapReady=false,googleClientId='';
`);
 await writeFile(join(fixture,'entry.jsx'),`
import React,{useEffect,useState} from 'react';import {createRoot} from 'react-dom/client';import {MemoryRouter,Routes,Route,Link} from 'react-router-dom';
import {createUserWithEmailAndPassword,signOut} from 'firebase/auth';import {auth,authReady,litePublicDb} from './firebase';
import {getDoc as getLiteDoc,doc as liteDoc} from 'firebase/firestore/lite';
import {SessionProvider,useSession} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/session.tsx'))};
import {LanguageProvider} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/i18n.tsx'))};
import {PublishedRoute,PublishedVersion} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/studio/PublicContent.tsx'))};
import PublishedDsaWorkspace from ${JSON.stringify('/@fs'+join(root,'apps/web/src/features/workspace/PublishedDsaWorkspace.tsx'))};
import {verifiedPublishedDsa} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/features/workspace/dsa-published-model.ts'))};import nativePublic from './native-public.json';
import ${JSON.stringify('/@fs'+join(root,'apps/web/src/styles.css'))};
import {ToastProvider} from ${JSON.stringify('/@fs'+join(root,'apps/web/src/hooks/useToastNotice.tsx'))};
localStorage.setItem('satsuniccode.editor','textarea');
document.body.dataset.theme='dark';
window.__sdkOwner=()=>auth.currentUser?.uid??null;
window.__sdkDeniedRead=()=>getLiteDoc(liteDoc(litePublicDb,'users/foreign-owned-demo/verifiedProgress/dsa-001-v1')).then(()=> 'UNEXPECTED_READ').catch(e=>e.code);
window.__sdkReadOwnSubmission=id=>getLiteDoc(liteDoc(litePublicDb,'users/'+auth.currentUser.uid+'/submissions/'+id)).then(s=>s.data()?.verdict);
function NativeReview(){const [value,setValue]=useState();useEffect(()=>{let live=true;verifiedPublishedDsa(nativePublic,{slug:nativePublic.pair.binding.slug,revision:nativePublic.pair.binding.revision}).then(x=>{if(live)setValue(x);});return()=>{live=false;};},[]);return <><p>Public native artifact UI review only. No provider execution.</p>{value?<PublishedDsaWorkspace publication={value}/>:<p>Loading owned native review</p>}</>;}
function App(){const user=useSession();return <main className="app dark"><h1>Owned demo SDK fixture</h1><p>Real local Auth, callable SDK and Firestore. Synthetic provider; source never executes.</p>
<button onClick={async()=>{await authReady;await createUserWithEmailAndPassword(auth,crypto.randomUUID()+'@fixture.invalid','Owned-demo-password-1!');}}>Create owned demo session</button>
<button onClick={()=>signOut(auth)}>End owned demo session</button><p data-testid="owner-state">{user?'Authenticated demo owner':'Guest'}</p>
<Link to="/published/api-en--1">Owned exact version</Link>
<Routes><Route path="/native-review" element={<NativeReview/>}/><Route path="/practice/:challengeSlug" element={<PublishedRoute kind="challenge" fallback={<p>Legacy fixture fallback</p>}/>}/><Route path="/published/:versionKey" element={<PublishedVersion/>}/></Routes></main>;}
const ownedQuery=new URLSearchParams(location.search),ownedLocale=ownedQuery.get('lang')==='vi'?'vi':'en';
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={[(ownedQuery.has('native-review')?'/native-review':'/practice/synthetic-dsa')+'?lang='+ownedLocale]}><LanguageProvider><ToastProvider><SessionProvider><App/></SessionProvider></ToastProvider></LanguageProvider></MemoryRouter>);
`);
 server=await createServer({root:fixture,publicDir:join(root,'apps/web/public'),configFile:false,plugins:[react()],cacheDir:join(fixture,'cache'),
  resolve:{alias:[{find:/^(?:.*\/)?firebase(?:\.ts)?$/,replacement:join(fixture,'firebase.ts')},{find:'react',replacement:join(root,'node_modules/react')},{find:'react-dom',replacement:join(root,'node_modules/react-dom')}]},
  server:{host:'127.0.0.1',port:28614,strictPort:true,fs:{strict:true,allow:[fixture,join(root,'apps/web/src'),join(root,'packages'),join(root,'content/original'),join(root,'node_modules')]}}});
 await server.listen();
});
test.afterAll(async()=>{await server?.close();if(fixture)await rm(fixture,{recursive:true,force:true});});
test('published reader, authenticated Run/Submit and trusted progress across actual local SDK',async({page},info)=>{
 const starts=new WeakMap<object,number>(),timings:{endpoint:string;durationMs:number}[]=[];
 const ids:string[]=[];
 page.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:28612/')&&r.method()==='POST'){
   starts.set(r,performance.now());if(/\/createDsa(Run|Submission)V1$/.test(r.url()))ids.push(r.postDataJSON().data.requestId);
 }});
 page.on('requestfinished',r=>{const at=starts.get(r);if(at!==undefined)timings.push({endpoint:new URL(r.url()).pathname.split('/').at(-1)!,durationMs:performance.now()-at});});
 const faults:string[]=[];const lifecycle:{phase:string;kind:string;status?:number;allowOrigin?:string;message?:string}[]=[];let phase='initial';
 page.on('pageerror',error=>{faults.push(error.message);lifecycle.push({phase,kind:'pageerror',message:error.message});});
 page.on('response',response=>{
  if(response.url().includes('/google.firestore.v1.Firestore/Listen/channel'))lifecycle.push({phase,kind:'firestore-listen',status:response.status(),allowOrigin:response.headers()['access-control-allow-origin']});
  if(response.url().includes('/documents:batchGet')){
   const allowOrigin=response.headers()['access-control-allow-origin'];
   expect(allowOrigin).toBe(origin);
   lifecycle.push({phase,kind:'firestore-rest',status:response.status(),allowOrigin});
  }
 });
 page.on('request',request=>{const u=new URL(request.url());if(u.protocol==='http:'||u.protocol==='https:')expect(u.hostname).toBe('127.0.0.1');});
 await page.goto(origin);await expect(page.getByTestId('owner-state')).toHaveText('Guest');
 await expect(page.getByRole('button',{name:'Run',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Create owned demo session',exact:true}).click();await expect(page.getByTestId('owner-state')).toHaveText('Authenticated demo owner');
 const owner=await page.evaluate(()=>(window as unknown as {__sdkOwner:()=>string|null}).__sdkOwner());expect(owner).toBeTruthy();
 expect(await page.evaluate(()=>(window as unknown as {__sdkDeniedRead:()=>Promise<string>}).__sdkDeniedRead())).toBe('permission-denied');
 process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:28613';
 const db=new Firestore({projectId:'demo-dsa-ui-sdk',host:'127.0.0.1:28613',ssl:false});
 const progress=db.doc(`users/${owner}/verifiedProgress/dsa-001-v1`);
 await page.getByRole('textbox',{name:'Your source code',exact:true}).fill('OWNED ACCEPTED FIXTURE');
 await page.getByRole('button',{name:'Check availability',exact:true}).click();
 await expect(page.getByRole('button',{name:'Run',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Run',exact:true}).click();await expect(page.getByRole('button',{name:'Check result',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Check result',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'Example passed'})).toBeVisible();
 expect((await progress.get()).exists).toBe(false);
 await page.getByRole('button',{name:'Check availability',exact:true}).click();await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Submit',exact:true}).click();await page.getByRole('button',{name:'Check result',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'Submission accepted'})).toBeVisible();
 const verifiedProgress=(await progress.get()).data();expect(verifiedProgress).toBeDefined();
 expect(verifiedProgress).toMatchObject({ownerUid:owner,firstAcceptedRequestId:ids[1],evidence:'TRUSTED_SUBMISSION'});
 expect(await page.evaluate(id=>(window as unknown as {__sdkReadOwnSubmission:(id:string)=>Promise<string>}).__sdkReadOwnSubmission(id),ids[1]!)).toBe('ACCEPTED');
 expect((await db.doc(`users/${owner}/submissions/${ids[0]}`).get()).exists).toBe(false);
 await page.getByRole('textbox',{name:'Your source code',exact:true}).fill('OWNED WRONG FIXTURE');await page.getByRole('button',{name:'Check availability',exact:true}).click();
 await page.getByRole('button',{name:'Submit',exact:true}).click();await page.getByRole('button',{name:'Check result',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'Wrong answer'})).toBeVisible();
 expect((await progress.get()).data()).toEqual(verifiedProgress);
 expect((await db.doc(`users/${owner}/submissions/${ids[2]}`).get()).data()?.verdict).toBe('WRONG_ANSWER');
 await db.terminate();
 const evidence=artifactDirectory(join(root,'docs/evidence/dsa-execution-ui-v1/published-sdk'));await mkdir(evidence,{recursive:true});
 await writeFile(join(evidence,`${info.project.name}-sdk-timings.json`),JSON.stringify({scope:'LOCAL_SDK_AUTH_FUNCTIONS_FIRESTORE_SYNTHETIC_PROVIDER',unit:'milliseconds',providerLatency:'NOT_MEASURED',sourceExecution:false,timings},null,2)+'\n');
 await page.screenshot({path:join(evidence,`${info.project.name}-wrong-submit.png`),fullPage:true});
 phase='exact-version';await page.getByRole('link',{name:'Owned exact version',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Your source code',exact:true})).toHaveValue('OWNED WRONG FIXTURE');
 phase='reload';await page.reload();await expect(page.getByRole('textbox',{name:'Your source code',exact:true})).toHaveValue('OWNED WRONG FIXTURE');
 phase='signout';await page.getByRole('button',{name:'End owned demo session',exact:true}).click();await expect(page.getByTestId('owner-state')).toHaveText('Guest');
 await writeFile(join(evidence,`${info.project.name}-sdk-lifecycle.json`),JSON.stringify({scope:'LOCAL_SDK_EMULATOR',lifecycle},null,2)+'\n');
 expect(lifecycle.filter(x=>x.kind==='firestore-listen')).toEqual([]);
 await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeDisabled();expect(faults).toEqual([]);
});
test('published Vietnamese mobile workspace wraps expanded text and keeps draft controls usable',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('satsuniccode.locale','vi'));
 await page.goto(origin+'?lang=vi');await expect(page.getByRole('textbox',{name:'Mã của bạn',exact:true})).toBeVisible();
 await page.getByRole('textbox',{name:'Mã của bạn',exact:true}).fill('OWNED VI DRAFT');
 await page.getByRole('button',{name:'Đặt lại mã',exact:true}).click();
 await expect(page.getByRole('button',{name:'Khôi phục mã',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Khôi phục mã',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Mã của bạn',exact:true})).toHaveValue('OWNED VI DRAFT');
 await page.getByRole('textbox',{name:'Mã của bạn',exact:true}).focus();
 await page.keyboard.press(info.project.name==='webkit'?'Alt+Tab':'Tab');
 await expect(page.getByRole('button',{name:'Đặt lại mã',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');
 await page.keyboard.press(info.project.name==='webkit'?'Alt+Tab':'Tab');
 await expect(page.getByRole('button',{name:'Khôi phục mã',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('textbox',{name:'Mã của bạn',exact:true})).toHaveValue('OWNED VI DRAFT');
 await expect(page.getByRole('status').filter({hasText:'Bản nháp đã lưu trên thiết bị này.'})).toBeVisible();
 await page.addStyleTag({content:'.studio-public{font-size:200%}.studio-public button,.studio-public select{font-size:inherit}'});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const accessibility=await new AxeBuilder({page}).include('.studio-public').withTags(['wcag2a','wcag2aa']).analyze();
 const evidence=artifactDirectory(join(root,'docs/evidence/dsa-execution-ui-v1/published-sdk'));await mkdir(evidence,{recursive:true});
 await page.screenshot({path:join(evidence,`${info.project.name}-vi-mobile-expanded.png`),fullPage:true});
 await writeFile(join(evidence,`${info.project.name}-accessibility.json`),JSON.stringify({scope:'LOCAL_PUBLISHED_VI_WORKSPACE_WCAG2A_2AA',violations:accessibility.violations},null,2)+'\n');
 expect(accessibility.violations).toEqual([]);
 await expect(page.getByRole('button',{name:'Nộp bài',exact:true})).toBeDisabled();
});
test('native JS and TS public workspace renders bilingual examples without executing source',async({page},info)=>{
 const raw=JSON.parse(await readFile(join(fixture,'native-public.json'),'utf8'));
 const artifact=parseDsaPublicArtifact(raw.publicArtifact);
 expect(artifact.interface).toBe('js-semantics-v1');
 const faults:string[]=[];let creates=0;
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(/\/createDsa(Run|Submission)V1$/.test(new URL(r.url()).pathname))creates++;});
 const evidence=artifactDirectory(join(root,'docs/evidence/dsa-execution-ui-v1/published-sdk'));
 for(const locale of ['en','vi'] as const){
  await page.addInitScript(locale=>localStorage.setItem('satsuniccode.locale',locale),locale);
  await page.goto(origin+'?native-review&lang='+locale);
  const workspace=page.locator('.studio-public');
  await expect(workspace.getByRole('heading',{name:artifact.title[locale],exact:true})).toBeVisible();
  const language=workspace.getByRole('combobox',{name:locale==='en'?'Programming language':'Ngôn ngữ lập trình',exact:true});
  expect(await language.locator('option').allTextContents()).toEqual(['javascript','typescript']);
  for(const value of ['javascript','typescript']){
   await language.selectOption(value);
   await expect(workspace.getByRole('textbox',{name:locale==='en'?'Your source code':'Mã của bạn',exact:true})).toBeVisible();
  }
  if(artifact.interface==='js-semantics-v1'){
   await expect(workspace.getByText(artifact.examples[0]!.setup[locale],{exact:true})).toBeVisible();
   await expect(workspace.getByText(artifact.examples[0]!.calls[locale],{exact:true})).toBeVisible();
   await expect(workspace.getByText(artifact.examples[0]!.observed[locale],{exact:true})).toBeVisible();
  }
  await expect(workspace.getByRole('button',{name:locale==='en'?'Run':'Chạy mã',exact:true})).toBeDisabled();
  await expect(workspace.getByRole('button',{name:locale==='en'?'Submit':'Nộp bài',exact:true})).toBeDisabled();
  expect((await new AxeBuilder({page}).include('.studio-public').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  await page.screenshot({path:join(evidence,`${info.project.name}-native-${locale}.png`),fullPage:true});
 }
 expect(creates).toBe(0);expect(faults).toEqual([]);
});
