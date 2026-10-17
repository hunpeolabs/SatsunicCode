const fs = require('node:fs');
const {captureHostAnchor,validHostClock}=require('./host-clock.cjs');
const os = require('node:os');
const { performance } = require('node:perf_hooks');
const KEY = '__feedcode_read_diag_lag_v1';
const LIMIT = 600;
function installBrowserProbe() {
  if (window !== window.top) return;
  const key = '__feedcode_read_diag_lag_v1';
  if (Object.hasOwn(window, key)) return;
  const rows = []; let dropped = 0, expected = performance.now() + 1000;
  const missedAttach = document.readyState !== 'loading';
  const timer = setInterval(() => {
    const now = performance.now();
    if (rows.length < 600) rows.push({ pageTimeMs: now, lagMs: Math.max(0, now - expected) });
    else dropped++;
    expected = now + 1000;
  }, 1000);
  Object.defineProperty(window, key, { configurable: true, value: () => {
    clearInterval(timer); delete window[key];
    return { scope: 'CURRENT_TOP_DOCUMENT_ONLY', missedAttach, dropped, rows };
  } });
}
function bounded(work, ms = 1000) {
  let timer;
  return Promise.race([Promise.resolve().then(work), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('SAMPLE_DEADLINE')), ms); })]).finally(() => clearTimeout(timer));
}
function exact(value, keys) {
  return value && !Array.isArray(value) && Object.keys(value).sort().join(',') === [...keys].sort().join(',');
}
const numeric = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
function validateSamplerReport(value) {
  if(!validHostClock(value?.hostClock))return false;
  if (!exact(value, ['format','hostClock','coverage','reasons','nodeRows','nodeDropped','browser','clockRelationship','cleanup'])) return false;
  if (value.format !== 'read-diagnostic-sampler-v1' || !['CAPTURED','INCOMPLETE'].includes(value.coverage) || value.clockRelationship !== 'DISTINCT_CLOCKS_NO_DIRECT_SUBTRACTION' || !['PASSED','FAILED'].includes(value.cleanup)) return false;
  const reasons = ['INSTALL_FAILED','SAMPLE_FAILED','NODE_CAP','COLLECT_FAILED','BROWSER_SCHEMA','BROWSER_MISSED_ATTACH','BROWSER_CAP'];
  if (!Array.isArray(value.reasons) || value.reasons.some(x => !reasons.includes(x)) || !Number.isSafeInteger(value.nodeDropped) || value.nodeDropped < 0) return false;
  if (!Array.isArray(value.nodeRows) || value.nodeRows.length > LIMIT || value.nodeRows.some(row => !exact(row,['hostTimeMs','lagMs','cpuUserMicros','cpuSystemMicros','rssBytes','freeMemoryBytes','load1']) || Object.values(row).some(x=>!numeric(x)))) return false;
  if (value.coverage === 'CAPTURED' && (value.reasons.length || value.cleanup !== 'PASSED' || value.nodeDropped)) return false;
  let lastHost = -1;
  for (const row of value.nodeRows) { if (row.hostTimeMs < lastHost) return false; lastHost = row.hostTimeMs; }
  const b = value.browser;
  if (b === null) return value.coverage === 'INCOMPLETE';
  if (!exact(b,['scope','missedAttach','dropped','rows']) || b.scope !== 'CURRENT_TOP_DOCUMENT_ONLY' || typeof b.missedAttach !== 'boolean' || !Number.isSafeInteger(b.dropped) || b.dropped < 0 || !Array.isArray(b.rows) || b.rows.length > LIMIT) return false;
  if (value.coverage === 'CAPTURED' && (b.missedAttach || b.dropped)) return false;
  let previous = -1;
  for (const row of b.rows) {
    if (!exact(row,['pageTimeMs','lagMs']) || !numeric(row.pageTimeMs) || !numeric(row.lagMs) || row.pageTimeMs < previous) return false;
    previous = row.pageTimeMs;
  }
  return true;
}
async function attachSampler(page, output, deps = {}) {
  const now = deps.now || (() => performance.now());
  const cpu = deps.cpu || (() => process.cpuUsage());
  const memory = deps.memory || (() => process.memoryUsage().rss);
  const free = deps.free || (() => os.freemem());
  const load = deps.load || (() => os.loadavg()[0]);
  const {start,hostClock} = captureHostAnchor(now), rows = [], reasons = new Set();
  let lastCPU=cpu(), expected=now()+1000, dropped=0, closed=false, disposal;
  try { await bounded(() => page.addInitScript(installBrowserProbe)); }
  catch { reasons.add('INSTALL_FAILED'); }
  const sample = () => {
    if (closed) return;
    try {
      const current=now(), use=cpu();
      const row={hostTimeMs:current-start,lagMs:Math.max(0,current-expected),cpuUserMicros:use.user-lastCPU.user,cpuSystemMicros:use.system-lastCPU.system,rssBytes:memory(),freeMemoryBytes:free(),load1:load()};
      if(Object.values(row).some(x=>!numeric(x))) throw Error('INVALID_SAMPLE');
      if(rows.length<LIMIT) rows.push(row); else {dropped++;reasons.add('NODE_CAP');}
      expected=current+1000;lastCPU=use;
    } catch {reasons.add('SAMPLE_FAILED');}
  };
  const timer=(deps.setInterval||setInterval)(sample,1000);
  return () => {
    if(disposal)return disposal;
    closed=true;(deps.clearInterval||clearInterval)(timer);
    disposal=(async()=>{
      let browser=null, cleanup='PASSED';
      try { browser=await bounded(()=>page.evaluate(key=>window[key]?.() ?? null,KEY)); }
      catch {reasons.add('COLLECT_FAILED');cleanup='FAILED';}
      const candidate={format:'read-diagnostic-sampler-v1',hostClock,coverage:'INCOMPLETE',reasons:[],nodeRows:rows,nodeDropped:dropped,browser,clockRelationship:'DISTINCT_CLOCKS_NO_DIRECT_SUBTRACTION',cleanup};
      if(!validateSamplerReport(candidate)){reasons.add('BROWSER_SCHEMA');browser=null;}
      if(browser?.missedAttach)reasons.add('BROWSER_MISSED_ATTACH');
      if(browser?.dropped)reasons.add('BROWSER_CAP');
      if(browser===null)reasons.add('COLLECT_FAILED');
      const report={...candidate,browser,reasons:[...reasons],coverage:reasons.size?'INCOMPLETE':'CAPTURED'};
      if(!validateSamplerReport(report))throw Error('SAMPLER_SCHEMA_REJECTED');
      fs.writeFileSync(output,JSON.stringify(report)+'\n',{flag:'wx',mode:0o600});
      return report;
    })();return disposal;
  };
}
module.exports={attachSampler,validateSamplerReport,installBrowserProbe};
