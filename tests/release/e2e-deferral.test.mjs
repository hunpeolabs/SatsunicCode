import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateDeferral } from '../../scripts/release/e2e-deferral.mjs';
const receipt = await readFile(new URL('../../docs/evidence/first-production-release/production-e2e-deferral-human-approval.json', import.meta.url));
const now = Date.parse('2026-10-15T06:00:00Z');
const sha = 'a'.repeat(40);
const env = {
  RELEASE_DEFER_E2E: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch',
  GITHUB_REPOSITORY: 'phamhungptithcm/SatsunicCode', GITHUB_REF: 'refs/heads/main',
  RELEASE_STAGE: 'prepare', GITHUB_SHA: sha, RELEASE_APPROVED_REVISION: sha,
  RELEASE_E2E_DEFERRAL_REVISION: sha, RELEASE_E2E_DEFERRAL_EXPIRES_AT: '2026-10-15T07:00:00Z',
};
test('default requires E2E and reads no receipt', () => {
  assert.deepEqual(validateDeferral({}, null, now), { deferred: false });
});
test('only the pinned human-approved manual candidate defers without claiming acceptance', () => {
  for (const stage of ['prepare', 'qualify-bootstrap', 'deploy-bootstrap']) {
    const result = validateDeferral({ ...env, RELEASE_STAGE: stage }, receipt, now);
    assert.equal(result.deferred, true);
    assert.equal(result.browserAcceptance, 'DEFERRED_NOT_PASSED');
  }
});
test('rejects push, PR, missing bindings, changed source, target, stale and excessive expiry', () => {
  const cases = {
    GITHUB_EVENT_NAME: ['push', 'pull_request', ''],
    GITHUB_REPOSITORY: ['other/repository', ''], GITHUB_REF: ['refs/heads/other', ''],
    RELEASE_STAGE: ['automatic', 'reconcile-registry', ''], GITHUB_SHA: ['b'.repeat(40), ''],
    RELEASE_APPROVED_REVISION: ['b'.repeat(40), ''], RELEASE_E2E_DEFERRAL_REVISION: ['b'.repeat(40), ''],
    RELEASE_E2E_DEFERRAL_EXPIRES_AT: ['', '2026-10-15T06:00:00Z', '2026-10-16T07:00:00Z'],
  };
  for (const [key, values] of Object.entries(cases)) for (const value of values)
    assert.throws(() => validateDeferral({ ...env, [key]: value }, receipt, now), /E2E_DEFERRAL_REJECTED/, `${key}=${value}`);
  assert.throws(() => validateDeferral(env, Buffer.from('{}'), now), /E2E_DEFERRAL_REJECTED/);
});
