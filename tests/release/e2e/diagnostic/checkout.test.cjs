'use strict';
// Local synthetic Git repositories only: no network, user repo mutation or app runtime.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');
const {assertDiagnosticBase}=require('./prepare.cjs');
function git(cwd,args){
  const result=spawnSync('git',['-c','protocol.allow=never','-c','protocol.file.allow=always','-c','user.name=Diagnostic Fixture','-c','user.email=diagnostic@example.invalid','-c','commit.gpgsign=false',...args],{cwd,encoding:'utf8',timeout:5000,maxBuffer:65536,env:{...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:os.devNull}});
  assert.equal(result.status,0,'LOCAL_GIT_FIXTURE_COMMAND_FAILED');
  return result.stdout.trim();
}
test('workflow checkout requests full ancestry without persisting credentials',()=>{
  const workflow=fs.readFileSync(path.join(__dirname,'release.yml'),'utf8');
  const checkout=workflow.match(/      - uses: actions\/checkout@[^\n]+\n([\s\S]*?)(?=      - uses:)/);
  assert(checkout);assert.match(checkout[1],/^          fetch-depth: 0$/m);assert.match(checkout[1],/^          persist-credentials: false$/m);
});
test('actual preflight fails in depth1 clone then passes when full checkout history is fetched',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'diagnostic-checkout-fixture-'));
  try {
    const source=path.join(root,'source'),clone=path.join(root,'clone');fs.mkdirSync(source);
    git(source,['init','--quiet']);fs.writeFileSync(path.join(source,'baseline.txt'),'base\n');git(source,['add','baseline.txt']);git(source,['commit','--quiet','-m','test: create synthetic base']);
    const base=git(source,['rev-parse','HEAD']);
    const relative='tests/release/e2e/diagnostic/example.cjs';fs.mkdirSync(path.dirname(path.join(source,relative)),{recursive:true});fs.writeFileSync(path.join(source,relative),'// private diagnostic fixture\n');git(source,['add',relative]);git(source,['commit','--quiet','-m','test: add synthetic packet']);
    git(root,['clone','--quiet','--depth','1','--no-tags',pathToFileURL(source).href,clone]);
    assert.equal(git(clone,['rev-parse','--is-shallow-repository']),'true');
    const missing=spawnSync('git',['cat-file','-e',base],{cwd:clone,stdio:'ignore',timeout:5000});assert.notEqual(missing.status,0);
    assert.throws(()=>assertDiagnosticBase(clone,base),/^Error: DIAGNOSTIC_BRANCH_SCOPE_CHANGED$/);
    // Full-history checkout (fetch-depth:0) fetches ancestors, including when an existing checkout was shallow.
    git(clone,['fetch','--quiet','--unshallow','--no-tags','origin']);
    assert.equal(git(clone,['rev-parse','--is-shallow-repository']),'false');git(clone,['cat-file','-e',base]);assert.doesNotThrow(()=>assertDiagnosticBase(clone,base));
    fs.writeFileSync(path.join(clone,'baseline.txt'),'changed\n');assert.throws(()=>assertDiagnosticBase(clone,base),/DIAGNOSTIC_BRANCH_SCOPE_CHANGED/);
    git(clone,['add','baseline.txt']);git(clone,['commit','--quiet','-m','test: reject source scope drift']);assert.throws(()=>assertDiagnosticBase(clone,base),/DIAGNOSTIC_BRANCH_SCOPE_CHANGED/);
  } finally {fs.rmSync(root,{recursive:true,force:true});}
});
