import {tmpdir} from "node:os";
import { createRequire as createRuntimeRequire } from "node:module";
const { assertAllocation, artifactDirectory } = createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
/** Read-only public-content rendering; no publication/provider/auth authority. */
import {test,expect} from '@playwright/test';
import {createServer,type ViteDevServer} from 'vite';
import react from '@vitejs/plugin-react';
import {readFile,writeFile,mkdir,mkdtemp,symlink,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../../',import.meta.url)),runtime=process.env.DSA_PUBLISHED_SDK_RUNTIME;
if (process.env.DSA_EDITORIAL_RUN !== "1") throw Error("OWNED_DEMO_OPT_IN_REQUIRED");
assertAllocation(runtime, "published");
const snapshot=join(runtime!,'app-source-snapshot'),origin='http://127.0.0.1:28614',evidence=artifactDirectory(join(root,'docs/evidence/dsa-execution-ui-v1/editorial'));
let server:ViteDevServer,fixture:string;
let changes:{slug:string;field:string;locale:'en'|'vi';appliedSourceAfter:string;registeredText:string}[];
test.beforeAll(async()=>{
 changes=JSON.parse(await readFile(join(root,'docs/evidence/first-production-release/dsa-editorial-manifest/ai-review/applied-content-fixes.json'),'utf8'));
 const seal=JSON.parse(await readFile(join(root,'docs/evidence/first-production-release/dsa-editorial-manifest/source-seal.json'),'utf8'));
 const registryPath='functions/src/execution/public-artifacts.generated.json';const registryBytes=await readFile(join(root,registryPath));
 expect(createHash('sha256').update(registryBytes).digest('hex')).toBe(seal.files[registryPath]);
 const registry=JSON.parse(registryBytes.toString());
 changes=changes.map(c=>{const a=registry.artifacts.find((a:{slug:string})=>a.slug===c.slug);expect(a[c.field][c.locale]).toContain(c.appliedSourceAfter);return {...c,registeredText:a[c.field][c.locale]};});
 const index=JSON.parse(await readFile(join(snapshot,'content/original/dsa/public-index.generated.json'),'utf8'));
 const bindings=Object.fromEntries(index.entries.filter((r:{slug:string})=>changes.some(c=>c.slug===r.slug)).map((r:{slug:string;revision:string;interface:string;hashFormat:string;publicArtifactHash:string})=>[r.slug,{slug:r.slug,revision:r.revision,interface:r.interface,hashFormat:r.hashFormat,publicArtifactHash:r.publicArtifactHash}]));
 fixture=await mkdtemp(join(tmpdir(),'feedcode-editorial-'));await symlink(join(root,'node_modules'),join(fixture,'node_modules'),'dir');await mkdir(evidence,{recursive:true});
 await writeFile(join(fixture,'index.html'),'<html><body><div id="root"></div><script type="module" src="/entry.jsx"></script></body></html>');
 await writeFile(join(fixture,'entry.jsx'),`
import React,{useEffect,useState} from 'react';import{createRoot}from'react-dom/client';
import{LanguageProvider}from ${JSON.stringify('/@fs'+join(snapshot,'apps/web/src/i18n.tsx'))};
import{loadDsaPublicArtifact}from ${JSON.stringify('/@fs'+join(snapshot,'apps/web/src/features/workspace/dsa-public-loader.ts'))};
import Content from ${JSON.stringify('/@fs'+join(snapshot,'apps/web/src/features/workspace/DsaProblemContent.tsx'))};
import ${JSON.stringify('/@fs'+join(snapshot,'apps/web/src/styles.css'))};import ${JSON.stringify('/@fs'+join(snapshot,'apps/web/src/features/workspace/dsa-workspace.css'))};
const bindings=${JSON.stringify(bindings)},slug=new URLSearchParams(location.search).get('slug');
document.body.dataset.theme='dark';function Preview(){const[value,setValue]=useState();useEffect(()=>{loadDsaPublicArtifact(bindings[slug]).then(setValue);},[]);return <main className="app dark"><section className="narrow"><p>Owned public content review only; unpublished, no execution.</p>{value?.ok?<Content artifact={value.artifact}/>:<p role="status">{value?'PUBLIC_LOAD_FAILED':'Loading owned review'}</p>}</section></main>;}createRoot(document.getElementById('root')).render(<LanguageProvider><Preview/></LanguageProvider>);
`);
 server=await createServer({root:fixture,configFile:false,plugins:[react()],cacheDir:join(fixture,'cache'),server:{host:'127.0.0.1',port:28614,strictPort:true,fs:{strict:true,allow:[fixture,join(snapshot,'apps/web'),join(snapshot,'packages'),join(snapshot,'content/original'),join(root,'node_modules')]}}});await server.listen();
});
test.afterAll(async()=>{await server?.close();if(fixture)await rm(fixture,{recursive:true,force:true});});
for(const width of [1280,390])test(`exact16 editorial fields EN/VI public rendering ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:900});const faults:string[]=[];page.on('pageerror',e=>faults.push(e.message));
 const verified=[];
 for(const [slug,locale] of [...new Set(changes.map(c=>`${c.slug}:${c.locale}`))].map(key=>key.split(':') as [string,'en'|'vi'])){
  await page.addInitScript(locale=>localStorage.setItem('satsuniccode.locale',locale),locale);await page.goto(origin+'?slug='+slug);
  for(const c of changes.filter(c=>c.slug===slug&&c.locale===locale)){
   const paragraph=page.locator('.dsa-review-prose').filter({hasText:c.appliedSourceAfter});await expect(paragraph).toBeVisible();
   expect(await paragraph.innerText()).toBe(c.registeredText);verified.push({slug,locale,field:c.field,sha256:createHash('sha256').update(c.registeredText).digest('hex')});
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:join(evidence,`${info.project.name}-${width}-${slug}-${locale}.png`),fullPage:true});
 }
 expect(verified).toHaveLength(16);expect(faults).toEqual([]);await writeFile(join(evidence,`${info.project.name}-${width}-verified.json`),JSON.stringify({scope:'ACTUAL_PUBLIC_CONTENT_COMPONENT_SEALED_DRAFT_ARTIFACTS',verified,pageErrors:faults,publication:'NOT_VERIFIED',provider:'NOT_RUN'},null,2)+'\n');
});
