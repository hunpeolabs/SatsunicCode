import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildRuntimePolicyCandidate } from '../../scripts/lib/feedcode-runtime-policy-candidate';
import { metadataHash } from '../../functions/src/execution/proofs';
import { dsaExecutionRegistrationDigest } from '../../functions/src/execution/registration';
import { vercelRunnerProfileSchema, vercelRunnerProfileHash } from '../../functions/src/execution/vercel-identity';
import { fixtureBankDigest } from '../../functions/src/execution/json-grader';
import { resolveNativeBank, nativeBankDigest } from '../../functions/src/execution/native-grader';
import { encodeDsaRuntimeBank } from '../../functions/src/dsa-runtime-bank';
import { parseDsaPublicArtifact, artifactHashInput, PUBLIC_ARTIFACT_HASH_FORMAT } from '../../packages/contracts/src/dsa-public';
import { studioDsaPublication, dsaPublicationPair } from '../../packages/domain/src/studio-dsa';
import generated from '../../functions/src/execution/public-artifacts.generated.json';
import { JSON_COMPARISON_REVISION } from '../../packages/domain/src/execution-comparison';

const sha = (s: string) => createHash('sha256').update(s).digest('hex'), now = Date.UTC(2026, 9, 15, 20), source = sha('unit-source');
// Data-only synthetic descriptor/publication fixtures. No provider execution,
// qualification record or production authority is created by this suite.
function fixture(native = false) {
  const artifact = parseDsaPublicArtifact(generated.artifacts.find(a => a.slug === (native ? 'create-hello-world-function' : 'contains-duplicate'))!);
  const binding = { slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
    hashFormat: PUBLIC_ARTIFACT_HASH_FORMAT, publicArtifactHash: sha(artifactHashInput(artifact)) };
  const profile = vercelRunnerProfileSchema.parse({ format: 'vercel-runner-profile-v2', resourceModel: 'whole-vm-v1',
    target: { provider: 'vercel-sandbox', firebaseProject: 'satsuniccode', teamId: 'team_dtLGNjdUdVHnPLE22vOJlugW', projectId: 'prj_4AsB83CJcDdimYUe6aqieEoOWoIt' },
    sdkVersion: '3.8.0', imageReference: `registry.example/unit@sha256:${sha('image')}`, imageDigest: sha('image'),
    entrypointHash: sha('entry'), harnessHash: sha('harness'), protocolHash: sha('protocol'), resourceProfileHash: sha('resources'),
    startProtocolHash: sha('start'), region: 'sin1', vcpus: 2, providerMemoryMb: 4096, persistent: false,
    networkPolicy: 'deny-all', ports: [], mounts: [], sessionTimeoutMs: 60000, learnerDedicatedMemoryBytes: null,
    memoryVerdictAvailable: false, memoryEnforcementRevision: sha('memory') });
  const descriptor = { format: 'feedcode-runtime-driver-descriptor-v1', implementationRevision: source, profileHash: vercelRunnerProfileHash(profile),
    language: native ? 'javascript' : 'python', interface: artifact.interface, runtimeRevision: 'unit-runtime-v1', preIoProfileHash: sha('pre-io'),
    qualificationRevision: 1, verifiedAtMs: now - 1000, expiresAtMs: now + 60000, worstCostMicroUsd: 1000,
    ...(native ? { native: { observerHash: sha('observer'), clockHash: sha('clock'), schemaHash: sha('schema') } } : {}) };
  const publication = (locale: 'en' | 'vi') => studioDsaPublication.parse({ id: `candidate-${locale}`, revision: 1, publishedAtMs: now - 2000, dependencies: [],
    input: { format: 'studio-dsa-bound-v1', kind: 'challenge', track: 'dsa', slug: artifact.slug, locale, binding,
      title: artifact.title[locale], difficulty: artifact.difficulty, rights: 'Synthetic rights for unit fixture', outcome: 'Synthetic test only', relatedIds: [] } });
  const pair = dsaPublicationPair.parse({ format: 'dsa-publication-pair-v1', binding, versions: { en: 'candidate-en--1', vi: 'candidate-vi--1' }, publishedAtMs: now - 2000 });
  const bankFor = (ordinal?: number) => {
    const mode = ordinal === undefined ? 'submit' : 'run';
    const bank = artifact.interface === 'js-semantics-v1' ? resolveNativeBank({ problemRevision: binding.revision,
      publicArtifactHash: binding.publicArtifactHash, hashFormat: binding.hashFormat, interface: binding.interface, language: descriptor.language,
      mode, ...(mode === 'run' ? { publicExampleOrdinal: ordinal } : {}) }) : { format: 'dsa-json-bank-v1', problemRevision: artifact.revision,
      comparison: artifact.comparison, comparisonRevision: JSON_COMPARISON_REVISION,
      cases: (ordinal === undefined ? artifact.examples : [artifact.examples[ordinal]!]).map((row, index) => ({ caseId: `case-${String(index).padStart(4, '0')}`, input: row.input, expected: row.output })) };
    return { suiteDigest: native ? nativeBankDigest(bank) : fixtureBankDigest(bank), record: encodeDsaRuntimeBank(bank) };
  };
  return { format: 'feedcode-runtime-policy-candidate-input-v1', descriptor, profile, publicBinding: binding,
    runBanks: artifact.examples.map((_, i) => bankFor(i)), submitBank: bankFor(), publications: {
      [`publicDsaBindings/${artifact.slug}--${artifact.revision}`]: pair,
      'publicStudioVersions/candidate-en--1': publication('en'), 'publicStudioVersions/candidate-vi--1': publication('vi'),
    } as Record<string, unknown> };
}
function pins(input: ReturnType<typeof fixture>) {
  return { inputMetadataHash: metadataHash(input), descriptorHash: metadataHash(input.descriptor), profileHash: vercelRunnerProfileHash(input.profile), implementationRevision: source, nowMs: now };
}
const prepare = (input: ReturnType<typeof fixture>) => buildRuntimePolicyCandidate(JSON.stringify(input), pins(input));

describe('pure runtime policy candidate; no qualification publisher', () => {
  it.each([false, true])('produces complete draft registration for native=%s through real validators', async native => {
    const input = fixture(native), original = JSON.stringify(input), result = await prepare(input);
    expect(result.status).toBe('DRAFT_NOT_QUALIFIED'); expect(result.implementationIdentity).toBe('EXTERNALLY_ASSERTED_NOT_VERIFIED');
    expect(result.entries.length).toBe(4); expect(result.policyHashes.length).toBe(4);
    expect(new Set(result.policyHashes.map(p => p.qualificationId)).size).toBe(4);
    expect(result.entries.map(e => e.policy.dsa.selection.mode)).toEqual(['run', 'run', 'run', 'submit']);
    for (const row of result.entries) expect(row.policy.dsa.registrationDigest).toBe(dsaExecutionRegistrationDigest(row));
    expect(JSON.stringify(input)).toBe(original); expect('qualifications' in result).toBe(false); expect('immutableDocuments' in result).toBe(false);
    expect(JSON.stringify(result)).not.toContain('bankJson'); expect(result.publicationPreconditions.length).toBe(3);
    expect(result.remainingGates).toContain('INDEPENDENT_QUALIFICATION_PUBLICATION');
  });
  it('uses deterministic non-circular IDs and changes them when reviewed descriptor changes', async () => {
    const input = fixture(), first = await prepare(input), second = await prepare(input);
    expect(first).toEqual(second); input.descriptor.preIoProfileHash = sha('another-reviewed-descriptor');
    const changed = await prepare(input);
    expect(changed.policyHashes[0]!.qualificationId).not.toBe(first.policyHashes[0]!.qualificationId);
    expect(changed.policyHashes[0]!.policyHash).not.toBe(first.policyHashes[0]!.policyHash);
  });
  it.each(['inputMetadataHash', 'descriptorHash', 'profileHash', 'implementationRevision'] as const)('rejects changed %s pin', async field => {
    const input = fixture(), expected = pins(input); expected[field] = sha('wrong');
    await expect(buildRuntimePolicyCandidate(JSON.stringify(input), expected)).rejects.toThrow();
  });
  it.each(['missing-preio', 'missing-cost', 'expired', 'future', 'wrong-target', '4cpu', 'missing-run', 'missing-publication', 'bank-tamper', 'native-on-json', 'unsupported-language'])('fails closed on %s', async kind => {
    const input = fixture();
    if (kind === 'missing-preio') delete (input.descriptor as Partial<typeof input.descriptor>).preIoProfileHash;
    if (kind === 'missing-cost') delete (input.descriptor as Partial<typeof input.descriptor>).worstCostMicroUsd;
    if (kind === 'expired') input.descriptor.expiresAtMs = now;
    if (kind === 'future') input.descriptor.verifiedAtMs = now + 1000;
    if (kind === 'wrong-target') Object.assign(input.profile.target, { projectId: 'prj_other' });
    if (kind === '4cpu') Object.assign(input.profile, { format: 'vercel-runner-profile-v3', vcpus: 4, providerMemoryMb: 8192 });
    if (kind === 'wrong-target' || kind === '4cpu') input.descriptor.profileHash = vercelRunnerProfileHash(input.profile);
    if (kind === 'missing-run') input.runBanks.pop();
    if (kind === 'missing-publication') input.publications = {};
    if (kind === 'bank-tamper') input.runBanks[0]!.record.bankJson += ' ';
    if (kind === 'native-on-json') input.descriptor.native = { observerHash: sha('o'), clockHash: sha('c'), schemaHash: sha('s') };
    if (kind === 'unsupported-language') input.descriptor.language = 'rust';
    await expect(prepare(input)).rejects.toThrow();
  });
  it('rejects a consistent bank digest attached to the wrong Run ordinal', async () => {
    const input = fixture(); [input.runBanks[0], input.runBanks[1]] = [input.runBanks[1]!, input.runBanks[0]!];
    await expect(prepare(input)).rejects.toThrow('RUN_EXAMPLE_MISMATCH');
  });
  it('rejects changed native program even when its encoded bank and digest agree', async () => {
    const input = fixture(true), bank = JSON.parse(input.runBanks[0]!.record.bankJson); bank.programHash = sha('not-source');
    input.runBanks[0] = { suiteDigest: nativeBankDigest(bank), record: encodeDsaRuntimeBank(bank) };
    await expect(prepare(input)).rejects.toThrow('NATIVE_BANK_SOURCE_MISMATCH');
  });
  it('binds IDs and policy hashes to the exact publication snapshot', async () => {
    const input = fixture(), first = await prepare(input);
    const publication = input.publications['publicStudioVersions/candidate-en--1'] as { publishedAtMs: number }; publication.publishedAtMs -= 1;
    const changed = await prepare(input);
    expect(changed.entries[0]!.policy.dsa.publicationEvidenceDigest).not.toBe(first.entries[0]!.policy.dsa.publicationEvidenceDigest);
    expect(changed.policyHashes[0]!.qualificationId).not.toBe(first.policyHashes[0]!.qualificationId);
    expect(changed.policyHashes[0]!.policyHash).not.toBe(first.policyHashes[0]!.policyHash);
  });
});
