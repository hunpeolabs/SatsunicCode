import {createRequire as createRuntimeRequire} from "node:module";
const {artifactDirectory}=createRuntimeRequire(import.meta.url)("../release/e2e/runtime.cjs");
import {tmpdir} from "node:os";
/** Shared ContentView rights preview projection, not modern publication/actor proof. */
import {test,expect} from '@playwright/test';
import {createServer,type ViteDevServer} from 'vite';
import react from '@vitejs/plugin-react';
import AxeBuilder from '@axe-core/playwright';
import {readFile,writeFile,mkdtemp,symlink,mkdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url)),port=28614,origin=`http://127.0.0.1:${port}`;
const evidence=artifactDirectory(join(root,'docs/evidence/dsa-execution-ui-v1/rights'));
const expected={en:'Rights to use and publish this content have been confirmed.',vi:'Đã xác nhận quyền sử dụng và xuất bản nội dung.'};
const manifestPath='docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json';
const wanted='b363ee40649dfbe99eec1fc1b924cc3348e9eb846bc367ccc69faca9d04549de';
let server:ViteDevServer,fixture:string;
test.beforeAll(async()=>{
 const bytes=await readFile(join(root,manifestPath));expect(createHash('sha256').update(bytes).digest('hex')).toBe(wanted);
 const m=JSON.parse(bytes.toString());expect(m.records).toHaveLength(900);
 for(const row of m.records){expect(row.input.rights).toBe(expected[row.input.locale as 'en'|'vi']);expect(row.source.path).toMatch(/^content\/original\//);}
 const p=JSON.parse(await readFile(join(root,'docs/evidence/first-production-release/dsa-editorial-execution-v1/manifest.json'),'utf8'));
 expect(m.records.map((r:{source:unknown})=>r.source)).toEqual(p.records.map((r:{source:unknown})=>r.source));
 const previews=Object.fromEntries(['en','vi'].map(locale=>{const input=m.records.find((r:{input:{locale:string}})=>r.input.locale===locale).input;return [locale,{...input,body:'Owned metadata preview projection.',examples:[],constraints:'',starters:[],relatedIds:[]}];}));
 fixture=await mkdtemp(join(tmpdir(),'feedcode-rights-'));await symlink(join(root,'node_modules'),join(fixture,'node_modules'),'dir');await mkdir(evidence,{recursive:true});
 await writeFile(join(fixture,'index.html'),'<html><body><div id="root"></div><script type="module" src="/entry.jsx"></script></body></html>');
 await writeFile(join(fixture,'entry.jsx'),`
import React from'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';
import ContentView from ${JSON.stringify('/@fs'+join(root,'apps/web/src/studio/ContentView.tsx'))};import{LanguageProvider}from ${JSON.stringify('/@fs'+join(root,'apps/web/src/i18n.tsx'))};
import ${JSON.stringify('/@fs'+join(root,'apps/web/src/styles.css'))};import ${JSON.stringify('/@fs'+join(root,'apps/web/src/studio/studio.css'))};
const locale=new URLSearchParams(location.search).get('locale')??'en',previews=${JSON.stringify(previews)};localStorage.setItem('satsuniccode.locale',locale);document.body.dataset.theme='dark';
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/?lang='+locale]}><LanguageProvider><main className="app dark"><section className="narrow studio-public"><ContentView input={previews[locale]}/></section></main></LanguageProvider></MemoryRouter>);
`);
 server=await createServer({root:fixture,configFile:false,plugins:[react()],cacheDir:join(fixture,'cache'),server:{host:'127.0.0.1',port,strictPort:true,fs:{strict:true,allow:[fixture,join(root,'apps/web/src'),join(root,'packages'),join(root,'node_modules')]}}});await server.listen();
 await writeFile(join(evidence,'generated-coverage.json'),JSON.stringify({manifestSha256:wanted,recordsChecked:900,localeCounts:{en:450,vi:450},rights:expected,recordSourceUnchanged:true,scope:'SHARED_CONTENTVIEW_PREVIEW_PROJECTION_NOT_MODERN_DSA_ROUTE'},null,2)+'\n');
});
test.afterAll(async()=>{await server?.close();if(fixture)await rm(fixture,{recursive:true,force:true});});
for(const locale of ['en','vi'] as const)for(const width of [1280,390])test(`public rights ${locale} ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});const faults:string[]=[];page.on('pageerror',e=>faults.push(e.message));
 await page.goto(origin+'?locale='+locale);await expect(page.locator('html')).toHaveAttribute('lang',locale);const summary=page.getByText(locale==='en'?'Source & rights':'Nguồn & quyền sử dụng',{exact:true});await summary.focus();await page.keyboard.press('Enter');
 await expect(page.getByText(expected[locale],{exact:true})).toBeVisible();
 const content=await page.locator('.studio-content-view').innerText();expect(content).not.toMatch(/content\/original|\.ts\b|Independently authored|Nguồn:|Source:/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect((await new AxeBuilder({page}).include('.studio-content-view').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);expect(faults).toEqual([]);
 await page.screenshot({path:join(evidence,`${locale}-${width}.png`),fullPage:true});
});
