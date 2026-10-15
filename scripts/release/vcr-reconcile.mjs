import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { withVcrLogin, VCR_POLICY_ID, OAUTH_FAILURE_CODES, OAUTH_DESCRIPTION_HINTS } from './vcr-oidc.mjs';

export const IMAGES = Object.freeze({
  json: 'vcr.vercel.com/hunpeolabs/feedcode-dsa/feedcode-json@sha256:7e98e6cae604d043340c83bf13fa3a5f400e458a44952b7341fe110e03a0e402',
  native: 'vcr.vercel.com/hunpeolabs/feedcode-dsa/feedcode-native@sha256:1902dff80a6d42fbc645891e9e45795c0ff411bf5b12c6ae66d2cae7682a5b10',
});
export function validateManifest(bytes, reference) {
  if (bytes.length > 1048576 || !Object.values(IMAGES).includes(reference)) throw Error('MANIFEST_BOUNDARY');
  const digest = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
  if (reference.split('@')[1] !== digest) throw Error('MANIFEST_DIGEST');
  const data = JSON.parse(bytes.toString('utf8'));
  if (data.schemaVersion !== 2 || ![
    'application/vnd.oci.image.manifest.v1+json',
    'application/vnd.docker.distribution.manifest.v2+json',
    'application/vnd.oci.image.index.v1+json',
    'application/vnd.docker.distribution.manifest.list.v2+json',
  ].includes(data.mediaType)) throw Error('MANIFEST_SCHEMA');
  return { status: 'EXACT_DIGEST_READ_VERIFIED', digest, mediaType: data.mediaType, bytes: bytes.length };
}
export function readManifest(reference, config, expiresAt) {
  return new Promise((resolve, reject) => {
    if (!Object.values(IMAGES).includes(reference) || Date.now() + 45000 >= expiresAt) return reject(Error('READ_BOUNDARY'));
    const child = spawn('docker', ['buildx', 'imagetools', 'inspect', '--raw', reference], {
      env: { ...process.env, DOCKER_CONFIG: config }, stdio: ['ignore', 'pipe', 'ignore'], timeout: 40000,
    });
    const chunks = []; let count = 0; let failed = false;
    child.stdout.on('data', chunk => { count += chunk.length; if (count > 1048576) { failed = true; child.kill(); } else chunks.push(chunk); });
    child.once('error', () => reject(Error('MANIFEST_READ_UNKNOWN')));
    child.once('close', code => {
      if (code !== 0 || failed) return reject(Error('MANIFEST_READ_UNKNOWN'));
      try { resolve(validateManifest(Buffer.concat(chunks), reference)); } catch { reject(Error('MANIFEST_VALIDATION_UNKNOWN')); }
    });
  });
}
export async function reconcile(context, reader = readManifest) {
  const result = {};
  // JSON is the known-ready positive control. Failure never establishes native absence.
  for (const name of ['json', 'native']) {
    try { result[name] = await reader(IMAGES[name], context.dockerConfig, context.expiresAt); }
    catch { result[name] = { status: 'UNKNOWN' }; }
    if (name === 'json' && result.json.status !== 'EXACT_DIGEST_READ_VERIFIED') {
      result.native = { status: 'NOT_RUN_POSITIVE_CONTROL_FAILED' }; break;
    }
  }
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let report = { format: 'feedcode-vcr-read-reconciliation-v1', status: 'UNKNOWN' };
  try {
    const images = await withVcrLogin({ teamId: 'team_dtLGNjdUdVHnPLE22vOJlugW', policyId: VCR_POLICY_ID }, reconcile);
    report = { ...report, images, status: Object.values(images).every(x => x.status === 'EXACT_DIGEST_READ_VERIFIED') ? 'BOTH_EXACT_DIGESTS_VERIFIED' : 'UNKNOWN' };
  } catch (error) {
    report.status = 'AUTH_OPERATION_OR_CLEANUP_UNKNOWN';
    const stages = ['OIDC_REQUEST','TOKEN_EXCHANGE','TOKEN_VALIDATION','DOCKER_LOGIN','MANIFEST_OPERATION'];
    if (stages.includes(error?.diagnosticStage)) report.failureStage = error.diagnosticStage;
    if (Number.isInteger(error?.diagnosticHttpStatus) && error.diagnosticHttpStatus >= 100 && error.diagnosticHttpStatus <= 599) report.httpStatus = error.diagnosticHttpStatus;
    if (OAUTH_FAILURE_CODES.includes(error?.diagnosticOAuthErrorCode)) report.oauthErrorCode = error.diagnosticOAuthErrorCode;
    const hints = error?.diagnosticOAuthDescriptionHints;
    if (Array.isArray(hints) && hints.length <= OAUTH_DESCRIPTION_HINTS.length && new Set(hints).size === hints.length && hints.every(value => OAUTH_DESCRIPTION_HINTS.includes(value))) report.oauthDescriptionMentions = hints;
    const keys = ['issuer','audience','repository','repositoryOwner','ref','workflowRef','productionSubject','immutableProductionSubject','productionEnvironment'];
    const claims = error?.diagnosticGithubClaims;
    if (claims && keys.every(key => typeof claims[key] === 'boolean') && Object.keys(claims).length === keys.length) report.githubClaimMatches = Object.fromEntries(keys.map(key => [key, claims[key]]));
    const owned = ['VCR_CONTEXT_DENIED','VCR_POLICY_REQUIRED','VCR_OPERATION_REQUIRED','VCR_GITHUB_OIDC_DESTINATION_DENIED','VCR_GITHUB_OIDC_CREDENTIAL_REQUIRED','VCR_CREDENTIAL_CLEANUP_FAILED'];
    if (owned.includes(error?.message)) report.failureCode = error.message;
  }
  await writeFile('vcr-reconciliation.json', JSON.stringify(report, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  if (report.status !== 'BOTH_EXACT_DIGESTS_VERIFIED') process.exitCode = 1;
}
