# Feedcode Run/Submit production — 2 vCPU / 4GB

Status: concrete production plan; NOT a production activation receipt. Goal: users on feedcode.me submit their own code, receive trusted results and persisted history through Firebase + Vercel without an operator running commands for each job. Testing is a finite release gate, not the delivered product.

## Authorization and current state

Human explicitly approved one additional two-hour authority window, unchanged budget and 2 vCPU/4GB, **after reconciling running jobs**. This approval was relayed to the coordinator and CI, the sole cloud writer. Renewal is not recorded as complete until an atomic commit and exact readback exist. The same message requested this production plan; it is not interpreted as permission to increase caps, disable security, or install an unlimited recurring financial renewal.

Current monetary boundaries: $100 combined monthly ceiling; $5 all-in qualification allocation composed of $0.67 shared reserve and $4.33 compute. The last recorded $1.10 retained holds are not a live balance. Read current held/spent/external liabilities before any new job; preserve all existing reservations. Production learning jobs use the existing normal monthly admission path, not operator qualification IDs or invented free credit. Do not silently transfer or expand allocation.

Verified source already contains the production request path:

| Responsibility | Existing implementation |
| --- | --- |
| Authenticated client Run/Submit/status/cancel | `apps/web/src/features/workspace/dsa-callable-port.ts`, `functions/src/dsa-callables.ts`, `execution/api.ts` |
| Exact published problem/language/policy registration | `execution/registration.ts`, `dsa-runtime.ts` |
| Durable queue, request idempotency, budget and owner checks | `execution/coordinator.ts`, `execution/budget.ts`, `execution/proofs.ts` |
| Firebase worker invoking Vercel | `dsa-runtime-workers.ts`, `execution/vercel-composition.ts`, `execution/run-submit-worker.ts` |
| Immutable image, dropped learner UID, protected outputs and grading | `execution/vercel-sdk-session.ts`, `functions/runner/`, server graders |
| Exact-session recovery and cleanup | `recoverDsaExecutionsV1`, recovery/cleanup stores |

The unavailable methods in the runtime loader are intentional admission-only placeholders: the secret-bearing worker composes the real provider. The public UI uses V1 DSA callables; legacy `createRun/createSubmission` exports remain closed and must not be used as activation evidence. The earlier runtime-wiring plan's claim that there is no production caller is historical and superseded by current source.

## Production configuration

- Every learner execution receives a fresh, nonpersistent Vercel sandbox, 2 vCPU / 4096 MB, region sin1, deny-all egress, no exposed ports or mounts, fixed 60-second VM ceiling and existing process/output/compile/case limits. No pooling or reuse across users in this release.
- Use pinned JSON and native image digests with dependencies preinstalled. Do not install packages per request. Native Chromium retains its sandbox, NO_NEW_PRIVS and unprivileged browser identity. Only enable native after it passes on Vercel's actual kernel.
- Keep Firebase as authentication, API, queue, trusted grading/history and recovery. The VM's 4GB setting is distinct from Firebase orchestration memory; no unrelated Functions scaling increase is proposed.
- Start with the existing limits: at most one active job per user, at most two global Vercel slots, and the manifest's reviewed daily allowance (schema maximum 20). Keep explicit capacity/rate errors; do not promise an unbounded queue or unlimited usage.
- Only the worker service account reads an exact Secret Manager version. The browser and learner VM receive neither provider credentials nor hidden expected answers. Secret revision and compiled-source revision are explicit deployment inputs.

## Ordered delivery, with a concrete exit for each step

### 1. Reconcile and apply the approved two-hour continuation

Update 2026-10-16 00:46 UTC: CI committed the exact two-document renewal and read it back. See `docs/evidence/first-production-release/two-hour-budget-renewal-readback.json`; expiry is 2026-10-16 02:44:10.388 UTC, caps and holds unchanged. This is a financial continuation receipt, not public runner activation.

CI reconciles the in-progress upload by exact tag/manifest/config/layers, then checks active jobs, phases, sessions and slots. Unknown creation/upload is never replayed. Apply the reviewed two-document authority/liability-authority renewal with a fresh live snapshot and update-time preconditions; retain all money and admission controls. Record new expiry and exact readback. This step does not activate the public runner.

### 2. Publish and prove the final images once

Finish the corrected JSON and rebuilt native image publication. Verify registry private ACL, Ready state, exact digest/config/source chain and resource readback. Run the bounded provider correctness/security cases through the existing fenced operator, including native JS/TS. Fix only observed defects and rerun affected checks after source changes. A passing local image or one Hello World is not full qualification. Java's intermittent compile timeout/kill remains an explicit gate until reproduced/explained on the target environment; do not relax its limits to conceal it.

Exit: immutable image/profile qualification evidence, trusted output, exact allocation, denied egress, sandbox isolation, timeout/descendant cleanup and acknowledged STOP for the enabled scope. Define the campaign and cost packet before starting; no endless repeated green smoke tests. A full native campaign exceeding remaining funds requires a separately reviewed scope/cost decision, not an over-cap run.

### 3. Produce the actual runtime activation package

The offline assembler is now implemented in `scripts/lib/feedcode-runtime-activation.ts` and `scripts/feedcode-runtime-activation.cjs`; its private input and output contract is in `feedcode-runtime-activation-offline-v1.md`. Focused checks pass, but no real activation packet has been assembled because complete reviewed provider evidence remains missing. The tool only copies existing qualification records unchanged and labels every package unverified for production. The separate guarded cloud writer and live readback remain CI responsibilities. It must generate and validate:

- `executionRuntimeQualifications/<hash>` from real reviewed profile evidence, never self-issued fake qualification.
- `executionRuntimeRegistrationShards/<hash>` with at most 128 entries each and at most 256 shards, matching exact published revisions, language, interface, Run example ordinal, Submit suite, image and implementation hashes.
- `executionRuntimeFixtureBanks/<suiteDigest>` containing server-private grading data with digest checks and client-denied access.
- `executionRuntimeManifests/<hash>` binding profiles, shards, expiry, source seal and limits, plus any existing per-policy qualification/integrity records required by coordinator checks.
- Verified `executionRuntimeCredentials/<hash>` metadata for the already approved exact secret version.

Dry-run validates the whole package against current published artifacts and runtime loader before any write. Upload immutable supporting documents in bounded idempotent batches; deploy the selected manifest pointer last. Do not mutate hash-addressed records in place. Exit: the exact manifest loads and all intended registrations resolve to their published content.

### 4. Connect and deploy the production worker path

CI binds `DSA_VERCEL_RUNTIME_REVISION`, `DSA_VERCEL_IMPLEMENTATION_REVISION` and `DSA_VERCEL_CREDENTIAL_REVISION` from reviewed environment inputs. Verify worker IAM, the Firestore create trigger and one-minute recovery schedule, App Check/Auth, private Firestore rules, and the exact deployed service-account/scaling contract. Use the existing production release flow; do not bypass it with manual unrelated deploy commands.

Exit: the deployed callable creates one durable queue entry; the deployed worker executes the selected immutable profile; result history is owner-scoped; duplicate requests/triggers do not create another VM or deliver input twice.

### 5. Accept production through the actual website

On the exact deployed feedcode.me revision, an authenticated canary user performs Run and Submit using both JSON and native interfaces and the registered languages. Verify correct output/Accepted, Wrong Answer, compile error, runtime error, timeout, cancellation, refresh/recovery, owner isolation and persisted history. Capture sanitized request/result bindings and provider cleanup receipts; never publish hidden tests or source/token logs.

Measure request acceptance, queue wait, VM create/start, compile, execution, grading, persistence and user-visible total separately. Initial proposed targets for small representative programs: Run p95 ≤5s and Submit p95 ≤15s, with cold-start distributions reported separately. These are acceptance targets to validate, not measured performance promises or permission to alter the existing hard execution limits.

Exit: real user-facing outcomes and history match the server's trusted results; VM stops; the same workflow succeeds without an operator manually invoking the runner. At most two concurrent users are supported by the initial global capacity.

### 6. Operate continuously within the same budget

The current two-hour financial-evidence maximum cannot support unattended operation by manual renewal alone. Add a **separately reviewed production financial-maintenance job**, proposed every 30 minutes, that refreshes verified evidence with a window no longer than two hours and never changes monetary caps or clears holds.

A naive recurring timestamp update is prohibited. Existing START/INPUT checks bind the current authority revision. Introduce a narrow ingress-drain mechanism that blocks only new admissions while allowing already-admitted queue jobs to finish. Do not flip the global admission control merely to drain: that would deny in-flight START/INPUT. Drain queued and active jobs, verify cleanup and no unresolved provider mutation, then atomically rotate authority/coverage and reopen ingress after readback. If drain or evidence validation fails, keep new admission closed and retain recovery/cleanup. Decide the ingress record/schema and test its concurrency paths before implementing this delta.

Cost finality is a separate operational gap: the actual Vercel verifier currently leaves `finalCostDsa` unavailable. Trusted execution outcomes can still be committed, but holds cannot be safely released. Implement an evidence-backed billing/reconciliation adapter or retain full conservative holds until authoritative settlement; never infer actual spend from elapsed execution time. Without that adapter, a bounded pilot can work but eventually reaches its cap, so it must not be called sustainable always-available production.

Alert on low remaining budget, stale financial evidence, credential expiry, queue age, failed/unknown cleanup and repeated infrastructure errors. Keep logs redacted. At the monetary ceiling or invalid evidence, stop new work and show honest availability; preserve status/history and cleanup. Recurring production maintenance is a new reviewed implementation scope, not silently enabled by the one-off two-hour approval.

### 7. Expand the advertised catalog and retain rollback

Use canaries as rollout verification, not as a claim that all content works. Finish qualification/publication coverage for the existing target of 450 problems and 1,740 language/problem tuples; only registrations actually qualified and published become runnable. Full completion requires the whole advertised scope, not the first two examples. Track JSON/native and each language independently.

For rollback, disable new admission or select a previously qualified immutable manifest through the release process. Retain original manifests, private banks, source compatibility and exact session bindings for pending recovery. Never edit an old manifest's `enabled` field under its old hash: hash mismatch would also break recovery. No automatic job recreation or hold refund during rollback.

## Ownership, risks and completion

Root/backend: final runner defects, activation assembler and registrations, finite qualification coverage, production financial-maintenance/billing implementation. CI: one cloud writer for reconciliation, approved renewal, registry, credentials, activation/deploy and readback. UI lane: in-context availability/verdict/recovery/history checks and Product Language Gate if behavior or displayed semantics change. This plan owns no production mutation itself.

Highest risks are native kernel sandbox compatibility, Java timing on actual hardware, authorization/immutability drift, authority rotation mid-job and unimplemented authoritative cost finality. Keep source/provider/public production evidence separate. CodeGraph is stale and CocoIndex stale/unhealthy; bounded source inspection was used, so this is not an exhaustive architecture audit.

Done means a real user on the deployed site can repeatedly Run/Submit, see trusted persisted results, recover after refresh, and receive truthful quota/service status; fresh sandbox jobs and their cleanup require no manual operator action. Unattended scheduled maintenance must survive multiple authority windows within the same caps. Production is not marked complete while native, billing sustainability, deployed registration or authenticated acceptance remains unverified.

No production-code edits or cloud writes were made to create this plan. Final review: PLAN_REVIEWED, PRODUCTION_NOT_READY. Token usage and actual billed cost: Unavailable. Memory candidates: None.
