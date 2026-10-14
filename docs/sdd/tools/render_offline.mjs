// Rasterize generated vector data only. No browser, HTML/JS execution or network.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let sharp;
try{sharp=require('sharp');}catch{if(!process.env.SDD_SHARP_MODULE)throw Error('Set SDD_SHARP_MODULE to the local Sharp module path; no package is downloaded.');sharp=require(process.env.SDD_SHARP_MODULE);}
const root=process.argv[2]??'docs/sdd',output=`${root}/evidence/renders`;
fs.mkdirSync(output,{recursive:true});const results=[];
for(const name of fs.readdirSync(`${root}/diagrams`).filter(x=>x.endsWith('.html')).sort()){
 const html=fs.readFileSync(`${root}/diagrams/${name}`,'utf8');
 const raw=html.match(/<svg\b[\s\S]*?<\/svg>/)?.[0];if(!raw)throw Error(`No SVG ${name}`);
 // Input is our generated SVG; fail on active content/resources before parsing.
 if(/<!DOCTYPE|<!ENTITY|\bhref\s*=|<(script|image|foreignObject|use)\b|\bon\w+\s*=|https?:|@import|url\(\s*[^#]/i.test(raw.replace(/xmlns="[^"]*"/g,'')))throw Error(`Active/external vector resource in ${name}`);
 const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
 const vars=Object.fromEntries([...css.matchAll(/--([\w-]+):([^;}]+)/g)].slice(0,12).map(m=>[m[1],m[2]]));
 let svg=raw.replace(/var\(--([\w-]+)\)/g,(_,k)=>{if(!(k in vars))throw Error(`Missing token ${k}`);return vars[k];});
 const style=`<style>.name{font-family:Arial,sans-serif;font-size:12px;font-weight:600;fill:${vars.ink}}.sub{font-family:monospace;font-size:9px;fill:${vars.muted}}.tag,.label{font-family:monospace;font-size:8px;fill:${vars.muted}}.group{font-family:Arial,sans-serif;font-size:14px;font-weight:600;fill:${vars.muted}}</style>`;
 svg=svg.replace('</defs>',`</defs>${style}<rect x="0" y="0" width="1280" height="720" fill="${vars.paper}"/>`);
 const target=`${output}/${path.basename(name,'.html')}.png`;
 await sharp(Buffer.from(svg)).png().toFile(target);
 const meta=await sharp(target).metadata();if(meta.width!==1280||meta.height!==720)throw Error(`Unexpected raster bounds ${name}`);
 results.push({diagram:name,source_html_sha256:createHash('sha256').update(html).digest('hex'),png_sha256:createHash('sha256').update(fs.readFileSync(target)).digest('hex'),png:path.relative(root,target),width:meta.width,height:meta.height,renderer:'local Sharp/libvips SVG, no browser',font:'local Arial/monospace raster fallback',status:'RENDERED'});
}
fs.writeFileSync(`${root}/evidence/offline-render.json`,JSON.stringify(results,null,2)+'\n');console.log(`Rendered ${results.length} offline vectors`);
