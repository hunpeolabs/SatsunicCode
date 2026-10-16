# Offline runtime activation assembler

Scope approved by the human's continued Run/Submit implementation request and production plan; coordinator reviewed Step 3 and assigned this isolated offline lane. Ownership: scripts/lib/feedcode-runtime-activation.ts, scripts/feedcode-runtime-activation.cjs, tests/unit/dsa-runtime-activation-builder.test.ts, and scoped evidence. Other source, provider, billing, registry, deployment and publication writers remain with their existing owners.

Repository intelligence: DEGRADED; existing indexes stale/unhealthy. Targeted actual runtime, registration, publication, credential, bank and qualification source reads establish the contract. This is not exhaustive repository impact coverage.

Observed gap: runtime consumers exist but no complete offline assembler connects their immutable manifest/shards, already qualified profiles/policies, publication bindings, private banks and credential metadata. Risk is medium: an incorrect package could be misused as activation authority or leak hidden fixtures. The tool has no cloud writer, provider SDK, credential access, learner execution, environment authority or automatic qualification producer.

Implementation:
1. Require an explicit SHA-256 pin of a private input packet and an independently supplied compiled implementation revision. Accept only existing qualification records, exact evidence bytes, profile, entries, bank records, published document snapshot, credential metadata and integrity record; no synthetic defaults.
2. Check evidence byte hashes against existing qualification evidenceHash. This proves correspondence only. No canonical complete provider evidence schema exists yet. Offline checking cannot establish provider truth or authenticated snapshot provenance; the independent reviewer must validate provenance/coverage before any provisioning.
3. Reuse existing runtime loader, fixed-policy qualification checks, publication resolver/digest and bank decoder. Enforce 2 vCPU/4096MB and complete Run examples plus Submit for each included tuple. Require future overlapping validity windows and consistent source/profile/bank/publication bindings. Do not widen the requested expiry or budgets.
4. Build deterministic immutable shards (at most 128 entries, bounded document bytes), manifest and references. Copy existing authority records without changing status/revision; mutable records and publication snapshots are preconditions only, never writes. Output always PREPARED_OFFLINE_NOT_PROVIDER_VERIFIED, never READY/QUALIFIED. No financial records are accepted or emitted.
5. CLI accepts an explicit private input and reviewed hashes, creates a fresh owner-only directory under /private/tmp, writes only a private package, and prints counts/hashes. Reject symlink/non-private input and non-exclusive output; redact all errors. It cannot apply the package.
6. Focused tests cover deterministic roundtrip through actual runtime, missing/tampered/expired evidence, mismatched policy/bank/publication/source, incomplete modes, resource drift and private CLI handling. Test authority is synthetic in memory only and is never deployment evidence.

Trade-offs: provider provenance/complete qualification coverage, Firebase readback freshness, credential payload and budget availability remain independent mandatory activation gates. Output is a reviewed provisioning input, not an instruction to overwrite existing documents. Provisioner must compare immutable existing bytes, live preconditions, compiled source and budget, then perform its separately authorized operation. Rollback is deleting the new private package; there are no cloud side effects. No UI/product-language change. Continuous financial renewal remains plan only.

## Operator handoff contract

CLI (offline; creates a new 0700 directory under /private/tmp):

```sh
node_modules/node/bin/node scripts/feedcode-runtime-activation.cjs \
  --input /private/tmp/REVIEWED-PACKET/input.private.json \
  --input-sha256 REVIEWED_EXACT_FILE_SHA256 \
  --implementation-revision REVIEWED_COMPILED_IMPLEMENTATION_REVISION
```

Input must be an owner-only regular UTF-8 JSON file, not a symlink, at most 64 MiB. No environment defaults or apply option exist. The packet format is `feedcode-runtime-activation-input-v1`, with these exact fields:

| Field | Required source |
| --- | --- |
| implementationRevision, expiresAtMs, limits | Reviewed candidate and requested activation window; daily <=20, concurrent=1 |
| profiles | Array of existing profile, existing profile qualification, and exact evidenceUtf8 whose byte hash matches evidenceHash; 2 CPU/4096 MB only |
| entries | Existing reviewed registration rows including complete Submit and every public Run example for each included tuple |
| qualifications | Existing qualification records keyed by qualificationId; never created from local results by this tool |
| banks | Encoded private runtime bank records keyed by suiteDigest, from reviewed server-owned banks |
| publications | Exact authenticated Firebase snapshot indexed by document path, including pair/version/dependency documents |
| integrity | Current executionResultIntegrity/current record |
| credential | Existing versioned credential metadata only; no token value |

Do not paste hidden banks or credentials into a chat or tracked file. The tool prints only output path, counts, package hash and runtime revision. Validation errors are redacted. Missing real inputs are a blocker; synthetic unit fixtures must never substitute for them.

Output `immutableDocuments` contains the manifest, shards, banks and unchanged profile qualification/credential metadata. `requiredExisting` contains hashes for live qualification, integrity and publication preconditions, not proposed writes. CI must compare those records with live state before use; it must not apply a generic bulk overwrite or mutate an existing hash-addressed document. No budget/admission/financial record is emitted.

Every package explicitly states `PREPARED_OFFLINE_NOT_PROVIDER_VERIFIED` and `implementationIdentity=EXTERNALLY_ASSERTED_NOT_VERIFIED`. The CLI records the actual local validation bundle digest plus CLI/builder/lock hashes and rejects changes to those three files during its run. This records validator provenance, not a deployed compiled-source seal or authenticated provider evidence. Installed dependencies are not independently attested. CI must verify its actual compiled source seal independently, along with provider evidence provenance/coverage, live publication/authority state, credential payload and financial admission.

Additional review fixes: the tuple key includes slug/revision/language; Run JSON bank must match the exact public input/output; native banks must match current source registry including program/expectations. All remain offline structural checks.
