import { createHash } from 'node:crypto';
import { z } from 'zod/v3';
import { buildRuntimePolicyCandidate } from './feedcode-runtime-policy-candidate';
import { metadataHash, qualificationSchema, requireFixedDsaQualification, requirePaidAdmission, integritySchema } from '../../functions/src/execution/proofs';
import { vercelRunnerProfileSchema, vercelRunnerProfileHash, vercelProviderScopeHash, matchesPinnedVercelImage } from '../../functions/src/execution/vercel-identity';
import { qualificationFixtureManifest, resolveQualificationFixture, qualificationFixturePurpose } from '../../functions/src/execution/vercel-qualification-fixtures';
import { qualificationFixtureRunPacketSchema } from '../../functions/src/execution/vercel-qualification-entry';
import { decodeDsaRuntimeBank } from '../../functions/src/dsa-runtime-bank';
import { runnerInputProjection } from '../../functions/src/execution/json-grader';
import tuples from '../../tests/qualification/runtime-tuples.generated.json';
import { vercelCapacitySlotSchema } from '../../functions/src/execution/vercel-capacity';

const hash = z.string().regex(/^[a-f0-9]{64}$/), instant = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/), version = z.string().regex(/^\d+:\d{1,9}$/);
const artifactId = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const snapshotSchema = z.object({ value: z.unknown(), version }).strict();
const snapshotMap = z.record(z.string().max(180), snapshotSchema);
const jobSchema = z.object({ packet: artifactId, journal: artifactId, result: artifactId, receipts: artifactId, provider: artifactId, sourceSeal: artifactId }).strict();
const indexSchema = z.object({
  format: z.literal('feedcode-qualification-evidence-index-v1'),
  scope: z.literal('contains-duplicate/dsa-001-v1/python/json-solve-v1'),
  provenance: z.literal('INDEPENDENTLY_WITNESSED_SEALED_EXECUTION_AND_AUTHENTICATED_READBACK'),
  limitation: z.literal('NO_RAW_ORACLE_REPLAY'),
  implementationRevision: hash, profile: vercelRunnerProfileSchema, candidateHash: hash, sdkPinHash: hash, operatorSourceSealHash: hash,
  qualifiedAtMs: instant, expiresAtMs: instant, maxReadbackAgeMs: z.number().int().min(1).max(900000),
  artifacts: z.record(artifactId, hash),
  catalog: z.object({ manifest: artifactId, rows: artifactId, lifecycle: artifactId, sourceSeal: artifactId, imageMapping: artifactId, program: artifactId }).strict(),
  providerJobs: z.array(jobSchema).length(24),
}).strict();
const reviewSchema = z.object({ format: z.literal('feedcode-qualification-independent-review-v1'),
  scope: z.literal('contains-duplicate/dsa-001-v1/python/json-solve-v1'), indexSha256: hash, validatorSealSha256: hash,
  reviewerRef: z.string().min(1).max(180), reviewedAtMs: instant, expiresAtMs: instant,
  decision: z.literal('APPROVED'), limitation: z.literal('NO_RAW_ORACLE_REPLAY'),
  witnessedJobIds: z.array(z.string().uuid()).length(24), authenticatedArtifactIds: z.array(artifactId).max(256),
}).strict();
const inputSchema = z.object({ format: z.literal('feedcode-qualification-publication-input-v1'),
  indexUtf8: z.string().max(2097152), reviewUtf8: z.string().max(65536),
  candidateInputUtf8: z.string().max(16777216),
  candidatePins: z.object({ inputMetadataHash: hash, descriptorHash: hash, profileHash: hash, implementationRevision: hash }).strict(),
  artifacts: z.record(artifactId, z.string().max(4194304)), dynamicReadAtMs: instant, dynamic: snapshotMap,
}).strict();
export const evidenceSha256 = (s: string) => createHash('sha256').update(s).digest('hex');
function fail(code: string): never { throw Error(code); }
const equal = (a: unknown, b: unknown) => metadataHash(a) === metadataHash(b);
const obj = (raw: unknown) => z.record(z.unknown()).parse(raw);
const array = (raw: unknown) => z.array(z.unknown()).parse(raw);
function fresh(at: number, now: number, age: number) { if (at > now || now - at > age) fail('STALE_AUTHENTICATED_READBACK'); }
export type QualificationDocument = Readonly<{ path: string; value: unknown }>;
export type QualificationPublication = Readonly<{ status: 'PREPARED_REQUIRES_AUTHORIZED_APPLY'; publicationDigest: string;
  implementationRevision: string; documents: readonly QualificationDocument[]; expiresAtMs: number }>;
type Snapshot = z.infer<typeof snapshotSchema>;
export type QualificationStore = {
  runTransaction<T>(work: (tx: { get(path: string): Promise<Snapshot | undefined>; create(path: string, value: unknown): void }) => Promise<T>): Promise<T>;
  get(path: string): Promise<Snapshot | undefined>;
};
type Authority = { documents: QualificationDocument[]; preconditions: Record<string, Snapshot>; expiresAtMs: number;
  readAtMs: number; maxAgeMs: number; billingMonth: string };
const prepared = new WeakMap<object, Authority>();
function financial(values: Record<string, Snapshot>, at: number) {
  const authority = obj(values['executionBudgetAuthority/runner-main']?.value), month = z.string().regex(/^\d{4}-\d{2}$/).parse(authority.billingMonth);
  const admitted = requirePaidAdmission({ authority, month: values[`executionBudgetMonths/${month}`]?.value,
    admission: values['executionAdmissionControl/runner-main']?.value, liabilities: values['executionLiabilities/runner-main']?.value,
    liabilityAuthority: values['executionLiabilityAuthority/runner-main']?.value }, at);
  const combined = admitted.authority.combined;
  if ((combined?.qualificationLimitMicroUsd ?? 0) <= 0 || (combined?.qualificationLimitMicroUsd ?? Infinity) + (combined?.otherExternalExposureMicroUsd ?? Infinity) > 10000000 || combined?.limitMicroUsd !== 100000000)
    fail('BUDGET_CONTRACT_MISMATCH');
  if (integritySchema.parse(values['executionResultIntegrity/current']?.value).mode !== 'OPEN') fail('INTEGRITY_UNAVAILABLE');
  return month;
}

/** Path A: pins must be supplied by an independently authorized reviewer/operator.
 * Data and hashes cannot authenticate themselves. No source/program execution,
 * SDK, filesystem, credentials or writes occur while constructing this package. */
export async function prepareQualificationPublication(inputUtf8: string, pins: {
  inputSha256: string; indexSha256: string; independentReviewSha256: string; validatorSealSha256: string; nowMs: number;
}): Promise<QualificationPublication> {
  instant.parse(pins.nowMs);
  for (const h of [pins.inputSha256, pins.indexSha256, pins.independentReviewSha256, pins.validatorSealSha256]) hash.parse(h);
  if (Buffer.byteLength(inputUtf8) > 67108864 || evidenceSha256(inputUtf8) !== pins.inputSha256) fail('INPUT_PIN_MISMATCH');
  const input = inputSchema.parse(JSON.parse(inputUtf8)), index = indexSchema.parse(JSON.parse(input.indexUtf8)), review = reviewSchema.parse(JSON.parse(input.reviewUtf8));
  if (evidenceSha256(input.indexUtf8) !== pins.indexSha256 || evidenceSha256(input.reviewUtf8) !== pins.independentReviewSha256 ||
      review.indexSha256 !== pins.indexSha256 || review.validatorSealSha256 !== pins.validatorSealSha256 || review.scope !== index.scope ||
      review.reviewedAtMs < index.qualifiedAtMs || review.reviewedAtMs > pins.nowMs || review.expiresAtMs < index.expiresAtMs ||
      index.qualifiedAtMs > pins.nowMs || index.expiresAtMs <= pins.nowMs) fail('INDEPENDENT_REVIEW_MISMATCH');
  const artifactNames = Object.keys(index.artifacts).sort();
  if (!equal(artifactNames, Object.keys(input.artifacts).sort()) || !equal(artifactNames, [...new Set(review.authenticatedArtifactIds)].sort()) ||
      review.authenticatedArtifactIds.length !== artifactNames.length) fail('ARTIFACT_COVERAGE_MISMATCH');
  const used = new Set<string>();
  const bytes = (name: string) => {
    const value = input.artifacts[name];
    if (value === undefined || evidenceSha256(value) !== index.artifacts[name]) fail('ARTIFACT_PIN_MISMATCH');
    used.add(name); return value!;
  };
  const json = (name: string) => JSON.parse(bytes(name)) as unknown;
  const lines = (name: string) => bytes(name).split('\n').filter(Boolean).map(line => JSON.parse(line) as unknown);
  const candidate = await buildRuntimePolicyCandidate(input.candidateInputUtf8, { ...input.candidatePins, nowMs: pins.nowMs });
  if (metadataHash(candidate) !== index.candidateHash || candidate.implementationRevision !== index.implementationRevision ||
      candidate.profileHash !== vercelRunnerProfileHash(index.profile) || candidate.entries.length !== 4) fail('CANDIDATE_MISMATCH');
  for (const row of candidate.entries) if (row.publicBinding.slug !== 'contains-duplicate' || row.publicBinding.revision !== 'dsa-001-v1' ||
    row.policy.language !== 'python' || row.policy.interface !== 'json-solve-v1' || row.policy.verifiedAtMs > index.qualifiedAtMs ||
    row.policy.expiresAtMs < index.expiresAtMs) fail('CANARY_SCOPE_MISMATCH');
  const profile = index.profile, profileHash = candidate.profileHash, scope = vercelProviderScopeHash(profile.target);
  if (!/^vcr\.vercel\.com\/hunpeolabs\/feedcode-dsa\/feedcode-json@sha256:[a-f0-9]{64}$/.test(profile.imageReference)) fail('REGISTRY_SCOPE_MISMATCH');
  const manifest = obj(json(index.catalog.manifest)), seal = obj(json(index.catalog.sourceSeal)), mapping = obj(json(index.catalog.imageMapping));
  const images = obj(manifest.images), local = obj(images['json-image']);
  if (manifest.format !== 'feedcode-local-oci-campaign-v1' || manifest.scope !== 'LOCAL_DOCKER_ONLY_NOT_PROVIDER_QUALIFICATION' || manifest.providerCalls !== 0 ||
      seal.format !== 'feedcode-local-oci-source-seal-v1' || !equal(manifest.sources, seal.sources) || seal.jsonImage !== local.localImageId ||
      mapping.format !== 'feedcode-authenticated-oci-mapping-v1' || mapping.registryReference !== profile.imageReference || mapping.platformManifestDigest !== profile.imageDigest ||
      mapping.localImageId !== local.localImageId || !equal(mapping.rootfs, local.rootfs) || mapping.registryState !== 'Ready' || mapping.implementationRevision !== index.implementationRevision ||
      mapping.operatorSourceSealHash !== index.operatorSourceSealHash || mapping.catalogSourcesHash !== metadataHash(seal.sources)) fail('EXACT_IMAGE_SOURCE_MAPPING_UNAVAILABLE');
  for (const field of ['indexDigest', 'configDigest', 'archiveSha256']) hash.parse(mapping[field]);
  const sourceFiles = obj(seal.sources);
  for (const file of ['tests/qualification/oci-correctness-driver.ts', 'scripts/feedcode-local-oci-qualification.mjs', 'package-lock.json']) hash.parse(sourceFiles[file]);
  const program = bytes(index.catalog.program), tuple = tuples.tuples.find(t => t.slug === 'contains-duplicate' && t.language === 'python')!;
  if (obj(seal.programs)[tuple.validSourcePath] !== evidenceSha256(program)) fail('CATALOG_PROGRAM_MISMATCH');
  const candidateInput = obj(JSON.parse(input.candidateInputUtf8));
  const lifecycle = lines(index.catalog.lifecycle).map(obj), rows = lines(index.catalog.rows).map(obj);
  const selected = rows.filter(r => r.slug === 'contains-duplicate' && r.language === 'python');
  if (selected.length !== 12) fail('CATALOG_COVERAGE_MISMATCH');
  const coverage = new Set<string>(), rowIndices = new Set<number>();
  for (const row of selected) {
    const rowIndex = z.number().int().min(0).max(20891).parse(row.index);
    if (rowIndices.has(rowIndex)) fail('DUPLICATE_CATALOG_INDEX'); rowIndices.add(rowIndex);
    const mode = z.enum(['run', 'submit']).parse(row.mode), variant = z.enum(['valid', 'wrong', 'invalid']).parse(row.variant);
    const ordinal = mode === 'run' ? z.number().int().min(0).max(2).parse(row.ordinal) : undefined;
    const key = `${mode}/${ordinal ?? '-'}/${variant}`;
    if (coverage.has(key)) fail('DUPLICATE_CATALOG_ROW'); coverage.add(key);
    const policy = candidate.entries.find(e => e.policy.dsa.selection.mode === mode &&
      (mode === 'submit' || e.policy.dsa.selection.mode === 'run' && e.policy.dsa.selection.publicExampleOrdinal === ordinal))!.policy;
    if (row.interface !== policy.interface || row.publicArtifactHash !== policy.dsa.selection.publicArtifactHash || row.suiteDigest !== policy.suiteDigest ||
        row.passed !== true || row.cleaned !== true || row.error !== undefined ||
        row.observed !== ({valid: 'ACCEPTED', wrong: 'WRONG_ANSWER', invalid: 'COMPILE_ERROR'} as const)[variant]) fail('CATALOG_ROW_FAILED');
    const source = variant === 'valid' ? program : variant === 'invalid' ? 'def solve(:\n' : "def solve(value):\n    return {'__feedcode_owned_wrong__': True}\n";
    const reference = obj(mode === 'submit' ? candidateInput.submitBank : array(candidateInput.runBanks)[ordinal!]);
    const projection = runnerInputProjection(decodeDsaRuntimeBank(reference.record, policy.suiteDigest));
    const inputDigest = evidenceSha256(JSON.stringify({format: 'feedcode-json-input-v1', language: 'python', source, inputs: projection.inputs}));
    if (row.sourceHash !== evidenceSha256(source) || row.inputDigest !== inputDigest) fail('CATALOG_INPUT_MISMATCH');
    if (variant === 'invalid' ? row.outputHash !== null || !hash.safeParse(row.failureHash).success : row.failureHash !== null || !hash.safeParse(row.outputHash).success)
      fail('CATALOG_OUTPUT_MISMATCH');
    const events = lifecycle.filter(e => e.index === row.index), phases = events.map(e => e.phase);
    if (!equal(phases, ['CREATE_INTENT', 'CREATED', 'CONTRACT_VERIFIED', 'EXITED', 'CLEANED']) || events[0]!.image !== local.localImageId ||
        events.some(e => e.name !== events[0]!.name) || events.slice(1).some(e => e.id !== events[1]!.id) ||
        !/^feedcode-oci-[a-f0-9]{32}$/.test(String(events[0]!.name)) || !hash.safeParse(events[1]!.id).success || !hash.safeParse(events[2]!.volume).success || (variant === 'invalid' ? events[3]!.exitCode !== 126 || events[3]!.diagnostic !== 'COMPILE_ERROR' : events[3]!.exitCode !== 0)) fail('CATALOG_CLEANUP_UNAVAILABLE');
  }
  const preconditions: Record<string, Snapshot> = { ...input.dynamic };
  fresh(input.dynamicReadAtMs, pins.nowMs, index.maxReadbackAgeMs);
  for (const p of candidate.publicationPreconditions) if (metadataHash(preconditions[p.path]?.value) !== p.metadataSha256) fail('PUBLICATION_READBACK_MISMATCH');
  if (obj(obj(preconditions['executionBudgetAuthority/runner-main']?.value).combined).providerScopeHash !== scope) fail('BUDGET_SCOPE_MISMATCH');
  const month = financial(preconditions, pins.nowMs), jobIds: string[] = [], fixtures = new Set<string>();
  const dynamicPaths = [...candidate.publicationPreconditions.map(p => p.path), 'executionBudgetAuthority/runner-main',
    `executionBudgetMonths/${month}`, 'executionAdmissionControl/runner-main', 'executionLiabilities/runner-main',
    'executionLiabilityAuthority/runner-main', 'executionResultIntegrity/current'];
  if (!equal(Object.keys(input.dynamic).sort(), dynamicPaths.sort())) fail('UNEXPECTED_DYNAMIC_READ_SCOPE');
  let applyUntilMs = index.expiresAtMs;
  for (const refs of index.providerJobs) {
    const packet = qualificationFixtureRunPacketSchema.parse(json(refs.packet)), journal = obj(json(refs.journal)), resultEnvelope = obj(json(refs.result)), result = obj(resultEnvelope.result);
    const cloud = obj(json(refs.receipts)), docs = snapshotMap.parse(cloud.documents), provider = obj(json(refs.provider));
    if (instant.parse(cloud.readAtMs) > index.qualifiedAtMs) fail('RECEIPT_AFTER_QUALIFICATION');
    fresh(instant.parse(provider.readAtMs), pins.nowMs, index.maxReadbackAgeMs);
    if (Number(provider.readAtMs) > index.qualifiedAtMs) fail('PROVIDER_READ_AFTER_QUALIFICATION');
    applyUntilMs = Math.min(applyUntilMs, Number(provider.readAtMs) + index.maxReadbackAgeMs);
    const operatorSealBytes = bytes(refs.sourceSeal), operatorSeal = obj(JSON.parse(operatorSealBytes));
    if (evidenceSha256(operatorSealBytes) !== packet.sourceSealHash || packet.sourceSealHash !== index.operatorSourceSealHash ||
        packet.expectedSdkPinHash !== index.sdkPinHash || operatorSeal.format !== 'feedcode-backend-source-seal-v1' || Object.keys(obj(operatorSeal.files)).length < 20)
      fail('OPERATOR_SOURCE_SEAL_MISMATCH');
    const fixture = resolveQualificationFixture(packet.fixtureId, packet.fixtureVersion), purpose = qualificationFixturePurpose(profile, fixture.id, fixture.version, packet.expectedSdkPinHash, packet.sourceSealHash);
    if (!equal(packet.profile, profile) || packet.expectedProfileHash !== profileHash || fixtures.has(fixture.id) || jobIds.includes(packet.id)) fail('PROVIDER_COVERAGE_MISMATCH');
    fixtures.add(fixture.id); jobIds.push(packet.id);
    if (journal.stage !== 'COMPLETE' || journal.status !== 'FIXTURE_PASSED_NOT_FULL_QUALIFICATION' || journal.reservationId !== packet.id ||
        journal.packetSha256 !== evidenceSha256(bytes(refs.packet)) || journal.sourceSealHash !== packet.sourceSealHash ||
        resultEnvelope.packetSha256 !== journal.packetSha256 || !equal(journal.result, result) ||
        resultEnvelope.providerMode !== 'ACTUAL_VERIFIED_SCOPE_SDK_CALLS' || result.scope !== 'FIXED_PROVIDER_FIXTURE_NOT_FULL_DSA_QUALIFICATION' ||
        result.passed !== true || result.cleanup !== 'ACKNOWLEDGED' || result.observabilityFailed !== false || result.failure !== undefined || result.failedStage !== undefined ||
        result.fixtureId !== fixture.id || result.fixtureVersion !== fixture.version || result.fixtureHash !== fixture.fixtureHash || result.sourceHash !== fixture.sourceHash ||
        result.inputDigest !== fixture.inputDigest || result.oracleHash !== fixture.oracleHash || result.purposeHash !== purpose || result.sourceSealHash !== packet.sourceSealHash ||
        result.publicQualificationRecordsWritten !== 0 || result.learnerProgressWrites !== 0 || result.money !== 'RESERVED_NOT_FINAL_COST') fail('PROVIDER_OBSERVATION_MISMATCH');
    const reads = obj(result.fixtureReads);
    if (result.case !== 'json-' + fixture.language || result.measurementBoundary !== 'AFTER_OPERATOR_HOLD_CONSUME_THROUGH_CLEANUP' ||
        !equal(result.fixtureReadCaps, {iterations:60,resultBytesPerRead:90276,failureBytesPerRead:4096,observationWindowMs:30000})) fail('PROVIDER_READ_BOUND_MISMATCH');
    const iterations = z.number().int().min(1).max(60).parse(reads.iterations);
    if (reads.resultFileReads !== iterations || reads.failureFileReads !== iterations ||
        !z.number().int().min(0).max(iterations * 90276).safeParse(reads.resultBytes).success ||
        !z.number().int().min(0).max(iterations * 4096).safeParse(reads.failureBytes).success) fail('PROVIDER_READ_BOUND_MISMATCH');
    const observation = obj(result.fixtureObservation), oracle = fixture.oracle;
    if (observation.fixturePassed !== true || (oracle.kind === 'PHASE_FAILURE' ? observation.executionObservation !== 'PHASE_FAILURE' || observation.phase !== oracle.phase || observation.category !== oracle.category :
      observation.executionObservation !== (oracle.kind === 'INVALID_LEARNER_JSON' ? 'INVALID_LEARNER_JSON' : 'COMPLETE_CASE_BUNDLE'))) fail('FIXTURE_ORACLE_MISMATCH');
    const atPath = (path: string) => { const doc = docs[path]; if (!doc) fail('MISSING_DURABLE_RECEIPT');
      if (preconditions[path] && !equal(preconditions[path], doc)) fail('CONFLICTING_DURABLE_RECEIPT');
      preconditions[path] = doc!; return obj(doc!.value); };
    const hold = atPath(`executionQualificationReservations/${packet.id}`), session = atPath(`executionQualificationSessions/${packet.id}`), capacity = atPath(`executionQualificationCapacity/${packet.id}`);
    const dispatchId = metadataHash({kind: 'qualification', id: packet.id}), sandboxName = 'dsa-' + dispatchId.slice(0, 59);
    if (hold.format !== 'vercel-qualification-hold-v1' || hold.state !== 'CONSUMED' || hold.id !== packet.id || hold.purposeHash !== purpose || hold.providerScopeHash !== scope ||
        hold.authorityRevision !== packet.budgetAuthorityRevision || hold.amountMicroUsd !== packet.amountMicroUsd || result.grossHoldMicroUsd !== hold.amountMicroUsd ||
        session.profileHash !== profileHash || session.sandboxName !== sandboxName) fail('RESERVATION_SESSION_MISMATCH');
    hash.parse(session.receiptHash); const sessionId = id.parse(session.sessionId); z.string().uuid().parse(hold.consumptionId);
    const b = obj(provider.sandbox), s = obj(provider.session), commands = array(provider.commands).map(obj), command = commands[0];
    if (provider.resumed !== false || !equal(provider.routes, []) || commands.length !== 1 || !command || b.name !== sandboxName || b.currentSessionId !== sessionId ||
        b.status !== 'stopped' || b.persistent !== false || b.currentSnapshotId || b.mounts && Object.keys(obj(b.mounts)).length ||
        !matchesPinnedVercelImage(profile.imageReference, b.image) || s.id !== sessionId || s.status !== 'stopped' || s.vcpus !== 2 || s.memory !== 4096 ||
        s.region !== 'sin1' || s.timeout !== 60000 || s.sourceSnapshotId || !equal(s.networkPolicy, {mode: 'deny-all'}) ||
        command.sessionId !== sessionId || command.name !== '/usr/local/bin/python3.13' || command.cwd !== '/opt/satscode' ||
        !equal(command.args, ['-I', '/opt/satscode/supervisor.py'])) fail('PROVIDER_ASSOCIATION_MISMATCH');
    const commandId = id.parse(command.id), commandBody = JSON.stringify({command: '/usr/local/bin/python3.13', args: ['-I', '/opt/satscode/supervisor.py'], cwd: '/opt/satscode', env: {}, sudo: true, attachStdin: true});
    const payloads = { START: {sessionId, commandBodyHash: evidenceSha256(commandBody)}, INPUT: {sessionId, commandId, inputDigest: fixture.inputDigest}, STOP: {sessionId} };
    let previousPhaseAt = instant.parse(hold.createdAtMs);
    z.string().regex(/^\d{4}-\d{2}$/).parse(hold.month);
    for (const phase of ['START', 'INPUT', 'STOP'] as const) {
      const receipt = atPath(`executionQualificationPhases/${packet.id}--${phase}`);
      if (receipt.format !== 'vercel-qualification-phase-v1' || receipt.id !== packet.id || receipt.phase !== phase || receipt.state !== 'ACKNOWLEDGED' ||
          receipt.consumptionId !== hold.consumptionId || receipt.payloadHash !== metadataHash(payloads[phase])) fail('PHASE_RECEIPT_MISMATCH');
      z.string().uuid().parse(receipt.phaseNonce); const phaseAt = instant.parse(receipt.consumedAtMs);
      if (phaseAt < previousPhaseAt || phaseAt > Number(cloud.readAtMs)) fail('PHASE_TIME_MISMATCH'); previousPhaseAt = phaseAt;
    }
    if (capacity.providerScopeHash !== scope || capacity.dispatchId !== dispatchId || capacity.requestId !== packet.id || capacity.attemptId !== hold.consumptionId ||
        capacity.ownerUid !== 'qualification-operator' || capacity.policyHash !== purpose) fail('CAPACITY_RECEIPT_MISMATCH');
    // Historical FREE snapshots are reviewed artifacts, never live preconditions:
    // subsequent jobs legitimately reuse the two slots. No historical reconstruction.
    const slotPath = `executionGlobalSlots/${scope}--${z.union([z.literal(0), z.literal(1)]).parse(capacity.slot)}`;
    const slotSnapshot = obj(cloud.slotSnapshot);
    if (slotSnapshot.path !== slotPath || instant.parse(slotSnapshot.capturedAtMs) > index.qualifiedAtMs) fail('SLOT_CAPTURE_MISMATCH');
    const slot = vercelCapacitySlotSchema.parse(slotSnapshot.value);
    for (const k of ['providerScopeHash', 'dispatchId', 'requestId', 'attemptId', 'ownerUid', 'policyHash', 'slot', 'generation'] as const)
      if (slot[k] !== capacity[k]) fail('SLOT_GENERATION_MISMATCH');
    if (slot.state !== 'FREE' || slot.cleanupProofHash !== provider.stopReceiptHash) fail('STOP_PROOF_MISMATCH');
    hash.parse(provider.stopReceiptHash);
  }
  if (!equal([...fixtures].sort(), qualificationFixtureManifest.map(f => f.id).sort()) ||
      !equal(jobIds.slice().sort(), [...new Set(review.witnessedJobIds)].sort()) || new Set(review.witnessedJobIds).size !== 24 ||
      used.size !== artifactNames.length) fail('EVIDENCE_COVERAGE_MISMATCH');
  const documents: QualificationDocument[] = candidate.entries.map(({policy}) => {
    const q = qualificationSchema.parse({format: 'v1', revision: policy.qualificationRevision, status: 'QUALIFIED',
      policyHash: candidate.policyHashes.find(p => p.qualificationId === policy.qualificationId)!.policyHash,
      suiteDigest: policy.suiteDigest, comparisonRevision: policy.comparisonRevision, graderRevision: policy.graderRevision,
      runtimeRevision: policy.binding.runtimeRevision, imageId: policy.imageId, harnessHash: policy.harnessHash, protocolHash: policy.protocolHash,
      vercel: policy.vercel, dispatchFromMs: index.qualifiedAtMs, dispatchUntilMs: index.expiresAtMs});
    requireFixedDsaQualification(q, policy, pins.nowMs, true);
    return {path: `executionQualifications/${policy.qualificationId}`, value: q};
  });
  const profileQualification = {format: 'feedcode-runtime-profile-qualification-v1', status: 'QUALIFIED', profileHash,
    implementationRevision: index.implementationRevision, evidenceHash: pins.indexSha256, qualifiedAtMs: index.qualifiedAtMs, expiresAtMs: index.expiresAtMs};
  documents.push({path: `executionRuntimeQualifications/${metadataHash(profileQualification)}`, value: profileQualification});
  documents.sort((a, b) => a.path.localeCompare(b.path));
  const audit = {format: 'feedcode-qualification-publication-receipt-v1', evidenceIndexSha256: pins.indexSha256,
    independentReviewSha256: pins.independentReviewSha256, validatorSealSha256: pins.validatorSealSha256,
    candidateHash: index.candidateHash, implementationRevision: index.implementationRevision, profileHash,
    documents: documents.map(d => ({path: d.path, hash: metadataHash(d.value)})),
    preconditions: Object.entries(preconditions).sort(([a], [b]) => a.localeCompare(b)).map(([path, s]) => ({path, hash: metadataHash(s.value), version: s.version}))};
  const publicationDigest = metadataHash(audit); documents.push({path: `executionQualificationPublicationReceipts/${publicationDigest}`, value: audit});
  const result = Object.freeze({status: 'PREPARED_REQUIRES_AUTHORIZED_APPLY' as const, publicationDigest,
    implementationRevision: index.implementationRevision, documents: JSON.parse(JSON.stringify(documents)) as QualificationDocument[], expiresAtMs: index.expiresAtMs});
  prepared.set(result, {documents, preconditions, expiresAtMs: applyUntilMs, readAtMs: input.dynamicReadAtMs, maxAgeMs: index.maxReadbackAgeMs, billingMonth: month});
  return result;
}

export async function reconcileQualificationPublication(documents: readonly QualificationDocument[], store: Pick<QualificationStore, 'get'>) {
  if (documents.length !== 6 || new Set(documents.map(d => d.path)).size !== 6 || documents.some(d => !/^execution(?:Qualifications|RuntimeQualifications|QualificationPublicationReceipts)\/[a-zA-Z0-9_-]{1,128}$/.test(d.path))) fail('INVALID_RECONCILIATION_SCOPE');
  const rows = await Promise.all(documents.map(async d => {
    const observed = await store.get(d.path);
    return {path: d.path, state: !observed ? 'MISSING' : equal(observed.value, d.value) ? 'EXACT' : 'CONFLICT'};
  }));
  return {status: rows.every(r => r.state === 'EXACT') ? 'ALL_EXACT' : 'INCOMPLETE_OR_CONFLICT', rows};
}

/** No provider calls, budget writes, updates or overwrites. On uncertain outcome
 * callers must reconcile the retained exact documents before any retry. */
export async function publishQualificationPublication(plan: QualificationPublication, store: QualificationStore, options: {
  expectedPublicationDigest: string; now: () => number; verifyCompiledSource: () => void;
}) {
  const authority = prepared.get(plan);
  if (!authority || options.expectedPublicationDigest !== plan.publicationDigest) fail('PUBLICATION_NOT_PREPARED');
  options.verifyCompiledSource();
  try {
    await store.runTransaction(async tx => {
      const now = options.now();
      if (now >= authority.expiresAtMs) fail('PUBLICATION_EXPIRED');
      fresh(authority.readAtMs, now, authority.maxAgeMs);
      options.verifyCompiledSource();
      const live: Record<string, Snapshot> = {};
      for (const [path, expected] of Object.entries(authority.preconditions)) {
        const found = await tx.get(path);
        if (!found || !equal(found, expected)) fail('PUBLICATION_PRECONDITION_CHANGED');
        live[path] = found;
      }
      if (financial(live, now) !== authority.billingMonth) fail('BUDGET_MONTH_CHANGED');
      const missing: QualificationDocument[] = [];
      for (const d of authority.documents) {
        const current = await tx.get(d.path);
        if (!current) missing.push(d);
        else if (!equal(current.value, d.value)) fail('IMMUTABLE_QUALIFICATION_CONFLICT');
      }
      const beforeWrite = options.now();
      if (beforeWrite >= authority.expiresAtMs) fail('PUBLICATION_EXPIRED');
      fresh(authority.readAtMs, beforeWrite, authority.maxAgeMs); financial(live, beforeWrite); options.verifyCompiledSource();
      for (const d of missing) tx.create(d.path, d.value);
    });
    options.verifyCompiledSource();
    const readback = await reconcileQualificationPublication(authority.documents, store);
    if (readback.status !== 'ALL_EXACT') fail('PUBLICATION_READBACK_MISMATCH');
    return {status: 'PUBLISHED_READBACK_VERIFIED', publicationDigest: plan.publicationDigest, count: 6, runtimeActivated: false};
  } catch { throw Error('PUBLICATION_UNCONFIRMED_RECONCILE_EXACT_IDS_NO_BLIND_RETRY'); }
}

export { verifyDsaRuntimeSourceFiles } from '../../functions/src/dsa-runtime-source';
