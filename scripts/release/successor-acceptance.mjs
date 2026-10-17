import { assert, canonical, sha256, REQUIRED_CHECKS } from "./core.mjs";
import { checkAssessment } from "./evidence.mjs";
import { verifyKmsEnvelope } from "./kms.mjs";

// Validate acquired, signed evidence. This module neither produces successful
// checks nor converts anonymous smoke / a deployment exit code into acceptance.
export function verifySuccessorAcceptance({
  bytes,
  envelope,
  manifest,
  policy,
  intent,
  journal,
  receipts,
  now,
}) {
  assert(
    Buffer.isBuffer(bytes) &&
      bytes.length > 0 &&
      bytes.length <= 1024 * 1024 &&
      Number.isSafeInteger(now),
    "SUCCESSOR_ACCEPTANCE_INPUT_INVALID",
  );
  const signature = verifyKmsEnvelope(
    bytes,
    envelope,
    policy,
    manifest.revision,
  );
  assert(
    signature.subjectName === "successor-acceptance.json" &&
      signature.runId === intent.executionRunId &&
      signature.runAttempt === intent.executionRunAttempt,
    "SUCCESSOR_ACCEPTANCE_SIGNATURE_CONTEXT_INVALID",
  );
  const assessment = JSON.parse(bytes.toString("utf8"));
  checkAssessment(assessment, manifest, sha256(canonical(policy)), now);
  const deployed = journal.at(-1),
    journalHash = sha256(canonical(journal)),
    intentHash = sha256(canonical(intent));
  assert(
    journal.length > 0 &&
      journal.every((r) => r.intentHash === intentHash) &&
      deployed.state === "DEPLOYED_PENDING_ACCEPTANCE" &&
      assessment.scope === "hosting-publicDiscovery-only" &&
      assessment.intentHash === intentHash &&
      assessment.deploymentJournalDigest === journalHash &&
      Date.parse(deployed.recordedAt) <= Date.parse(assessment.issuedAt) &&
      Date.parse(assessment.issuedAt) <= now,
    "SUCCESSOR_ACCEPTANCE_DEPLOYMENT_BINDING_INVALID",
  );
  assert(
    receipts &&
      canonical(Object.keys(receipts).sort()) ===
        canonical([...REQUIRED_CHECKS].sort()),
    "SUCCESSOR_ACCEPTANCE_COMPLETE_RECEIPTS_REQUIRED",
  );
  for (const check of REQUIRED_CHECKS) {
    const receiptBytes = receipts[check];
    assert(
      Buffer.isBuffer(receiptBytes) &&
        receiptBytes.length > 0 &&
        receiptBytes.length <= 1024 * 1024 &&
        sha256(receiptBytes) === assessment.checks[check].evidenceDigest,
      "SUCCESSOR_ACCEPTANCE_RECEIPT_DIGEST_MISMATCH",
    );
    const receipt = JSON.parse(receiptBytes.toString("utf8"));
    assert(
      receipt.schemaVersion === 1 &&
        receipt.kind === "feedcode-production-check-v1" &&
        receipt.check === check &&
        receipt.environment === "production" &&
        receipt.project === manifest.project &&
        receipt.revision === manifest.revision &&
        receipt.payloadHash === manifest.payloadHash &&
        receipt.intentHash === intentHash &&
        receipt.deploymentJournalDigest === journalHash &&
        receipt.status === "PASSED" &&
        receipt.synthetic === false &&
        receipt.mocked === false &&
        Date.parse(receipt.observedAt) >= Date.parse(deployed.recordedAt) &&
        Date.parse(receipt.observedAt) <= Date.parse(assessment.issuedAt) &&
        Date.parse(receipt.expiresAt) > now &&
        Array.isArray(receipt.observationIds) &&
        receipt.observationIds.length > 0 &&
        receipt.observationIds.length <= 100 &&
        receipt.observationIds.every(
          (id) =>
            typeof id === "string" && /^[A-Za-z0-9_./:-]{1,500}$/.test(id),
        ),
      "SUCCESSOR_ACCEPTANCE_LIVE_RECEIPT_REQUIRED",
    );
  }
  return {
    schemaVersion: 1,
    state: "ACCEPTED_SCOPED",
    scope: assessment.scope,
    intentHash,
    journalHash,
    acceptanceHash: sha256(bytes),
    fullProductReadiness: "NOT_ATTESTED_BY_SCOPED_RELEASE",
  };
}
