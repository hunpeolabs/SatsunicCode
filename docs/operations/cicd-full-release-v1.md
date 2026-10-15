# Full production CI/CD — current operations

Scope: this repository, sole Firebase production satsuniccode, Functions us-central1 and Firebase Hosting. Execution provider migration uses Vercel Sandbox. Gemini and new AI Builder Workspace are deferred. Previous operational text is preserved byte-for-byte with hashes in [the archive receipt](../evidence/first-production-release/ci-docs-archive.json); historical provider observations were not converted into Vercel proof.

## One release flow

The single .github/workflows/release.yml owns verify, policy, immutable candidate, closed bootstrap qualification, production admission/deployment and eventual publication. Verification covers dependency audit, release/config/source guards, compiler/unit/build/Rules and isolated emulator E2E. Packaging freezes reviewed Hosting, compiled Functions/standalone lock, runner/config/Rules/indexes and SDK-derived endpoint identities; no deploy-time application compilation or unrelated rebuild. Provider normal dependency/image building is still required.

Prepare stays closed. Manual qualify-bootstrap issues read-only prerequisite proof for the exact current CI/candidate/source/recovery approval and signs it with scoped KMS. Deploy-bootstrap consumes exact numeric artifact/SHA/payload proof. Closed first backend is pending product acceptance, not a full release. Protected main push can become fully automatic only after historical accepted baseline, fresh candidate admission and real postdeploy acceptance/durable promotion are implemented and qualified. Current automatic path is NOT_READY.

## Trust, identities and mutation order

Strict WIF condition binds repository numeric ID/name, refs/heads/main, release workflow and production-environment subject. Separate qualifier metadata, key-only signer and deployer identities. Dedicated runtime/build identities; never grant CI actAs on the default build SA with legacy Editor. Pinned CLI serialization adapter sets the reviewed build account only; manifest and provider verifier require matching runtime/build identity, scale and revision/source/config. No force/delete deployment.

Current KMS public trust is pinned to the enabled readiness version; real CI sign/acquire/admit roundtrip still required. Live metadata must establish same-project billing/APIs/Google provider/Firestore protection/bucket/RTDB and previous Hosting/Rules. Metadata does not establish paid runner, private-data or product acceptance. Secret payload access never follows merely from a secret resource's existence.

Persist journal intent before each ordered component mutation, record actual readback, and reconcile uncertain results before any retry. Preserve predecessor source/component identities and data. First backend recovery uses approved safe-off/compatible roll-forward; RTO/RPO remain targets until measured. No destructive data correction or security-rule rollback.

## Vercel qualification and budget

Backend owns durable permit/start/globalcapacity/input/output/cleanup/cost composition; CI owns provisioning and qualified artifact/readback. Exact SDK3.8.0 is installed in both deployment locks and CJS import checked. Production runner readback now checks live exact project/sandbox metadata with resume=false plus strict live executionQualifications records. Missing signed witness/profile/revision/digest evidence denies activation. This adapter cannot create/start/input/stop or issue qualification; actual provider qualification and explicit short-lived CI credential provisioning remain pending. See the runner readback prerequisite contract below.

Before paid create/start/input, verify account/team/project/region/permissions/plan/usage/headroom and immutable qualified image/session identity. Combined100USD monthly authority includes historical unresolved liabilities and plan; campaign max10USD within actual headroom. Unknown operations/reservations are not zeroed or freed by time passing. Never blind retry/resume or add duplicate sandbox/command. Existing financial/cloud evidence is retained, not deleted by repository cleanup.

Learner execution requires nonpersistent isolated runner, denied egress, protected harness/inputs and bounded memory/time/output. Source hashes/fake-network/SDK-import tests do not prove those guarantees. Actual hostile cases, catalog/language tuples, receipts/outcomes/cost/cleanup/performance and recovery must pass before full release. No Vercel Hosting/domain/Git auto-deploy or implicit Firebase-region move.

## Profile/Progress and current handoff

Only five scoped profile-progress handlers may use approved public admission; preserve Google/Auth/AppCheck/private-owner/quota/schema/CAS/receipt controls and legacy defaults. CI requires explicit closed/pilot/public mode, with prepare/bootstrap closed. Frozen runtime/env and actual revisions must match; ordinary-account public acceptance and scoped close/rollback are required. No broad Rules or shared-actor expansion.

Current bounded root gates: audits0high0critical (26moderate root/22moderate Functions), release/config123passed, compatibility4passed, actionlint/Prettierpassed. Actual shared consumer contract fails ENV_CONSUMER_SET_CHANGED; new closed mode requires current config digest renewal from actual reviewed data. Backend migration, coherent committed candidate/full current gates, Vercel billing/headroom/login, execution grants/RTDB, real qualification/deployment/readback/restore/rollback and automatic baseline promotion remain blockers. No application deployment or paid runner/model call performed by CI lane.

[Approved execution plan](../plans/first-production-release.md), [configuration contract](../production-environment.md), [current checkpoint](../evidence/first-production-release/weekend-handoff.md). Final overall review BLOCKED/NOT_READY; token usage/actual billed cost Unavailable. Memory candidates None.

## Runner readback prerequisite contract

Signed readiness.runner.readback must use format vercel-runner-readback-v1 with profile matching backend vercelRunnerProfileSchema, profileHash/providerScopeHash in the backend hash domains, sandboxName/sessionId of a stopped qualification witness, and unique nonempty qualifications entries containing id/revision/sha256. Each qualification hash covers canonical full backend qualification data and each live record must remain QUALIFIED through readiness expiry. Resource metadata checks one vCPU, sin1,60s timeout, exact digest image, no routes/mounts/snapshot lineage, and exact deny-all policy. Memory enforcement requires real qualification evidence; metadata alone does not measure it.

The CI readback process requires explicit VERCEL_SANDBOX_READBACK_TOKEN and VERCEL_SANDBOX_READBACK_EXPIRES_AT no more than one hour in the future and at least30s remaining. Credential material must never enter signed readiness, candidate files, logs or evidence. No ambient CLI/OAuth refresh or secret-manager payload lookup exists. Workflow secret provisioning is NOT_CONFIGURED; operator device authorization is not a production credential. The read-only adapter relies on surrounding candidate-bound signed admission and does not itself authorize a release.

Full release also requires runner.additionalProfiles to contain exactly one native js-semantics-v1 companion with its imageDigest, qualifiedUntil and complete readback witness. Primary readback is JSON solve; both profiles are read under the same target and readiness window. Native qualification must carry backend native observer/clock/schema hashes; JSON qualification cannot substitute. Separate images/harness hashes/witness sessions are supported. A primary-only record cannot activate the full release.
