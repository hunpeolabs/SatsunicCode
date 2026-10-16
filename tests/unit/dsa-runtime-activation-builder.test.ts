import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, chmodSync, rmSync, statSync, readFileSync, symlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { buildRuntimeActivation } from '../../scripts/lib/feedcode-runtime-activation';
import { metadataHash, dsaFixedPolicySchema, qualifiedDsaFixedPolicyHash, type DsaFixedPolicy } from '../../functions/src/execution/proofs';
import { dsaExecutionRegistrationDigest } from '../../functions/src/execution/registration';
import { vercelRunnerProfileSchema, vercelRunnerProfileHash, vercelProviderScopeHash } from '../../functions/src/execution/vercel-identity';
import { encodeDsaRuntimeBank } from '../../functions/src/dsa-runtime-bank';
import { resolveNativeBank, nativeBankDigest, NATIVE_COMPARISON_REVISION, NATIVE_GRADER_REVISION } from '../../functions/src/execution/native-grader';
import { fixtureBankDigest } from '../../functions/src/execution/json-grader';
import { dsaPublicationEvidenceDigest } from '../../functions/src/studio-dsa';
import { dsaPublicationPair, studioDsaPublication } from '../../packages/domain/src/studio-dsa';
import { parseDsaPublicArtifact, artifactHashInput, PUBLIC_ARTIFACT_HASH_FORMAT } from '../../packages/contracts/src/dsa-public';
import generated from '../../functions/src/execution/public-artifacts.generated.json';
import { JSON_COMPARISON_REVISION } from '../../packages/domain/src/execution-comparison';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const at = Date.UTC(2026, 9, 15, 20), source = sha('synthetic-source');
// Synthetic in-memory authority is solely a parser/assembler fixture. It must never
// be used as provider evidence or written to Firebase. Every result stays unverified.
function fixture(count = 1, now = at, native = false) {
  const profile = vercelRunnerProfileSchema.parse({ format: 'vercel-runner-profile-v2', resourceModel: 'whole-vm-v1',
    target: { provider: 'vercel-sandbox', firebaseProject: 'satsuniccode', teamId: 'team_dtLGNjdUdVHnPLE22vOJlugW', projectId: 'prj_4AsB83CJcDdimYUe6aqieEoOWoIt' },
    sdkVersion: '3.8.0', imageReference: `registry.example/test@sha256:${sha('image')}`, imageDigest: sha('image'),
    entrypointHash: sha('entry'), harnessHash: sha('harness'), protocolHash: sha('protocol'), resourceProfileHash: sha('resources'),
    startProtocolHash: sha('start'), region: 'sin1', vcpus: 2, providerMemoryMb: 4096, persistent: false,
    networkPolicy: 'deny-all', ports: [], mounts: [], sessionTimeoutMs: 60000, learnerDedicatedMemoryBytes: null,
    memoryVerdictAvailable: false, memoryEnforcementRevision: sha('memory') });
  const evidenceUtf8 = 'SYNTHETIC_UNIT_TEST_ONLY_NOT_PROVIDER_EVIDENCE';
  const qualification = { format: 'feedcode-runtime-profile-qualification-v1', status: 'QUALIFIED',
    profileHash: vercelRunnerProfileHash(profile), implementationRevision: source, evidenceHash: sha(evidenceUtf8),
    qualifiedAtMs: now - 1000, expiresAtMs: now + 60000 };
  const packet = { format: 'feedcode-runtime-activation-input-v1', implementationRevision: source, expiresAtMs: now + 30000,
    limits: { daily: 20, concurrent: 1 }, profiles: [{ profile, qualification, evidenceUtf8 }], entries: [] as unknown[],
    qualifications: {} as Record<string, unknown>, banks: {} as Record<string, unknown>, publications: {} as Record<string, unknown>,
    integrity: { format: 'v1', revision: 1, mode: 'OPEN' },
    credential: { format: 'feedcode-runtime-credential-v1', enabled: true, teamId: profile.target.teamId, projectId: profile.target.projectId,
      resource: 'projects/295420145391/secrets/feedcode-vercel-sandbox-runtime/versions/1', tokenMode: 'EXPLICIT_NON_JWT_PAT',
      providerScope: 'EXACT_PROJECT_NOT_SANDBOX_ONLY', scopeEvidenceHash: sha('scope'), tokenSha256: sha('NOT_A_TOKEN'),
      issuedAtBasis: 'CREATION_OBSERVED', issuedAtMs: now - 1000, expiryBasis: 'PROVIDER_UI_DATE_CONSERVATIVE_OPERATIONAL_CUTOFF',
      providerExpiresOn: new Date(now + 3 * 86400000).toISOString().slice(0, 10), expiresAtMs: now + 86400000 } };
  for (const raw of generated.artifacts.filter(a => native ? a.interface === 'js-semantics-v1' : a.interface === 'json-solve-v1' && 'python' in a.starters).slice(0, count)) {
    const artifact = parseDsaPublicArtifact(raw);
    const language = native ? 'javascript' : 'python';
    const binding = { slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
      hashFormat: PUBLIC_ARTIFACT_HASH_FORMAT, publicArtifactHash: sha(artifactHashInput(artifact)) };
    const publication = (locale: 'en' | 'vi') => studioDsaPublication.parse({ id: `${artifact.revision}-${locale}`, revision: 1,
      publishedAtMs: now - 2000, dependencies: [], input: { format: 'studio-dsa-bound-v1', kind: 'challenge', track: 'dsa', slug: artifact.slug,
        locale, binding, title: artifact.title[locale], difficulty: artifact.difficulty, rights: 'Synthetic test rights', outcome: 'Synthetic unit test', relatedIds: [] } });
    const en = publication('en'), vi = publication('vi'), pair = dsaPublicationPair.parse({ format: 'dsa-publication-pair-v1', binding,
      versions: { en: `${en.id}--1`, vi: `${vi.id}--1` }, publishedAtMs: now - 2000 });
    packet.publications[`publicDsaBindings/${artifact.slug}--${artifact.revision}`] = pair;
    packet.publications[`publicStudioVersions/${en.id}--1`] = en; packet.publications[`publicStudioVersions/${vi.id}--1`] = vi;
    for (let ordinal = -1; ordinal < artifact.examples.length; ordinal++) {
      const mode = ordinal === -1 ? 'submit' : 'run';
      const selection = { problemRevision: artifact.revision, hashFormat: binding.hashFormat, publicArtifactHash: binding.publicArtifactHash,
        interface: artifact.interface, language, mode, ...(mode === 'run' ? { publicExampleOrdinal: ordinal } : {}) };
      const bank = artifact.interface === 'js-semantics-v1' ? resolveNativeBank(selection) : { format: 'dsa-json-bank-v1', problemRevision: artifact.revision,
        comparison: artifact.comparison, comparisonRevision: JSON_COMPARISON_REVISION,
        cases: (ordinal === -1 ? artifact.examples : [artifact.examples[ordinal]!]).map((e, i) => ({ caseId: `case-${String(i + 1).padStart(4, '0')}`, input: e.input, expected: e.output })) };
      const suiteDigest = native ? nativeBankDigest(bank) : fixtureBankDigest(bank), id = `${artifact.revision}-${mode}-${ordinal + 1}`;
      packet.banks[suiteDigest] = encodeDsaRuntimeBank(bank);
      const policy = dsaFixedPolicySchema.parse({ format: 'v2', binding: { problemRevision: artifact.revision,
        testRevision: `sha256-${suiteDigest}`, runtimeRevision: 'synthetic-python-v1' }, language, interface: artifact.interface,
        suiteDigest, comparison: native ? 'native-trace-v1' : (artifact.interface === 'json-solve-v1' ? artifact.comparison : ''), comparisonRevision: native ? NATIVE_COMPARISON_REVISION : JSON_COMPARISON_REVISION, graderRevision: native ? NATIVE_GRADER_REVISION : 'json-grader-v1',
        ...(native ? { native: { observerHash: sha('observer'), clockHash: sha('clock'), schemaHash: sha('schema') } } : {}),
        imageId: profile.imageDigest, entrypointHash: profile.entrypointHash, harnessHash: profile.harnessHash, protocolHash: profile.protocolHash,
        resourceProfileHash: profile.resourceProfileHash, preIoProfileHash: sha('pre-io'), target: profile.target,
        qualificationId: id, qualificationRevision: 1, policyRevision: sha(id), verifiedAtMs: now - 1000, expiresAtMs: now + 60000, worstCostMicroUsd: 1000,
        vercel: { sdkVersion: profile.sdkVersion, providerScopeHash: vercelProviderScopeHash(profile.target), profileHash: vercelRunnerProfileHash(profile),
          startProtocolHash: profile.startProtocolHash, memoryEnforcementRevision: profile.memoryEnforcementRevision, imageReference: profile.imageReference },
        dsa: { selection,
          registrationDigest: sha('placeholder'), publicationEvidenceDigest: dsaPublicationEvidenceDigest(pair, en, vi) } });
      const entry = { format: 'dsa-execution-registration-v1', publicBinding: binding, exampleCount: artifact.examples.length, policy };
      policy.dsa.registrationDigest = dsaExecutionRegistrationDigest(entry); packet.entries.push(entry);
      packet.qualifications[id] = { format: 'v1', revision: 1, status: 'QUALIFIED', policyHash: qualifiedDsaFixedPolicyHash(policy), suiteDigest,
        comparisonRevision: policy.comparisonRevision, graderRevision: policy.graderRevision, runtimeRevision: policy.binding.runtimeRevision,
        imageId: policy.imageId, harnessHash: policy.harnessHash, protocolHash: policy.protocolHash, vercel: policy.vercel, ...(policy.native ? { native: policy.native } : {}),
        dispatchFromMs: now - 1000, dispatchUntilMs: now + 60000 };
    }
  }
  return packet;
}
const prepare = (packet: unknown, now = at) => {
  const input = JSON.stringify(packet); return buildRuntimeActivation(input, { inputSha256: sha(input), implementationRevision: source, nowMs: now });
};
function replaceBank(packet: ReturnType<typeof fixture>, entryIndex: number, bank: unknown, native = false) {
  const row = packet.entries[entryIndex] as { policy: DsaFixedPolicy };
  delete packet.banks[row.policy.suiteDigest];
  const suiteDigest = native ? nativeBankDigest(bank) : fixtureBankDigest(bank);
  row.policy = { ...row.policy, suiteDigest, binding: { ...row.policy.binding, testRevision: `sha256-${suiteDigest}` } };
  packet.banks[row.policy.suiteDigest] = encodeDsaRuntimeBank(bank);
  row.policy = { ...row.policy, dsa: { ...row.policy.dsa, registrationDigest: dsaExecutionRegistrationDigest(row) } };
  Object.assign(packet.qualifications[row.policy.qualificationId] as object,
    { suiteDigest: row.policy.suiteDigest, policyHash: qualifiedDsaFixedPolicyHash(row.policy) });
}

describe('offline activation composition, no provider or Firebase authority', () => {
  it('uses actual runtime validation, preserves records, and never reports provider readiness', async () => {
    const packet = fixture(), snapshot = JSON.stringify(packet), out = await prepare(packet);
    expect(out.status).toBe('PREPARED_OFFLINE_NOT_PROVIDER_VERIFIED'); expect(out.counts.tuples).toBe(1);
    expect(out.implementationIdentity).toBe('EXTERNALLY_ASSERTED_NOT_VERIFIED');
    expect(JSON.stringify(packet)).toBe(snapshot);
    expect(out.immutableDocuments.find(d => d.path.startsWith('executionRuntimeQualifications/'))?.value).toEqual(packet.profiles[0]!.qualification);
    expect(out.requiredExisting.some(d => d.path.startsWith('executionQualifications/'))).toBe(true);
    expect(out.immutableDocuments.every(d => d.path.startsWith('executionRuntime'))).toBe(true);
    expect(JSON.stringify(out)).not.toContain(packet.profiles[0]!.evidenceUtf8);
    expect(out.remainingGates).toContain('INDEPENDENT_PROVIDER_EVIDENCE_AND_COVERAGE_REVIEW');
  });
  it('makes deterministic shards with at most 128 entries regardless of input entry order', async () => {
    const packet = fixture(34), first = await prepare(packet); packet.entries.reverse(); const second = await prepare(packet);
    expect(first.runtimeRevision).toBe(second.runtimeRevision); expect(first.counts.shards).toBeGreaterThan(1);
    for (const d of first.immutableDocuments.filter(d => d.path.startsWith('executionRuntimeRegistrationShards/'))) {
      expect((d.value as { entries: unknown[] }).entries.length).toBeLessThanOrEqual(128);
      expect(d.path.endsWith(metadataHash(d.value))).toBe(true);
    }
  });
  it('validates source-native Run and Submit banks without running Chromium', async () => {
    const result = await prepare(fixture(1, at, true));
    expect(result.counts.tuples).toBe(1); expect(result.counts.entries).toBe(4);
    expect(result.status).toBe('PREPARED_OFFLINE_NOT_PROVIDER_VERIFIED');
  });
  it('requires independently supplied input and implementation pins', async () => {
    const input = JSON.stringify(fixture());
    await expect(buildRuntimeActivation(input, { inputSha256: sha('wrong'), implementationRevision: source, nowMs: at })).rejects.toThrow('INPUT_PIN_MISMATCH');
    await expect(buildRuntimeActivation(input, { inputSha256: sha(input), implementationRevision: sha('wrong'), nowMs: at })).rejects.toThrow('SOURCE_PIN_MISMATCH');
  });
  it('rejects a rehashed Run bank whose inputs differ from the displayed public example', async () => {
    const packet = fixture(), row = packet.entries[1] as { policy: DsaFixedPolicy };
    const encoded = packet.banks[row.policy.suiteDigest] as { bankJson: string };
    const bank = JSON.parse(encoded.bankJson); bank.cases[0].input = { wrongExample: true };
    replaceBank(packet, 1, bank);
    await expect(prepare(packet)).rejects.toThrow('RUN_EXAMPLE_MISMATCH');
  });
  it('rejects a rehashed native bank whose program differs from the compiled source registry', async () => {
    const packet = fixture(1, at, true), row = packet.entries[1] as { policy: DsaFixedPolicy };
    const encoded = packet.banks[row.policy.suiteDigest] as { bankJson: string };
    const bank = JSON.parse(encoded.bankJson); bank.programHash = sha('different-program');
    replaceBank(packet, 1, bank, true);
    await expect(prepare(packet)).rejects.toThrow('NATIVE_BANK_SOURCE_MISMATCH');
  });
  it('rejects an expired dispatch qualification even when profile qualification is current', async () => {
    const packet = fixture(), q = Object.values(packet.qualifications)[0] as { dispatchUntilMs: number };
    q.dispatchUntilMs = at;
    await expect(prepare(packet)).rejects.toThrow('QUALIFICATION_UNAVAILABLE');
  });
  it('rejects publication bytes changed under an otherwise valid retained pair', async () => {
    const packet = fixture();
    const pub = Object.entries(packet.publications).find(([key]) => key.startsWith('publicStudioVersions/'))![1] as { publishedAtMs: number };
    pub.publishedAtMs -= 1;
    await expect(prepare(packet)).rejects.toThrow('PUBLICATION_UNAVAILABLE');
  });
  it('rejects changed encoded bank bytes without printing private expectations', async () => {
    const packet = fixture(), bank = Object.values(packet.banks)[0] as { bankJson: string };
    bank.bankJson += ' ';
    await expect(prepare(packet)).rejects.toThrow('INVALID_RUNTIME_BANK_BYTES');
  });
  it.each(['evidence', 'qualification', 'publication', 'bank', 'integrity', 'credential', 'expiry', 'resources', 'duplicate', 'source', 'empty'])('rejects invalid %s without synthesizing authority', async kind => {
    const packet = fixture();
    if (kind === 'evidence') packet.profiles[0]!.evidenceUtf8 += 'changed';
    if (kind === 'qualification') packet.qualifications = {};
    if (kind === 'publication') packet.publications = {};
    if (kind === 'bank') packet.banks = {};
    if (kind === 'integrity') packet.integrity.mode = 'QUARANTINED';
    if (kind === 'credential') packet.credential.expiresAtMs = at + 60000;
    if (kind === 'expiry') packet.expiresAtMs = at;
    if (kind === 'resources') Object.assign(packet.profiles[0]!.profile, { format: 'vercel-runner-profile-v3', vcpus: 4, providerMemoryMb: 8192 });
    if (kind === 'duplicate') packet.entries.push(packet.entries[0]);
    if (kind === 'source') packet.profiles[0]!.qualification.implementationRevision = sha('other');
    if (kind === 'empty') packet.entries = [];
    await expect(prepare(packet)).rejects.toThrow();
  });
  it('rejects a tuple missing Submit even when remaining records are internally consistent', async () => {
    const packet = fixture(), removed = packet.entries.shift() as { policy: { qualificationId: string; suiteDigest: string } };
    delete packet.qualifications[removed.policy.qualificationId]; delete packet.banks[removed.policy.suiteDigest];
    await expect(prepare(packet)).rejects.toThrow('INCOMPLETE_RUN_SUBMIT_TUPLE');
  });
});

describe('private offline CLI', () => {
  const node = resolve('node_modules/node/bin/node'), script = resolve('scripts/feedcode-runtime-activation.cjs');
  it('writes only an owner-private package and sanitized summary', () => {
    const dir = mkdtempSync(join(realpathSync(tmpdir()), 'activation-cli-test-')); let outputDir: string | undefined;
    try {
      const input = JSON.stringify(fixture(1, Date.now())), inputPath = join(dir, 'input.json');
      writeFileSync(inputPath, input, { mode: 0o600 });
      const result = spawnSync(node, [script, '--input', inputPath, '--input-sha256', sha(input), '--implementation-revision', source], { encoding: 'utf8', timeout: 30000 });
      expect(result.stderr).toBe(''); expect(result.status).toBe(0);
      const summary = JSON.parse(result.stdout); outputDir = resolve(summary.output, '..');
      expect(summary.status).toBe('PREPARED_OFFLINE_NOT_PROVIDER_VERIFIED');
      expect(statSync(outputDir!).mode & 0o777).toBe(0o700); expect(statSync(summary.output).mode & 0o777).toBe(0o600);
      expect(sha(readFileSync(summary.output, 'utf8'))).toBe(summary.packageSha256);
      const output = JSON.parse(readFileSync(summary.output, 'utf8'));
      expect(output.implementationIdentity).toBe('EXTERNALLY_ASSERTED_NOT_VERIFIED');
      expect(output.validationProvenance.kind).toBe('LOCAL_BUNDLE_NOT_DEPLOYED_SOURCE');
      expect(output.validationProvenance.bundleSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(result.stdout).not.toContain('bankJson');
    } finally { rmSync(dir, { recursive: true, force: true }); if (outputDir) rmSync(outputDir, { recursive: true, force: true }); }
  }, 40000);
  it.each(['public', 'symlink', 'bad-pin'])('rejects %s input without leaking its contents', kind => {
    const dir = mkdtempSync(join(realpathSync(tmpdir()), 'activation-cli-reject-'));
    try {
      let inputPath = join(dir, 'input.json'); const input = 'PRIVATE_SENTINEL_DO_NOT_PRINT';
      writeFileSync(inputPath, input, { mode: 0o600 });
      if (kind === 'public') chmodSync(inputPath, 0o644);
      if (kind === 'symlink') { const link = join(dir, 'link.json'); symlinkSync(inputPath, link); inputPath = link; }
      const result = spawnSync(node, [script, '--input', inputPath, '--input-sha256', kind === 'bad-pin' ? sha('wrong') : sha(input), '--implementation-revision', source], { encoding: 'utf8' });
      expect(result.status).toBe(1); expect(result.stdout).toBe(''); expect(result.stderr).not.toContain(input);
      expect(result.stderr).toContain('ACTIVATION_PREPARATION_REJECTED');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
