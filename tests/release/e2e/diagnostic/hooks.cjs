const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const{attachReadDiagnostic}=require('./read-observer.cjs');
const{attachSampler}=require('./sampler.cjs');
const owners=new WeakMap();
function installDiagnosticHooks(test){
  test.beforeEach(async({page},info)=>{
    const dir=process.env.FEEDCODE_PRIVATE_DIAGNOSTIC_DIR,repo=process.env.FEEDCODE_PRIVATE_DIAGNOSTIC_REPO;
    if(!dir||!repo||!path.isAbsolute(dir)||!fs.statSync(dir).isDirectory())throw Error('PRIVATE_DIAGNOSTIC_DESTINATION_REQUIRED');
    const id=crypto.createHash('sha256').update(info.testId).digest('hex');
    const state={observer:null,sampler:null};owners.set(page,state);
    const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'manifest.json'),'utf8'));
    const sourceSeals={studio:manifest.sourceHashes['apps/web/src/studio/components/Management.tsx'],general:manifest.sourceHashes['apps/web/src/features/learner/useLearnerData.ts']};
    state.observer=await attachReadDiagnostic(page,path.join(dir,id+'.observer.json'),{repo,sourceSeals});
    state.sampler=await attachSampler(page,path.join(dir,id+'.sampler.json'));
  });
  test.afterEach(async({page})=>{
    const state=owners.get(page);if(!state)return;owners.delete(page);
    const settled=await Promise.allSettled([state.observer?.(),state.sampler?.()]);
    if(settled.some(x=>x.status==='rejected'))throw Error('PRIVATE_DIAGNOSTIC_CLEANUP_INCOMPLETE');
  });
}
module.exports={installDiagnosticHooks};
