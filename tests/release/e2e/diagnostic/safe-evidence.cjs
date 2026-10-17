const crypto=require('node:crypto');
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const STATES=new Set(['passed','failed','timedOut','skipped','interrupted']);
function safeResults(raw) {
  if(!raw||!Array.isArray(raw.suites))throw Error('RESULT_SCHEMA_INVALID');
  const rows=[];
  function walk(suite){
    for(const spec of suite.specs||[]){
      if(typeof spec.id!=='string'||typeof spec.file!=='string'||!Array.isArray(spec.tests))throw Error('RESULT_SCHEMA_INVALID');
      for(const test of spec.tests){
        if(!Array.isArray(test.results))throw Error('RESULT_SCHEMA_INVALID');
        const results=test.results.map(result=>{
          if(!STATES.has(result.status)||!Number.isFinite(result.duration)||result.duration<0||!Number.isSafeInteger(result.retry)||result.retry<0)throw Error('RESULT_SCHEMA_INVALID');
          return {status:result.status,durationMs:result.duration,retry:result.retry};
        });
        const sourceSpec=spec.file.split(/[\\/]/).at(-1);if(!/^[a-z0-9-]+\.spec\.ts$/.test(sourceSpec))throw Error('RESULT_SCHEMA_INVALID');rows.push({testIdHash:sha(spec.id),sourceSpec,results});
      }
    }
    for(const child of suite.suites||[])walk(child);
  }
  walk(raw);
  if(new Set(rows.map(r=>r.testIdHash)).size!==rows.length)throw Error('DUPLICATE_TEST_ID');
  if(rows.length>200)throw Error('RESULT_LIMIT');
  return {format:'read-diagnostic-results-v1',rows,globalErrorCount:Array.isArray(raw.errors)?raw.errors.length:0,rawSha256:sha(JSON.stringify(raw)),acceptance:'DIAGNOSTIC_ONLY'};
}
function summarizeReceipt(raw){
  if(!raw||!['PASSED','FAILED'].includes(raw.status)||!['general','general-studio'].includes(raw.lane)||raw.browser!=='chromium'||!Number.isFinite(raw.totalSeconds)||raw.totalSeconds<0)throw Error('RECEIPT_SCHEMA_INVALID');
  const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:null;
  return {status:raw.status,lane:raw.lane,browser:raw.browser,cleanup:raw.cleanup==='FREE_BIND_VERIFIED'?'FREE_BIND_VERIFIED':'NOT_VERIFIED',totalSeconds:raw.totalSeconds,inputDigest:digest(raw.inputDigest),endInputDigest:digest(raw.endInputDigest),rawSha256:sha(JSON.stringify(raw)),acceptance:'DIAGNOSTIC_ONLY'};
}
function matchesExpectedIdentity(discovered,results,expected) {
  if(!Array.isArray(expected)||!expected.length)return false;
  const identities=value=>(value?.rows||[]).map(({testIdHash,sourceSpec})=>({testIdHash,sourceSpec}));
  return JSON.stringify(identities(discovered))===JSON.stringify(expected)&&JSON.stringify(identities(results))===JSON.stringify(expected);
}
function assessCoverage(lane,results,telemetry) {
  const reasons=[];const expected=lane==='general'?77:lane==='general-studio'?31:null;
  if(!expected||!results||results.rows.length!==expected)reasons.push('TEST_COUNT_MISMATCH');
  const observedSpec=lane==='general'?'shared-layout.spec.ts':'studio-hardening.spec.ts';
  const monitored=(results?.rows||[]).filter(r=>r.sourceSpec===observedSpec);
  if(!monitored.length)reasons.push('OBSERVED_SPEC_MISSING');
  if((results?.rows||[]).some(r=>r.results.length!==1||r.results[0].retry!==0||['skipped','interrupted'].includes(r.results[0].status)))reasons.push('LANE_NOT_FULLY_EXECUTED_ONCE');
  if(results?.globalErrorCount)reasons.push('GLOBAL_TEST_ERROR');
  const required=new Set(monitored.flatMap(r=>[r.testIdHash+'.observer.json',r.testIdHash+'.sampler.json']));
  for(const file of required)if(!telemetry.has(file))reasons.push('TELEMETRY_MISSING');
  for(const[file,value]of telemetry) {
    if(!required.has(file))reasons.push('UNEXPECTED_TELEMETRY');
    if(value.coverage==='INCOMPLETE')reasons.push('TELEMETRY_INCOMPLETE');
  }
  return {coverage:reasons.length?'INCOMPLETE':'COLLECTED_DIAGNOSTIC_ONLY',reasons:[...new Set(reasons)],expectedTests:expected,observedTests:monitored.length,validTelemetryFiles:telemetry.size};
}
module.exports={safeResults,summarizeReceipt,sha,assessCoverage,matchesExpectedIdentity};
