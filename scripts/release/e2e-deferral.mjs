import { createHash } from 'node:crypto';
import { readFile, appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const approvalHash = 'b1f3b508f21c58c4109abbbea097f5e6159f23de3b6a21f38e306804d04e5688';
const fail = () => { throw Error('E2E_DEFERRAL_REJECTED'); };
export function validateDeferral(env, approvedBytes, now = Date.now()) {
  if (env.RELEASE_DEFER_E2E !== 'true') return { deferred: false };
  if (createHash('sha256').update(approvedBytes).digest('hex') !== approvalHash) fail();
  const approval = JSON.parse(approvedBytes);
  const expires = Date.parse(env.RELEASE_E2E_DEFERRAL_EXPIRES_AT ?? '');
  if (
    approval.status !== 'DIRECT_HUMAN_AUTHORIZED' ||
    approval.instruction !== 'let deploy all to production skip e2e foe nơ' ||
    env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
    env.GITHUB_REPOSITORY !== 'phamhungptithcm/SatsunicCode' ||
    env.GITHUB_REF !== 'refs/heads/main' ||
    !['prepare', 'qualify-bootstrap', 'deploy-bootstrap', 'release-public-app'].includes(env.RELEASE_STAGE) ||
    !/^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? '') ||
    env.RELEASE_APPROVED_REVISION !== env.GITHUB_SHA ||
    env.RELEASE_E2E_DEFERRAL_REVISION !== env.GITHUB_SHA ||
    !Number.isFinite(expires) || expires <= now || expires - now > 86400000
  ) fail();
  return { deferred: true, revision: env.GITHUB_SHA, expiresAt: new Date(expires).toISOString(), browserAcceptance: 'DEFERRED_NOT_PASSED' };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const bytes = process.env.RELEASE_DEFER_E2E === 'true'
      ? await readFile(new URL('../../docs/evidence/first-production-release/production-e2e-deferral-human-approval.json', import.meta.url)) : Buffer.alloc(0);
    const result = validateDeferral(process.env, bytes);
    if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `deferred=${result.deferred}\n`);
    console.log(JSON.stringify(result));
  } catch { console.error('E2E_DEFERRAL_REJECTED'); process.exitCode = 1; }
}
