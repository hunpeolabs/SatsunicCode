const { test } = require('node:test');
const assert = require('node:assert/strict');
const { projectsReady } = require('./projects-ready.cjs');
const rules = 'rules_version = "2"; service cloud.firestore {}';
const hub = { firestore: { host: '127.0.0.1', port: 18084 } };
const body = { rules: { files: [{ name: 'firestore.rules', content: rules }] } };
function fixture() {
  const proc = { finished: false }, calls = [];
  let time = 0;
  const args = { process: proc, deadline: 90000, expectedRules: rules };
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => calls.length === 1 ? hub : body };
  };
  return { proc, calls, args, fetcher, now: () => time, advance: v => { time = v; } };
}
test('requires registered exact hub identity plus a live Rules response', async () => {
  const f = fixture();
  assert.equal(await projectsReady(f.args, f.fetcher, f.now), true);
  assert.deepEqual(f.calls.map(x => x.url), ['http://127.0.0.1:18085/emulators', 'http://127.0.0.1:18084/emulator/v1/projects/demo-projects-data-v1:securityRules']);
  for (const { options } of f.calls) { assert.equal(options.method, 'GET'); assert.equal(options.redirect, 'error'); assert.ok(options.signal instanceof AbortSignal); }
});
test('hub registration plus ECONNREFUSED cannot launch browser', async () => {
  const f = fixture(); let calls = 0;
  assert.equal(await projectsReady(f.args, async (...a) => {
    if (++calls === 2) throw Object.assign(Error('refused'), { code: 'ECONNREFUSED' });
    return f.fetcher(...a);
  }, f.now), false);
});
test('child exit during API read rejects apparent healthy response', async () => {
  const f = fixture(); let calls = 0;
  assert.equal(await projectsReady(f.args, async (...a) => {
    const value = await f.fetcher(...a);
    if (++calls === 2) f.proc.finished = true;
    return value;
  }, f.now), false);
});
test('child exit during JSON read rejects apparent healthy response', async () => {
  const f = fixture(); let calls = 0;
  assert.equal(await projectsReady(f.args, async (...a) => {
    const value = await f.fetcher(...a);
    if (++calls === 2) return { ok: true, json: async () => { f.proc.finished = true; return body; } };
    return value;
  }, f.now), false);
});
test('expired shared deadline performs no fetch', async () => {
  const f = fixture(); f.advance(90000);
  assert.equal(await projectsReady(f.args, f.fetcher, f.now), false);
  assert.equal(f.calls.length, 0);
});
test('deadline crossed while reading JSON rejects ready', async () => {
  const f = fixture(); let calls = 0;
  assert.equal(await projectsReady(f.args, async (...a) => {
    const value = await f.fetcher(...a);
    if (++calls === 2) return { ok: true, json: async () => { f.advance(90001); return body; } };
    return value;
  }, f.now), false);
});
for (const bad of [{ firestore: { host: 'example.com', port: 18084 } }, { firestore: { host: '127.0.0.1', port: 8080 } }, {}]) {
  test('wrong hub identity rejects before Firestore read '+JSON.stringify(bad), async () => {
    const f = fixture(); let calls = 0;
    assert.equal(await projectsReady(f.args, async () => { calls++; return { ok: true, json: async () => bad }; }, f.now), false);
    assert.equal(calls, 1);
  });
}
for (const bad of [{}, { rules: { files: [] } }, { rules: { files: [{ name: 'firestore.rules', content: 'wrong' }] } }, { ...body, issues: [{ severity: 'ERROR' }] }]) {
  test('wrong response or Rules source rejects '+JSON.stringify(bad), async () => {
    const f = fixture(); let calls = 0;
    assert.equal(await projectsReady(f.args, async () => ({ ok: true, json: async () => ++calls === 1 ? hub : bad }), f.now), false);
  });
}
test('non-success HTTP never counts as service ready', async () => {
  const f = fixture();
  assert.equal(await projectsReady(f.args, async () => ({ ok: false }), f.now), false);
});
