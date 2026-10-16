import { createRequire as createRuntimeRequire } from "node:module";
const { assertAllocation, artifactDirectory } = createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
const { verifyPublishedWebEnv } = createRuntimeRequire(import.meta.url)("../release/e2e/published-web-env.cjs");
/** Actual main.tsx/App/createBrowserRouter/firebase.ts; local inert backend only. */
import { test, expect } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import AxeBuilder from "@axe-core/playwright";
import { Firestore } from "@google-cloud/firestore";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const root = fileURLToPath(new URL("../../", import.meta.url));
const runtime = process.env.DSA_PUBLISHED_SDK_RUNTIME;
if (process.env.DSA_REAL_APP_RUN !== "1") throw Error("OWNED_DEMO_OPT_IN_REQUIRED");
assertAllocation(runtime, "published");
const origin = "http://127.0.0.1:28614", evidence=artifactDirectory(join(root,"docs/evidence/dsa-execution-ui-v1/real-app"));
let server: ViteDevServer;
test.describe.configure({mode:"serial"});test.use({serviceWorkers:"block"});
test.beforeAll(async () => {
  verifyPublishedWebEnv(runtime);
  const manifest=JSON.parse(await readFile(join(runtime!,"backend-input-manifest.json"),"utf8"));
  for(const [file,hash] of Object.entries(manifest.sourceHashes))
    expect(createHash("sha256").update(await readFile(join(runtime!,"backend-source-snapshot",file))).digest("hex")).toBe(hash);
  const snapshot=join(runtime!,"app-source-snapshot");
  const appManifest=JSON.parse(await readFile(join(runtime!,"app-input-manifest.json"),"utf8"));
  for(const[file,hash]of Object.entries(appManifest.sourceHashes))expect(createHash('sha256').update(await readFile(join(snapshot,file))).digest('hex')).toBe(hash);
  expect(createHash("sha256").update(await readFile(join(runtime!,"functions/fixture.cjs"))).digest("hex")).toBe(manifest.compiledFixtureSha256);
  await mkdir(evidence,{recursive:true});
  server=await createServer({root:join(snapshot,"apps/web"),configFile:false,cacheDir:join(runtime!,"real-app-cache"),envDir:join(runtime!,"web-env"),plugins:[react(),{
    name:"owned-real-app-auth-controls",
    resolveId(id){if(id==="/__owned-auth.ts")return "\0owned-real-app-auth";},
    load(id){if(id!=="\0owned-real-app-auth")return;return `
      import {auth,authReady,app,isEmulator} from '/src/firebase.ts';
      import {createUserWithEmailAndPassword,signOut} from 'firebase/auth';
      const guard=()=>{if(!isEmulator||app.options.projectId!=='demo-dsa-ui-sdk')throw Error('OWNED_DEMO_ONLY');};
      export async function createOwner(){guard();await authReady;const r=await createUserWithEmailAndPassword(auth,crypto.randomUUID()+'@fixture.invalid','Owned-demo-password-1!');return r.user.uid;}
      export async function endOwner(){guard();await signOut(auth);}
      export function check(){guard();return {projectId:app.options.projectId,isEmulator,authHost:auth.emulatorConfig?.host,authPort:auth.emulatorConfig?.port};}
    `;}
  }],server:{host:"127.0.0.1",port:28614,strictPort:true,fs:{strict:true,allow:[join(snapshot,"apps/web"),join(snapshot,"packages"),join(snapshot,"content/original"),join(root,"node_modules")]}}});
  await server.listen();
});
test.afterAll(async()=>{await server?.close();});
test("actual app Firebase initialization and direct published URL refresh preserve owned draft/result",async({page},info)=>{
  const faults:string[]=[];const creates:string[]=[];const publicSdkScripts:{host:string;path:string}[]=[];
  const requestStarts=new WeakMap<object,number>(),httpTimings:{endpoint:string;durationMs:number;durationSeconds:number}[]=[];
  const staffDenials:{status:number;allowOrigin:string|undefined}[]=[];
  page.on("pageerror",e=>faults.push(e.message));
  page.on("response",r=>{if(new URL(r.url()).pathname.endsWith('/getStudioSession')&&r.request().method()==='POST'){
    const allowOrigin=r.headers()['access-control-allow-origin'];expect(allowOrigin).toBe(origin);
    expect([401,403]).toContain(r.status());staffDenials.push({status:r.status(),allowOrigin});
  }});
  page.on("request",r=>{
    const url=new URL(r.url());
    if(url.port==='28612'&&r.method()==='POST')requestStarts.set(r,performance.now());
    const sdkScript=url.origin==="https://apis.google.com"&&r.method()==="GET"&&r.resourceType()==="script"&&(url.pathname==="/js/api.js"||url.pathname.startsWith("/_/scs/abc-static/"));
    if(sdkScript) publicSdkScripts.push({host:url.hostname,path:url.pathname});
    else if(url.protocol==="http:"||url.protocol==="https:")expect(url.hostname).toBe("127.0.0.1");
    if(/\/createDsa(Run|Submission)V1$/.test(url.pathname))creates.push(r.postDataJSON().data.requestId);
  });
  page.on('requestfinished',r=>{const at=requestStarts.get(r);if(at!==undefined){const durationMs=performance.now()-at;httpTimings.push({endpoint:new URL(r.url()).pathname.split('/').at(-1)!,durationMs,durationSeconds:durationMs/1000});}});
  await page.addInitScript(()=>{localStorage.setItem("satsuniccode.editor","textarea");localStorage.setItem("satsuniccode.locale","en");});
  await page.goto(origin+"/published/api-en--1");
  const configuration=await page.evaluate(async()=>{const m=await import("/__owned-auth.ts" as string);return m.check();});
  expect(configuration).toEqual({projectId:"demo-dsa-ui-sdk",isEmulator:true,authHost:"127.0.0.1",authPort:28611});
  await expect(page.getByRole("textbox",{name:"Your source code",exact:true})).toBeVisible({timeout:20000});
  await expect(page.getByRole("button",{name:"Run",exact:true})).toBeDisabled();
  await page.evaluate(async()=>{const m=await import("/__owned-auth.ts" as string);await m.createOwner();});
  await page.getByRole("textbox",{name:"Your source code",exact:true}).fill("OWNED ACCEPTED FIXTURE");
  // Demo readiness lasts only1s. A cold callable can consume it; use the real
  // manual refresh action, never a clock override or automatic job replay.
  for(let attempt=0;attempt<3;attempt++){
    await page.getByRole("button",{name:"Check availability",exact:true}).click();
    try{await expect(page.getByRole("button",{name:"Run",exact:true})).toBeEnabled({timeout:500});break;}
    catch{if(attempt===2)throw new Error('DEMO_CAPABILITY_NOT_FRESH_AFTER_MANUAL_REFRESH');}
  }
  // Use native keyboard activation: WebKit's pointer scroll/stability checks
  // can consume the fixture's one-second capability after the enabled assertion.
  // The app still enforces expiry and the two create requests are checked below.
  await page.getByRole("button",{name:"Run",exact:true}).press("Enter");
  await page.getByRole("button",{name:"Check result",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Example passed"})).toBeVisible();
  await page.getByRole("button",{name:"Check availability",exact:true}).click();
  await expect(page.getByRole("button",{name:"Submit",exact:true})).toBeEnabled({timeout:500});
  await page.getByRole("button",{name:"Submit",exact:true}).press("Enter");
  await page.getByRole("button",{name:"Check result",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Submission accepted"})).toBeVisible();
  expect((await new AxeBuilder({page}).include('.dsa-execution-panel').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  expect(creates).toHaveLength(2);
  await page.reload();
  await expect(page).toHaveURL(origin+"/published/api-en--1");
  await expect(page.getByRole("textbox",{name:"Your source code",exact:true})).toHaveValue("OWNED ACCEPTED FIXTURE");
  expect(creates).toHaveLength(2);
  await page.evaluate(async()=>{const m=await import("/__owned-auth.ts" as string);await m.endOwner();});
  await expect(page.getByRole("button",{name:"Submit",exact:true})).toBeDisabled();
  await page.screenshot({path:join(evidence,`${info.project.name}-direct-version.png`),fullPage:true});
  await writeFile(join(evidence,`${info.project.name}-result.json`),JSON.stringify({scope:"ACTUAL_MAIN_APP_FIREBASE_BROWSERROUTER_LOCAL_SYNTHETIC_BACKEND",configuration,createCount:creates.length,pageErrors:faults,publicSdkScripts,staffDenials,httpTimings,timingMeaning:'Local HTTP request duration; synthetic provider; real provider latency NOT_MEASURED',staffFixture:'ALWAYS_DENIED_CALLABLE_PROTOCOL',productionGoogleAppCheck:"NOT_RUN",sourceExecution:false},null,2)+"\n");
  expect(faults).toEqual([]);
});
test("roadmap discovers published DSA without restoring Practice navigation",async({page},info)=>{
  const faults:string[]=[];
  page.on("pageerror",e=>faults.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem("satsuniccode.editor","textarea");localStorage.setItem("satsuniccode.locale","en");});
  await page.goto(origin+"/roadmaps/dsa");
  const discovery=page.getByTestId("published-dsa-catalog");
  await expect(page.getByRole("heading",{name:"Published DSA problems",exact:true})).toHaveCount(0);
  const entry=discovery.getByRole("link",{name:/Synthetic test/});
  await expect(entry).toHaveAttribute("href","/published/api-en--1?lang=en");
  expect((await new AxeBuilder({page}).include('[data-testid="published-dsa-catalog"]').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  const hrefs=await page.getByRole("link").evaluateAll(nodes=>nodes.map(node=>node.getAttribute("href")??""));
  expect(hrefs.filter(href=>/^\/practice(?:\/|\?|$)/.test(href))).toEqual([]);
  await entry.focus();await page.keyboard.press('Enter');
  await expect(page).toHaveURL(origin+"/published/api-en--1?lang=en");
  await expect(page.getByRole("textbox",{name:"Your source code",exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox",{name:"Your source code",exact:true})).toBeVisible();
  expect(faults).toEqual([]);
  await page.screenshot({path:join(evidence,`${info.project.name}-roadmap-discovery.png`),fullPage:true});
});
test("actual roadmap discovery supports Vietnamese narrow expanded text",async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>localStorage.setItem('satsuniccode.locale','vi'));
  await page.goto(origin+'/roadmaps/dsa?lang=vi');
  const section=page.getByTestId('published-dsa-catalog');
  await expect(page.getByRole('heading',{name:'Bài DSA đã xuất bản',exact:true})).toHaveCount(0);
  await expect(section.getByRole('link',{name:/Kiểm thử giả lập/})).toHaveAttribute('href','/published/api-vi--1?lang=vi');
  await page.addStyleTag({content:'[data-testid="published-dsa-catalog"]{font-size:200%}[data-testid="published-dsa-catalog"] button{font-size:inherit}'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const accessibility=await new AxeBuilder({page}).include('[data-testid="published-dsa-catalog"]').withTags(['wcag2a','wcag2aa']).analyze();
  expect(accessibility.violations).toEqual([]);
  await page.screenshot({path:join(evidence,`${info.project.name}-discovery-vi-expanded.png`),fullPage:true});
  await writeFile(join(evidence,`${info.project.name}-discovery-a11y.json`),JSON.stringify({scope:'ACTUAL_APP_DISCOVERY_VI_390PX_200_PERCENT',violations:accessibility.violations},null,2)+'\n');
});
test("public site config remains server-fresh and falls back for missing malformed or denied reads",async({page},info)=>{
  process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:28613';process.env.GOOGLE_APPLICATION_CREDENTIALS='/dev/null';
  const db=new Firestore({projectId:'demo-dsa-ui-sdk',host:'127.0.0.1:28613',ssl:false}),config=db.doc('publicSiteConfig/current');
  const faults:string[]=[];page.on('pageerror',e=>faults.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('satsuniccode.locale','en'));
  const settle=async()=>{await expect(page.locator('.studio-public .monaco-editor')).toBeVisible({timeout:20000});await page.waitForLoadState('networkidle');};
  const visit=async()=>{await page.goto(origin+'/published/api-en--1');await settle();};
  try{
    await config.delete();await visit();await expect(page.getByRole('link',{name:'Roadmaps',exact:true}).first()).toBeVisible();
    const input=(label:string)=>({tracks:[],featured:[],navigation:[{path:'/roadmaps',label:{en:label,vi:label}}]});
    await config.set({input:input('Owned navigation one')});await visit();
    await expect(page.getByRole('link',{name:'Owned navigation one',exact:true}).first()).toBeVisible();
    await config.set({input:input('Owned navigation two')});await page.reload();await settle();
    await expect(page.getByRole('link',{name:'Owned navigation two',exact:true}).first()).toBeVisible();
    await expect(page.getByRole('link',{name:'Owned navigation one',exact:true})).toHaveCount(0);
    await config.set({input:{unexpected:true}});await page.reload();await settle();await expect(page.getByRole('link',{name:'Roadmaps',exact:true}).first()).toBeVisible();
    // Inject a typed REST failure only for this public singleton, not a Rules claim.
    await config.set({input:input('Owned navigation denied')});
    await page.route('**/documents:batchGet*',route=>{
      if(route.request().postDataJSON()?.documents?.includes('projects/demo-dsa-ui-sdk/databases/(default)/documents/publicSiteConfig/current'))return route.fulfill({status:403,contentType:'application/json',headers:{'access-control-allow-origin':origin},body:JSON.stringify({error:{code:403,status:'PERMISSION_DENIED',message:'Owned demo injected denial'}})});
      return route.continue();
    });
    await page.reload();await settle();await expect(page.getByRole('link',{name:'Roadmaps',exact:true}).first()).toBeVisible();
    await expect(page.getByRole('link',{name:'Owned navigation denied',exact:true})).toHaveCount(0);
    expect(faults).toEqual([]);
    await writeFile(join(evidence,`${info.project.name}-site-config.json`),JSON.stringify({serverFreshReload:true,missingFallback:true,malformedFallback:true,deniedFallback:'INJECTED_REST_NOT_RULES_PROOF',pageErrors:faults},null,2)+'\n');
  }finally{await config.delete();await db.terminate();}
});
