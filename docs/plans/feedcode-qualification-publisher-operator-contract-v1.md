# Qualification publisher operator contract

Scope: first Python contains-duplicate canary only. This code does not run jobs, fetch provider evidence, review itself, change financial controls or activate a runtime. CI is the sole authorized cloud writer. No apply has been run by this implementation lane.

## Inputs and independent trust

The private input format is `feedcode-qualification-publication-input-v1`. It contains exact `indexUtf8`, `reviewUtf8`, `candidateInputUtf8`, the existing candidate pins (without nowMs), an artifact-id-to-UTF8-byte-string map, and a fresh `dynamicReadAtMs` plus `dynamic` document snapshots. The code is the strict field contract; do not substitute an earlier proposed schema. Every snapshot is `{value, version}` where version is Firestore updateTime encoded as `seconds:nanoseconds`. Keep original authenticated captures and their normalization provenance in the independent review material.

The index pins all artifact byte hashes, the actual profile, verified compiled implementation revision, candidate output metadataHash, SDK pin and exact operator source-seal byte hash. It uses provenance `INDEPENDENTLY_WITNESSED_SEALED_EXECUTION_AND_AUTHENTICATED_READBACK` and records `NO_RAW_ORACLE_REPLAY`. These labels do not authenticate anything. The separately supplied review byte hash must come from the independent coordinator review, with exact index digest, validator seal digest, the 24 witnessed job IDs and every authenticated artifact ID. Copying a test review or generating a positive review from status labels is forbidden. Test fixtures are synthetic in-memory parser cases and are not production inputs.

Artifact mapping:

- `catalog.manifest`, `rows`, `lifecycle`, `sourceSeal`: exact campaign files. Current Python12 real evidence is `docs/evidence/first-production-release/python-tsfixed-canary12/`, reviewed by root. Older cycle6 image rows remain ineligible. JSONL rows must cover exactly Run0/1/2 and Submit, each valid/wrong/invalid, with corresponding lifecycle events.
- `catalog.program`: exact valid-source UTF-8 file from the pinned tuple's validSourcePath. Text is hashed and used to reconstruct input digests; it is never executed on host. Wrong/invalid sources use the existing Python driver literals.
- `catalog.imageMapping`: normalized, independently reviewed actual OCI archive/registry/local identity mapping. Format `feedcode-authenticated-oci-mapping-v1`, fields registryReference, platformManifestDigest, localImageId, rootfs, registryState, indexDigest, configDigest, archiveSha256, implementationRevision, operatorSourceSealHash, catalogSourcesHash. These must be derived from actual archive/Ready/source evidence; none is a new Ready certificate. Digest fields omit `sha256:` except localImageId and layer strings, which retain actual source representation.
- Each of 24 `providerJobs` names packet, journal, result, receipts, provider and sourceSeal artifact IDs. Original operator packet/journal/result files remain unchanged. sourceSeal is the original backend source-seal file; all jobs must match the reviewed operator seal and SDK pin. The current complete fixture manifest is required.
- `receipts` is normalized `{readAtMs, documents, slotSnapshot}`. documents contains the six named reservation/session/capacity/START/INPUT/STOP snapshots. slotSnapshot is separately historical `{path, capturedAtMs, value}` from the FREE slot capture before reuse. Historical job snapshots remain valid while unchanged; they are re-read in the transaction. Historical slots are not live transaction preconditions, because reuse is legitimate. Never pretend a later slot generation is the earlier one.
- `provider` is normalized authenticated current detail `{readAtMs, resumed, routes, sandbox, session, commands, stopReceiptHash}`. commands contains the exact original captured command association. stopReceiptHash comes from the witnessed STOP/cleanup chain, not a newly invented hash of a different current response. The raw-response replay limitation remains explicit. Resource/image/session/command checks run regardless of labels.

Refresh all 24 provider details with read-only authenticated calls **after the campaign**, before freezing the evidence index/review. maxReadbackAgeMs is explicitly reviewed, from1 to900000ms. Their observation times must precede qualifiedAtMs; root review follows the index. This prevents the first job becoming stale merely because the serial campaign took time. Historical FREE captures are not subject to that fresh-provider window. Fresh dynamic publication/budget/integrity reads may follow review, and must exactly match the packet at apply. Refreshing any index artifact changes the index digest and requires a new independent review; do not silently repin it.

`dynamic` permits only the candidate resolver's publication/dependency paths, executionBudgetAuthority/runner-main, executionBudgetMonths/<month>, executionAdmissionControl/runner-main, executionLiabilities/runner-main, executionLiabilityAuthority/runner-main and executionResultIntegrity/current. No collection scan or arbitrary document read is supported. Values are authenticated live reads, never synthetic zero ledgers.

## Private assembly from real reviewed files

CI first supplies a private assembly specification, with `index`, `review`, `candidate`, `dynamic` and `artifacts` entries. Each file entry is `{path, sha256}`; `candidatePins` contains the reviewed candidate pins. `dynamic` file is the authenticated normalized `{readAtMs, documents}` snapshot. This snippet only packages exact existing files; it cannot generate evidence or review decisions. Run only after those files and their pins exist:

```sh
: "${PUB_SPEC:?private reviewed assembly specification}"
: "${PUB_INPUT:?new private output path}"
node_modules/node/bin/node --input-type=module - "$PUB_SPEC" "$PUB_INPUT" <<'JS'
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=(entry)=>{const p=path.resolve(entry.path);if(fs.realpathSync(p)!==p)throw Error('link');const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);try{const s=fs.fstatSync(fd);if(!s.isFile()||s.uid!==process.getuid()||(s.mode&0o077)||s.size>67108864)throw Error('private file');const b=Buffer.alloc(s.size+1);let n=0;while(n<b.length){const k=fs.readSync(fd,b,n,b.length-n,null);if(!k)break;n+=k;}const raw=b.subarray(0,n);if(n!==s.size||(entry.sha256&&sha(raw)!==entry.sha256))throw Error('pin');const text=raw.toString('utf8');if(!Buffer.from(text).equals(raw))throw Error('utf8');return text;}finally{fs.closeSync(fd);}};
const spec=JSON.parse(read({path:process.argv[2]}));
for(const e of [spec.index,spec.review,spec.candidate,spec.dynamic,...Object.values(spec.artifacts)])if(!/^[a-f0-9]{64}$/.test(e.sha256))throw Error('missing reviewed pin');
const indexUtf8=read(spec.index),reviewUtf8=read(spec.review),dynamic=JSON.parse(read(spec.dynamic));
const packet={format:'feedcode-qualification-publication-input-v1',indexUtf8,reviewUtf8,candidateInputUtf8:read(spec.candidate),candidatePins:spec.candidatePins,artifacts:Object.fromEntries(Object.entries(spec.artifacts).map(([id,e])=>[id,read(e)])),dynamicReadAtMs:dynamic.readAtMs,dynamic:dynamic.documents};
const bytes=JSON.stringify(packet)+'\n';if(Buffer.byteLength(bytes)>67108864)throw Error('limit');fs.writeFileSync(process.argv[3],bytes,{mode:0o600,flag:'wx'});
console.log(JSON.stringify({inputSha256:sha(bytes),indexSha256:sha(indexUtf8),reviewSha256:sha(reviewUtf8),cloudWrites:0}));
JS
```

The specification is a packaging manifest, not an approval. Root independently pins the resulting input and prospective publication digest before CI apply. No real packet currently exists in this lane because the full actual provider fixture evidence is not yet available.

## Default inspect command

The frozen handoff supplies an actual validator-seal file and SHA in `qualification-publisher-source.json`. Copy only its exact sealed source set into CI's isolated candidate. Validator seal format is `feedcode-qualification-validator-seal-v1`, with file-path/SHA-256 pairs; it includes CLI, lockfile and every repository module read by the bundle. No hidden settings or credential files are accepted. It is distinct from the deployed compiled-source seal and operator backend source seal.

```sh
: "${PUB_INPUT:?real private packet}" "${PUB_INPUT_SHA256:?reviewed byte hash}"
: "${PUB_INDEX_SHA256:?independently reviewed index hash}" "${PUB_REVIEW_SHA256:?independent review hash}"
: "${PUB_VALIDATOR_SEAL:?exact frozen validator seal}" "${PUB_VALIDATOR_SHA256:?frozen seal hash}"
: "${PUB_COMPILED_ROOT:?actual compiled deployment package}"
node_modules/node/bin/node scripts/feedcode-qualification-publish.cjs \
  --input "$PUB_INPUT" --input-sha256 "$PUB_INPUT_SHA256" \
  --index-sha256 "$PUB_INDEX_SHA256" --review-sha256 "$PUB_REVIEW_SHA256" \
  --validator-seal "$PUB_VALIDATOR_SEAL" --validator-seal-sha256 "$PUB_VALIDATOR_SHA256" \
  --compiled-root "$PUB_COMPILED_ROOT"
```

This prepares a private six-document package and prints its path/hash/publicationDigest. It makes no cloud calls and actually verifies the compiled source package. Installed dependency bytes are not independently attested by a lockfile; CI must use its reviewed dependency environment. The bundle is local validator provenance, not deployed-source evidence.

After root reviews the exact prospective digest and CI holds current apply authority, the same command may add `--apply --publication-digest "$PUB_PUBLICATION_DIGEST"`. This is not a command executed by this handoff. It uses existing ADC for satsuniccode, refuses emulator routing, reads exact preconditions/updateTimes, then creates only absent documents in one transaction. Existing equal bytes are no-ops; conflicts/revocations stop everything. Source, time, budget, integrity and publication are checked again before writes. No runtime env, manifest selection, bank, credential, budget or learner record is written.

Keep the emitted private package **before** an apply starts. On unknown result, use `--reconcile --package "$PUB_PACKAGE" --package-sha256 "$PUB_PACKAGE_SHA256" --validator-seal "$PUB_VALIDATOR_SEAL" --validator-seal-sha256 "$PUB_VALIDATOR_SHA256"`. This performs only six bounded reads and works after the original authority window expires. It never retries writes or generates new IDs/timestamps. Any further apply requires fresh valid authority and exact reconciliation review.

## Current handoff

New owned files only: scripts/lib/feedcode-qualification-evidence.ts, scripts/feedcode-qualification-publish.cjs, tests/unit/dsa-qualification-publisher.test.ts. The originally proposed dsa-qualification-evidence.test.ts already existed and was preserved. Actual cloud writes/provider calls from this lane: zero. The six objects emitted locally are prospective records, not published qualifications. Native failed smoke, native coverage, full catalog and actual production Run/Submit remain separate gates.
