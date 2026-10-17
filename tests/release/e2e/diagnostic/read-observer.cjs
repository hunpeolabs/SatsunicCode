'use strict';
// Private preparation only. No browser/API patches, application writes or acceptance claim.
const fs = require('node:fs');
const {captureHostAnchor,validHostClock}=require('./host-clock.cjs');
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const STUDIO_OPS = ['listStudioAudit', 'getStudioCommunityCase'];
const OPS = [...STUDIO_OPS, 'getLearnerDashboard', 'getLearningProgress'];
const CODES = ['cancelled','unknown','invalid-argument','deadline-exceeded','not-found','already-exists','permission-denied','resource-exhausted','failed-precondition','aborted','out-of-range','unimplemented','internal','unavailable','data-loss','unauthenticated'].map(x => 'functions/' + x).concat(['account/timeout','account/offline','studio/offline','studio/not-configured']);
const BINDING = '__feedcode_private_read_diagnostic_v1';
const PATHS = {
  studio: '/src/studio/components/Management.tsx',
  general: '/src/features/learner/useLearnerData.ts',
};
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const finite = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const exactKeys = (x, keys) => x && !Array.isArray(x) && Object.keys(x).sort().join(',') === [...keys].sort().join(',');
const REASONS = new Set(['EVENT_LIMIT','COMMAND_CAP','EVENT_SCHEMA_OR_HANDLER_FAILED','DUPLICATE_CDP_REQUEST','DUPLICATE_PW_REQUEST','REQUEST_CAP','MISSING_PW_REQUEST','DUPLICATE_OR_LATE_PW_RESPONSE','INVALID_STATUS','DUPLICATE_PW_TERMINAL','MISSING_PW_RESPONSE','MISSING_PW_TIMING','INVALID_CDP_REQUEST','UNEXPECTED_REDIRECT','MISSING_CDP_REQUEST','DUPLICATE_OR_LATE_CDP_RESPONSE','INVALID_CDP_RESPONSE','DUPLICATE_CDP_TERMINAL','INVALID_CDP_TERMINAL','MISSING_CDP_RESPONSE','INVALID_BINDING_SIZE','INVALID_BINDING_JSON','SCOPE_EVALUATION_FAILED','INVALID_BINDING_SCHEMA','INVALID_BINDING_OPERATION','CAPTURE_BEFORE_VERIFIED_BIND','UNKNOWN_OPERATION','SOURCE_SEAL_MISMATCH','LOADER_DEFINITION_NOT_VERIFIED','ANCHOR_NOT_UNIQUE','ACTIVE_GENERAL_GUARD_NOT_VERIFIED','BREAKPOINT_RELOCATED','REMOVE_BREAKPOINT_FAILED','DUPLICATE_SCRIPT_EVENT','BIND_CAP','BIND_FAILED_OR_TIMED_OUT','UNEXPECTED_DEBUGGER_PAUSE','RESUME_FAILED','MISSING_PW_TERMINAL','MISSING_CDP_TERMINAL','OBSERVED_OPERATION_NOT_BOUND','OBSERVED_LOADER_NOT_VERIFIED','NETWORK_STREAM_COUNT_MISMATCH','CLEANUP_PENDING_FAILED','CLEANUP_BINDING_FAILED','CLEANUP_DEBUGGER_FAILED','CLEANUP_NETWORK_FAILED','CLEANUP_DETACH_FAILED','SESSION_CREATE_FAILED','CDP_SETUP_FAILED']);
REASONS.add('SOURCE_MAP_NOT_VERIFIED');
// Pure validator for an allowlist-only artifact collector. Never echoes rejected values.
function validateDiagnosticReport(r) {
  const fail = () => { throw Error('INVALID_DIAGNOSTIC_REPORT'); };
  if(!validHostClock(r?.hostClock))fail();
  if (!exactKeys(r,['format','hostClock','acceptance','absenceProof','scope','pairing','coverage','incompleteReasons','cleanup','dropped','rows']) || r.format !== 'feedcode-private-read-observer-v1' || r.acceptance !== 'DIAGNOSTIC_ONLY' || r.absenceProof !== false || r.scope !== 'DEFAULT_PAGE_ONLY_EXTRA_PAGES_UNOBSERVED' || r.pairing !== 'CDP_AND_PLAYWRIGHT_AND_HOOK_UNCORRELATED') fail();
  if (!['INCOMPLETE','NOT_BOUND','CAPTURED_CODE_DIAGNOSTIC_ONLY','BOUND_WITHOUT_CAPTURE_NOT_ABSENCE_PROOF'].includes(r.coverage) || !Array.isArray(r.incompleteReasons) || r.incompleteReasons.some(x=>!REASONS.has(x)) || new Set(r.incompleteReasons).size !== r.incompleteReasons.length || !Number.isSafeInteger(r.dropped) || r.dropped < 0 || !Array.isArray(r.rows) || r.rows.length > 1000) fail();
  if ((r.incompleteReasons.length > 0) !== (r.coverage === 'INCOMPLETE') || (r.dropped > 0 && !r.incompleteReasons.includes('EVENT_LIMIT'))) fail();
  if (!exactKeys(r.cleanup,['pending','binding','debugger','network','detach']) || Object.values(r.cleanup).some(x=>!['NOT_RUN','PASSED','FAILED_OR_TIMED_OUT'].includes(x))) fail();
  for (const x of r.rows) {
    if (!finite(x?.hostElapsedMs)) fail();
    let keys=['hostElapsedMs','kind'];
    if (x.kind === 'observer_bound') {
      keys.push('scope','scriptSha256','originalSourceSha256','lineNumber','columnNumber');
      if (!['studio','general'].includes(x.scope) || !/^[a-f0-9]{64}$/.test(x.scriptSha256) || !/^[a-f0-9]{64}$/.test(x.originalSourceSha256) || !Number.isSafeInteger(x.lineNumber) || x.lineNumber < 0 || !Number.isSafeInteger(x.columnNumber) || x.columnNumber < 0) fail();
    } else if (x.kind === 'active_catch') {
      keys.push('scope','op','code','pageTimeMs','pairing');
      if (!['studio','general'].includes(x.scope) || !finite(x.pageTimeMs) || !(CODES.includes(x.code)||x.code==='OTHER_ERROR_CODE') || x.pairing!=='NOT_CORRELATED_TO_NETWORK_REQUEST') fail();
      if (x.scope==='general') { keys.push('generation'); if (x.op!=='UNKNOWN_OPERATION' || !Number.isSafeInteger(x.generation)||x.generation<1) fail(); }
      else if(!STUDIO_OPS.includes(x.op)) fail();
    } else {
      keys.push('clock','op','requestOrdinal');
      if (!['request','response','finished','failed'].includes(x.kind) || !['CDP','PLAYWRIGHT'].includes(x.clock) || !OPS.includes(x.op) || !Number.isSafeInteger(x.requestOrdinal)||x.requestOrdinal<1||x.requestOrdinal>1000) fail();
      if(x.clock==='CDP'){ keys.push('protocolSeconds'); if(!finite(x.protocolSeconds)) fail(); }
      if(x.kind==='response'){ keys.push('status'); if(!Number.isInteger(x.status)||x.status<100||x.status>599) fail(); }
      if(x.clock==='CDP'&&x.kind==='finished'){ keys.push('encodedBytes'); if(!finite(x.encodedBytes)) fail(); }
      if(x.clock==='PLAYWRIGHT'&&['finished','failed'].includes(x.kind)){ keys.push('timingMs'); if(!x.timingMs||Array.isArray(x.timingMs)||Object.keys(x.timingMs).some(k=>!['requestStart','responseStart','responseEnd'].includes(k))||Object.values(x.timingMs).some(v=>!finite(v))) fail(); }
    }
    if(!exactKeys(x,keys)) fail();
  }
  return true;
}
function endpoint(url) {
  try {
    const u = new URL(url), op = u.pathname.split('/').at(-1);
    return u.origin === 'http://127.0.0.1:5001' && !u.username && !u.password && !u.search && !u.hash && OPS.includes(op) && u.pathname === '/demo-satsuniccode/us-central1/' + op ? op : null;
  } catch { return null; }
}
async function bounded(work, ms) {
  if (ms <= 0) throw Error('OBSERVER_DEADLINE');
  let timer;
  try { return await Promise.race([Promise.resolve().then(work), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('OBSERVER_DEADLINE')), ms); })]); }
  finally { clearTimeout(timer); }
}
// Inline source-map only: never fetch external maps or prewarm Vite. The driver
// supplies immutable ORIGINAL source hashes. Generated hashes are provenance,
// not a claim that the platform-dependent transform was pinned in advance.
function mappedAnchor(scriptSource, kind, repo, expectedHash) {
  const fail = () => { throw Error('SOURCE_MAP_NOT_VERIFIED'); };
  if (typeof scriptSource!=='string'||scriptSource.length>4000000) fail();
  const directives=[...scriptSource.matchAll(/\/\/[#@]\s*sourceMappingURL=([^\r\n]*)/g)];
  if(directives.length!==1) fail();
  const data=/^data:application\/json(?:;charset=utf-8)?;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(directives[0][1].trim());
  if(!data) fail();
  const bytes=Buffer.from(data[1],'base64');
  if(bytes.toString('base64').replace(/=+$/,'')!==data[1].replace(/=+$/,'')) fail();
  const map=JSON.parse(bytes.toString('utf8'));
  if(map.version!==3||map.sections||!Array.isArray(map.sources)||!Array.isArray(map.sourcesContent)||map.sources.length!==map.sourcesContent.length||map.sources.length<1||map.sources.length>16||typeof map.mappings!=='string'||map.mappings.length>2000000||(map.sourceRoot!==undefined&&typeof map.sourceRoot!=='string')) fail();
  const relative='apps/web'+PATHS[kind], base=PATHS[kind].split('/').at(-1);
  const allowed=new Set([relative,PATHS[kind],base,repo.replace(/\/$/,'')+'/'+relative]);
  const matches=map.sources.map((s,i)=>({s,i})).filter(({s,i})=>typeof s==='string'&&allowed.has((map.sourceRoot||'')+s)&&typeof map.sourcesContent[i]==='string'&&sha(map.sourcesContent[i])===expectedHash);
  if(matches.length!==1) fail();
  const sourceIndex=matches[0].i, original=map.sourcesContent[sourceIndex];
  let index, token;
  if(kind==='studio') {
    token='setError';const anchor='setError(studioReadError(failure, en));';index=original.indexOf(anchor);
    if(index<0||original.indexOf(anchor,index+1)!==-1) fail();
  } else {
    token='setState';const guard=/catch\s*\(error\)\s*\{\s*if\s*\(request\s*===\s*version\.current\s*&&\s*auth\.currentUser\?\.uid\s*===\s*uid\)\s*setState\(/g;
    const locations=[...original.matchAll(guard)];if(locations.length!==1) fail();
    index=locations[0].index+locations[0][0].lastIndexOf('setState(');
  }
  const before=original.slice(0,index), targetLine=before.split('\n').length-1,targetColumn=before.length-before.lastIndexOf('\n')-1;
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function decode(segment) {
    const values=[];let value=0,factor=1,continuing=false;
    for(const char of segment){const digit=alphabet.indexOf(char);if(digit<0)fail();value+=(digit&31)*factor;if(!Number.isSafeInteger(value)||value>0x7fffffff)fail();continuing=!!(digit&32);if(continuing){factor*=32;}else{values.push((value&1)?-Math.floor(value/2):Math.floor(value/2));value=0;factor=1;}}
    if(continuing||![1,4,5].includes(values.length))fail();return values;
  }
  let priorSource=0,priorLine=0,priorColumn=0,count=0;const positions=[];
  const lines=map.mappings.split(';');
  if(lines.length>100000)fail();
  for(let line=0;line<lines.length;line++){
    let column=0;
    for(const segment of lines[line].split(',')){
      if(!segment)continue;if(++count>100000)fail();const v=decode(segment);column+=v[0];if(column<0||!Number.isSafeInteger(column))fail();
      if(v.length===1)continue;priorSource+=v[1];priorLine+=v[2];priorColumn+=v[3];
      if(priorSource<0||priorSource>=map.sources.length||priorLine<0||priorColumn<0)fail();
      if(priorSource===sourceIndex&&priorLine===targetLine&&priorColumn===targetColumn)positions.push({lineNumber:line,columnNumber:column});
    }
  }
  if(positions.length!==1)fail();
  const position=positions[0],generatedLine=scriptSource.split('\n')[position.lineNumber];
  if(!generatedLine||generatedLine.slice(position.columnNumber,position.columnNumber+token.length)!==token)fail();
  return {...position,originalSourceSha256:expectedHash};
}
async function attachReadObserver(page, output, { repo, sourceSeals, commandMs = 1000, cleanupMs = 2000 } = {}) {
  if (process.env.GCLOUD_PROJECT !== 'demo-satsuniccode' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') throw Error('LOCAL_DEMO_REQUIRED');
  if (!Number.isInteger(commandMs) || commandMs < 1 || commandMs > 1000 || !Number.isInteger(cleanupMs) || cleanupMs < 1 || cleanupMs > 2000) throw Error('INVALID_LIMITS');
  if (typeof repo!=='string'||!repo.startsWith('/')||!exactKeys(sourceSeals,Object.keys(PATHS))||Object.values(sourceSeals).some(x=>typeof x!=='string'||!/^[a-f0-9]{64}$/.test(x))) throw Error('ORIGINAL_SOURCE_SEALS_REQUIRED');
  const {start,hostClock} = captureHostAnchor(), rows = [], reasons = new Set(), jobs = new Set(), commands = new Set();
  const pwRequests = new Map(), cdpRequests = new Map(), ignoredCdpRequests = new Set(), scriptIds = new Set(), bound = new Set();
  const observedOps = new Set();
  const cleanup = { pending: 'NOT_RUN', binding: 'NOT_RUN', debugger: 'NOT_RUN', network: 'NOT_RUN', detach: 'NOT_RUN' };
  let client, closed = false, finalized = false, disposing, dropped = 0, pwOrdinal = 0, cdpOrdinal = 0;
  const write = row => { if (finalized) return; if (rows.length < 1000) rows.push({ hostElapsedMs: performance.now() - start, ...row }); else { dropped++; reasons.add('EVENT_LIMIT'); } };
  const incomplete = reason => { if (!finalized) reasons.add(reason); };
  const send = (method, args, ms = commandMs) => {
    if (commands.size >= 8) { incomplete('COMMAND_CAP'); return Promise.reject(Error('COMMAND_CAP')); }
    let task;
    task = Promise.resolve().then(() => client.send(method, args));
    commands.add(task); task.then(() => commands.delete(task), () => commands.delete(task));
    return bounded(() => task, ms);
  };
  const safe = fn => event => { if (closed) return; try { fn(event); } catch { incomplete('EVENT_SCHEMA_OR_HANDLER_FAILED'); } };
  function newRequest(map, key, op, clock) {
    observedOps.add(op);
    if (map.has(key)) { incomplete('DUPLICATE_' + clock + '_REQUEST'); return null; }
    if (map.size >= 1000) { incomplete('REQUEST_CAP'); return null; }
    const item = { op, requestOrdinal: clock === 'CDP' ? ++cdpOrdinal : ++pwOrdinal, response: false, terminal: false };
    map.set(key, item); return item;
  }
  const onPwRequest = safe(req => {
    const op = endpoint(req.url()); if (!op || req.method() !== 'POST') return;
    const item = newRequest(pwRequests, req, op, 'PW');
    if (item) write({ kind: 'request', clock: 'PLAYWRIGHT', op, requestOrdinal: item.requestOrdinal });
  });
  const onPwResponse = safe(res => {
    const req = res.request(), op = endpoint(req.url()); if (!op || req.method() !== 'POST') return;
    const item = pwRequests.get(req);
    if (!item) { incomplete('MISSING_PW_REQUEST'); return; }
    if (item.response || item.terminal) { incomplete('DUPLICATE_OR_LATE_PW_RESPONSE'); return; }
    const status = res.status(); if (!Number.isInteger(status) || status < 100 || status > 599) { incomplete('INVALID_STATUS'); return; }
    item.response = true; write({ kind: 'response', clock: 'PLAYWRIGHT', op, requestOrdinal: item.requestOrdinal, status });
  });
  function pwTerminal(req, failed) {
    const op = endpoint(req.url()); if (!op || req.method() !== 'POST') return;
    const item = pwRequests.get(req); if (!item) { incomplete('MISSING_PW_REQUEST'); return; }
    if (item.terminal) { incomplete('DUPLICATE_PW_TERMINAL'); return; }
    item.terminal = true;
    if (!failed && !item.response) incomplete('MISSING_PW_RESPONSE');
    const timing = {}, raw = req.timing();
    for (const key of ['requestStart','responseStart','responseEnd']) {
      if (finite(raw[key])) timing[key] = raw[key];
      else if (!failed) incomplete('MISSING_PW_TIMING');
    }
    write({ kind: failed ? 'failed' : 'finished', clock: 'PLAYWRIGHT', op, requestOrdinal: item.requestOrdinal, timingMs: timing });
  }
  const onPwFinished = safe(req => pwTerminal(req, false)), onPwFailed = safe(req => pwTerminal(req, true));
  const onCdpRequest = safe(e => {
    const op = endpoint(e.request?.url); if (!op) return;
    // CORS preflight uses the same URL. Its response must not be mistaken for
    // a POST whose request event is missing. IDs remain private in memory.
    if (e.request?.method !== 'POST') {
      if (typeof e.requestId === 'string') {
        if (ignoredCdpRequests.size >= 1000) incomplete('REQUEST_CAP');
        else ignoredCdpRequests.add(e.requestId);
      }
      return;
    }
    if (typeof e.requestId !== 'string' || !finite(e.timestamp)) { incomplete('INVALID_CDP_REQUEST'); return; }
    const item = newRequest(cdpRequests, e.requestId, op, 'CDP');
    if (e.redirectResponse) incomplete('UNEXPECTED_REDIRECT');
    if (item) write({ kind: 'request', clock: 'CDP', op, requestOrdinal: item.requestOrdinal, protocolSeconds: e.timestamp });
  });
  const onCdpResponse = safe(e => {
    if (ignoredCdpRequests.has(e.requestId)) return;
    const op = endpoint(e.response?.url), item = cdpRequests.get(e.requestId);
    if (!item) { if (op) incomplete('MISSING_CDP_REQUEST'); return; }
    if (item.response || item.terminal) { incomplete('DUPLICATE_OR_LATE_CDP_RESPONSE'); return; }
    if (op !== item.op || !finite(e.timestamp) || !Number.isInteger(e.response.status) || e.response.status < 100 || e.response.status > 599) { incomplete('INVALID_CDP_RESPONSE'); return; }
    item.response = true; write({ kind: 'response', clock: 'CDP', op, requestOrdinal: item.requestOrdinal, protocolSeconds: e.timestamp, status: e.response.status });
  });
  function cdpTerminal(e, failed) {
    const item = cdpRequests.get(e.requestId); if (!item) return; // Unrelated requests have no URL here.
    if (item.terminal) { incomplete('DUPLICATE_CDP_TERMINAL'); return; }
    item.terminal = true;
    if (!finite(e.timestamp) || (!failed && !finite(e.encodedDataLength))) { incomplete('INVALID_CDP_TERMINAL'); return; }
    if (!failed && !item.response) incomplete('MISSING_CDP_RESPONSE');
    write({ kind: failed ? 'failed' : 'finished', clock: 'CDP', op: item.op, requestOrdinal: item.requestOrdinal, protocolSeconds: e.timestamp, ...(!failed ? { encodedBytes: e.encodedDataLength } : {}) });
  }
  const onCdpFinished = safe(e => cdpTerminal(e, false)), onCdpFailed = safe(e => cdpTerminal(e, true));
  const failCondition = `try { globalThis.${BINDING}(JSON.stringify({observerFailure:'SCOPE_EVALUATION_FAILED'})); } catch {}`;
  function condition(kind) {
    const emit = body => `globalThis.${BINDING}(JSON.stringify(${body}))`;
    const code = `codes.includes(rawCode)?rawCode:'OTHER_ERROR_CODE'`;
    const common = `const codes=${JSON.stringify(CODES)};`;
    const studio = `if(alive && ${JSON.stringify(STUDIO_OPS)}.includes(name)){ const rawCode=code; ${emit(`{scope:'studio',op:name,code:${code},pageTimeMs:performance.now()}`)}; }`;
    const general = `if(request===version.current && auth.currentUser?.uid===uid){ const rawCode=error?.code; ${emit(`{scope:'general',op:'UNKNOWN_OPERATION',code:${code},pageTimeMs:performance.now(),generation:request}`)}; }`;
    return `(() => { try { ${common}${kind === 'studio' ? studio : general} } catch { ${failCondition} } return false; })()`;
  }
  const onBinding = safe(e => {
    if (e.name !== BINDING) return;
    if (typeof e.payload !== 'string' || e.payload.length > 512) { incomplete('INVALID_BINDING_SIZE'); return; }
    let v; try { v = JSON.parse(e.payload); } catch { incomplete('INVALID_BINDING_JSON'); return; }
    if (exactKeys(v, ['observerFailure']) && v.observerFailure === 'SCOPE_EVALUATION_FAILED') { incomplete('SCOPE_EVALUATION_FAILED'); return; }
    const keys = v?.scope === 'studio' ? ['scope','op','code','pageTimeMs'] : ['scope','op','code','pageTimeMs','generation'];
    if (!exactKeys(v, keys) || !['studio','general'].includes(v.scope) || !finite(v.pageTimeMs) || !(CODES.includes(v.code) || v.code === 'OTHER_ERROR_CODE') || (v.scope === 'general' && (!Number.isSafeInteger(v.generation) || v.generation < 1))) { incomplete('INVALID_BINDING_SCHEMA'); return; }
    if ((v.scope === 'studio' && !STUDIO_OPS.includes(v.op)) || (v.scope === 'general' && v.op !== 'UNKNOWN_OPERATION')) { incomplete('INVALID_BINDING_OPERATION'); return; }
    if (!bound.has(v.scope)) { incomplete('CAPTURE_BEFORE_VERIFIED_BIND'); return; }
    // executionContextId is never persisted and does not establish request identity.
    write({ kind: 'active_catch', ...v, pairing: 'NOT_CORRELATED_TO_NETWORK_REQUEST' });
  });
  async function bindScript(e, kind) {
    const { scriptSource } = await send('Debugger.getScriptSource', { scriptId: e.scriptId });
    if (closed) return;
    let position;
    try {position=mappedAnchor(scriptSource,kind,repo,sourceSeals[kind]);} catch {incomplete('SOURCE_MAP_NOT_VERIFIED');return;}
    const {lineNumber,columnNumber}=position;
    const location = { scriptId: e.scriptId, lineNumber, columnNumber };
    const result = await send('Debugger.setBreakpoint', { location, condition: condition(kind) });
    if (closed) return;
    const actual = result.actualLocation;
    if (!actual || actual.scriptId !== location.scriptId || actual.lineNumber !== lineNumber || actual.columnNumber !== columnNumber) {
      incomplete('BREAKPOINT_RELOCATED');
      try { await send('Debugger.removeBreakpoint', { breakpointId: result.breakpointId }); } catch { incomplete('REMOVE_BREAKPOINT_FAILED'); }
      return;
    }
    bound.add(kind); write({ kind: 'observer_bound', scope: kind, scriptSha256: sha(scriptSource), originalSourceSha256:position.originalSourceSha256, lineNumber, columnNumber });
  }
  const onScript = safe(e => {
    let u; try { u = new URL(e.url); } catch { return; }
    if (u.origin !== 'http://127.0.0.1:5173' || u.username || u.password) return;
    const kind = Object.keys(PATHS).find(k => PATHS[k] === u.pathname); if (!kind) return;
    if (scriptIds.has(e.scriptId)) { incomplete('DUPLICATE_SCRIPT_EVENT'); return; }
    if (scriptIds.size >= 1000 || jobs.size >= 8) { incomplete('BIND_CAP'); return; }
    scriptIds.add(e.scriptId);
    const work = bindScript(e, kind).catch(() => incomplete('BIND_FAILED_OR_TIMED_OUT'));
    jobs.add(work); void work.finally(() => jobs.delete(work));
  });
  const onPaused = safe(() => { incomplete('UNEXPECTED_DEBUGGER_PAUSE'); const p = send('Debugger.resume').catch(() => incomplete('RESUME_FAILED')); jobs.add(p); void p.finally(() => jobs.delete(p)); });
  const pwListeners = [['request',onPwRequest],['response',onPwResponse],['requestfinished',onPwFinished],['requestfailed',onPwFailed]];
  const cdpListeners = [['Debugger.scriptParsed',onScript],['Debugger.paused',onPaused],['Runtime.bindingCalled',onBinding],['Network.requestWillBeSent',onCdpRequest],['Network.responseReceived',onCdpResponse],['Network.loadingFinished',onCdpFinished],['Network.loadingFailed',onCdpFailed]];
  function finish() {
    if (finalized) return;
    for (const [clock, map] of [['PW',pwRequests],['CDP',cdpRequests]]) for (const item of map.values()) if (!item.terminal) incomplete('MISSING_' + clock + '_TERMINAL');
    for (const op of observedOps) {
      if (!bound.has(STUDIO_OPS.includes(op) ? 'studio' : 'general')) incomplete('OBSERVED_OPERATION_NOT_BOUND');
      const pw = [...pwRequests.values()].filter(r => r.op === op).length, cdp = [...cdpRequests.values()].filter(r => r.op === op).length;
      if (pw !== cdp) incomplete('NETWORK_STREAM_COUNT_MISMATCH');
    }
    finalized = true;
    const receipt = { format: 'feedcode-private-read-observer-v1', hostClock, acceptance: 'DIAGNOSTIC_ONLY', absenceProof: false,
      scope: 'DEFAULT_PAGE_ONLY_EXTRA_PAGES_UNOBSERVED', pairing: 'CDP_AND_PLAYWRIGHT_AND_HOOK_UNCORRELATED',
      coverage: reasons.size ? 'INCOMPLETE' : !bound.size ? 'NOT_BOUND' : rows.some(r => r.kind === 'active_catch') ? 'CAPTURED_CODE_DIAGNOSTIC_ONLY' : 'BOUND_WITHOUT_CAPTURE_NOT_ABSENCE_PROOF',
      incompleteReasons: [...reasons], cleanup, dropped, rows };
    validateDiagnosticReport(receipt);
    try { fs.writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 }); }
    catch { throw Error('OBSERVER_RECEIPT_WRITE_FAILED'); }
    return receipt;
  }
  const dispose = () => {
    if (disposing) return disposing;
    closed = true;
    disposing = (async () => {
      const deadline = performance.now() + cleanupMs;
      for (const [event, fn] of pwListeners) page.off(event, fn);
      // Keep no callbacks active while queued commands are bounded/drained.
      if (client) for (const [event, fn] of cdpListeners) client.off(event, fn);
      const step = async (key, fn) => {
        try { await bounded(fn, Math.min(cleanupMs / 5, Math.max(0, deadline - performance.now()))); cleanup[key] = 'PASSED'; }
        catch { cleanup[key] = 'FAILED_OR_TIMED_OUT'; incomplete('CLEANUP_' + key.toUpperCase() + '_FAILED'); }
      };
      if (client) {
        await step('pending', () => Promise.allSettled([...jobs, ...commands]));
        await step('binding', () => send('Runtime.removeBinding', { name: BINDING }, cleanupMs / 5));
        await step('debugger', () => send('Debugger.disable', {}, cleanupMs / 5));
        await step('network', () => send('Network.disable', {}, cleanupMs / 5));
        await step('detach', () => client.detach());
      }
      return finish();
    })(); return disposing;
  };
  let expired = false;
  try {
    client = await bounded(async () => {
      const created = await page.context().newCDPSession(page);
      if (expired) { void bounded(() => created.detach(), commandMs).catch(() => {}); throw Error('LATE_SESSION'); }
      return created;
    }, commandMs);
  } catch { expired = true; incomplete('SESSION_CREATE_FAILED'); finish(); throw Error('OBSERVER_SETUP_FAILED'); }
  for (const [event, fn] of pwListeners) page.on(event, fn);
  for (const [event, fn] of cdpListeners) client.on(event, fn);
  try {
    await send('Runtime.enable'); await send('Runtime.addBinding', { name: BINDING });
    await send('Network.enable'); await send('Debugger.enable');
  } catch { incomplete('CDP_SETUP_FAILED'); await dispose(); throw Error('OBSERVER_SETUP_FAILED'); }
  return dispose;
}
module.exports = { attachReadObserver, attachReadDiagnostic: attachReadObserver, validateDiagnosticReport };
