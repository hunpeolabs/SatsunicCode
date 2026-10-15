// Offline generator. Reads the exact public audited SDK archive; never imports
// the SDK, runs package scripts, reads credentials, or creates provider resources.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),directory=path.resolve(process.argv[2]??'/private/tmp/feedcode-vercel-sdk-audit-3.8.0');
const version='3.8.0',integrity='sha512-2ib+Dl8WG898OBmtep33UtE6pGbvNA9WClT7NHqQ0tch1Lq1OjQ/gmfjDT32C3HvyPA4YBXoLiJDVWZXURQW8w==';
const archive=path.join(directory,'vercel-sandbox-'+version+'.tgz');
const tarBytes=fs.readFileSync(archive);
if('sha512-'+crypto.createHash('sha512').update(tarBytes).digest('base64')!==integrity)throw Error('SDK_ARCHIVE_INTEGRITY_MISMATCH');
const entries=cp.execFileSync('/usr/bin/tar',['-tzf',archive],{encoding:'utf8',maxBuffer:65536,timeout:10000}).trim().split('\n');
if(entries.some(p=>!p.startsWith('package/')||p.split('/').includes('..')))throw Error('SDK_ARCHIVE_PATH_MISMATCH');
const names=entries.filter(p=>p==='package/package.json'||/^package\/dist\/[a-zA-Z0-9_./-]+\.cjs$/.test(p)).sort();
const files={};
for(const entry of names){
  const bytes=cp.execFileSync('/usr/bin/tar',['-xOf',archive,entry],{maxBuffer:2097152,timeout:10000});
  if(entry==='package/package.json'){
    const pkg=JSON.parse(bytes.toString('utf8'));
    if(pkg.name!=='@vercel/sandbox'||pkg.version!==version)throw Error('SDK_METADATA_MISMATCH');
  }
  files[entry.slice('package/'.length)]=crypto.createHash('sha256').update(bytes).digest('hex');
}
const result={format:'vercel-sdk-source-pin-v1',package:'@vercel/sandbox',version,registryIntegrity:integrity,files};
fs.writeFileSync(path.join(root,'functions/src/execution/vercel-sdk-pin.generated.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({version,pinnedRuntimeFiles:names.length,providerCalls:0}));
