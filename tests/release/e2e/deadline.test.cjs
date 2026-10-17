const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createAllocation, launch, cleanupOwned, repo, PROCESS_TIMEOUT_MS } = require('./runtime.cjs');
const { verifyResults } = require('./evidence.cjs');

test('suite timeout flushes a failed JSON report before the process deadline', async () => {
  const dir = createAllocation('lane');
  const env = { ...process.env, FEEDCODE_E2E_LANE: 'general',
    FEEDCODE_E2E_BROWSER: 'chromium', FEEDCODE_E2E_ALLOCATION: dir };
  const config = path.join(dir, 'timeout.config.cjs');
  // Exercise the real reporter and owner without opening a browser or provider.
  fs.writeFileSync(config, `const c = require(${JSON.stringify(path.join(__dirname, 'playwright.config.cjs'))});
    if (c.globalTimeout !== ${PROCESS_TIMEOUT_MS - 60000}) throw Error('DEADLINE_MARGIN_LOST');
    module.exports = {...c, testDir: __dirname, testMatch: 'hang.spec.cjs', globalTimeout: 2000};`);
  fs.writeFileSync(path.join(dir, 'hang.spec.cjs'),
    `const {test} = require(${JSON.stringify(require.resolve('@playwright/test'))});
     test('hanging operation', async () => { await new Promise(() => {}); });`);
  const proc = launch(process.execPath, [path.join(repo, 'node_modules/@playwright/test/cli.js'),
    'test', '--config', config], { env, log: path.join(dir, 'browser.log'), timeoutMs: 10000 });
  try {
    const result = await proc.wait();
    assert.equal(result.code, 1);
    const report = JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8'));
    assert.match(JSON.stringify(report.errors), /Timed out waiting .*test suite to run/);
    assert.throws(() => verifyResults({ suites: [] }, report, ['hang.spec.cjs'], 'chromium'), /ERROR/);
  } finally {
    await cleanupOwned([proc], []);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
