# First production release: current checkpoint

Status: **BLOCKED / NOT_READY**. Target: production-only `satsuniccode`, Firebase + Vercel Sandbox. Gemini and new AI Builder Workspace remain deferred. Only separately approved manual registry workflow commits were pushed to main; no application deployment or public DSA activation occurred.

## Current checkpoint — 2026-10-15 02:00 UTC

Same-case reviewed pre-CREATE recovery ran the one approved VM: CREATE passed, START acknowledged, four actual command GETs verified PENDING at208/3157/6178/10170ms. PENDING_EXHAUSTED, exit UNKNOWN, zero file reads/input/public writes. Root/cgroup remains NOT_VERIFIED. STOP acknowledged; exact provider metadata readback confirms stopped without resume. Both slots FREE and both admission flags FALSE. Monthly and qualification ledgers held600000microUSD/spent0/revision6; final costs unreconciled. Original approval guard remains immutable, append-only recovery guard consumed; no further VM or extra command read authorized. Operator22.523542166seconds includes cleanup and is not learner latency.

Main now contains only the separately human-approved manual registry control-plane commits9102b544 andbbd4fad. Application release source has NOT been pushed/deployed. Actual registry run38668595110 failed TOKEN_EXCHANGE HTTP400; manifests were not verified. Full production release remains BLOCKED/NOT_READY.

## Completed and verified

- Direct human credential approval verified from original question/reply; duration changed to90days, exact Feedcode project scope retained. One token created, privately transferred. Authenticated UI confirms January12,2027 expiry; operational cutoff January11 UTC is deliberately earlier. Exact issued UTC expiry remains unknown.
- Exact project API and Sandbox listing returned200. The runtime project token returned403 for VCR repository listing; its authority was not broadened.
- New Secret Manager `projects/295420145391/secrets/feedcode-vercel-sandbox-runtime/versions/1` seeded after explicit absence. Exact payload and CRC32C readback passed; no value printed or committed.
- Two dedicated runner service accounts, three exact custom roles and four approved IAM policies created/read back. Existing policy members, conditions and audit settings preserved with etag CAS. No account keys. Cloud Run invoker grants remain conditional on exact deployed service metadata.
- Provisioning source reviews passed: credential ingestion10tests, identity/role creation11tests, policy binding6tests. Python3.14.4 execution and Python3.13 syntax checks passed. Ruff/mypy unavailable. These checks cover provisioning, not whole application acceptance.

## Historical R3–R5 Sandbox attempts

R3 created one Sandbox with the immutable JSON image, sin1, 1vCPU, 2048MB, 60second timeout, nonpersistent and deny-all egress. It auto-stopped after60.073seconds. Image association rejected the provider's hostless image reference; no START/input occurred. Evidence-directory creation also failed. These lifecycle observations do not establish code execution or qualification.

R4 used the reviewed correction. CREATE association passed; START failed before input with `QUALIFICATION_IO_UNCERTAIN`. Actual provider command listing is empty. Source cleanup was ACKNOWLEDGED and slot1 became FREE. Total17.026651583seconds is the operator boundary after hold consumption through cleanup, not learner Run/Submit latency. The actual START cause remains unknown; absence of sudo in the local image is only a hypothesis.

Both admission flags are FALSE, freshly verified after R6. Four consumed holds of100000microUSD each remain retained; no settlement/refund occurred. Explicit human approval authorized capacity-only recovery. Exact provider stopped read and transaction succeeded: R3 slot0 is FREE and recovery audit readback passed; reservation, ledger and authority hashes are unchanged. R4 does not qualify the runtime.

R5 diagnostic source was sealed at54inputs, SHA256 `2bcb6a9b098c485ec1da03fdafe69625e53d86ccbbf37bb58f86227560b7077a`, with93local tests and root/Functions TypeScript checks passed. It preserves the first failing HTTP status and fixed error category without raw bodies or credentials. R5 used this revision and captured START HTTP400 with an unrecognized provider code redacted. Exact stopped provider metadata and empty command list were independently read back; cleanup ACK released its slot. Both slots are FREE. Operator time15.73594325seconds includes cleanup and is not Run/Submit latency. Ledger readback: held300000/spent0/revision3 in both monthly and qualification budgets; final costs remain unreconciled. Automatic review initially required exact human recovery approval; the user supplied it and the reviewed operation completed with readback. Separate56input recovery seal `de00078cade9cf4bacca215cdbf58f5d8acc889f9d370b8c7bec84a44eb62de4` and source-sealed isolated wrapper passed independent review after durable-intent correction; bundle preflight passed25inputs with zero provider calls.

## Historical R6 diagnostic checkpoint

R6 used54sealed inputs `27d7ece2ddfa62fe22a3a0bbb14635a016f1adb7e811f270e0dfaf3cb5294990`,119local tests/root+Functions noEmit passed. Actual CREATE passed, START returnedHTTP400 before input; sanitized hint UNCLASSIFIED. Exact code hash is retained; no raw message/body or source was retained. Cleanup ACK and independent stopped/empty-command readback passed. Operator16.993744291seconds is not learner latency.

Fresh financial readback: both admission flagsFALSE, bothslotsFREE, monthly andqualification ledgers held400000microUSD/spent0/revision4. Holds are not final costs. No further opaque paid attempts. Actual START cause remains unknown; the exact provider diagnosis packet was approved and sent; receipt/draft/response hashes were independently verified. Support AI explicitly did not inspect actual session logs and could not create a private case. Its sudo guidance is a hypothesis, not confirmed cause. No image, SDK, command or isolation change has been made to force a pass.

These R3–R6 observations are historical. The bootstrap checkpoint below defines current capacity, money and diagnostic state.

## Current bootstrap checkpoint — 2026-10-15 01:29 UTC

The explicitly approved one-use probe `607e8e8d-b4bd-4e06-8dbd-565bee9d95b4` used the reviewed30-file seal `da76ac8253bd7c3ea1ce934aee4fa67bab152d7c2b93b72a27930da4958560f5`. CREATE passed and the fixed `sudo:false` START was acknowledged. COMMAND_READ failed after four actual status GETs; exit UNKNOWN, zero file reads and zero learner inputs. Root/cgroup completion is NOT_VERIFIED. No per-poll state evidence establishes whether the fourth response was pending or another failure. This does not establish the historical HTTP400 cause.

STOP was acknowledged and exact provider readback verified stopped without resuming. Both slots FREE; both admission flags FALSE. Both ledgers held500000microUSD, spent0, revision5; five consumed holds retained, final billing unreconciled. The one-use approval is consumed and bound to this case/source/purpose. No second VM is authorized by it. Total operator17.661598417seconds includes cleanup and is not learner latency. Local polling/observability correction may proceed within approved scope; another paid case requires fresh explicit approval.

## Budget and registry

The100USDmonthly combined limit and10USDall-in qualification limit remain. Shared image/credential reserve0.50USD; compute qualification subcap9.50USD. The42USDlegacy carry remains reserved/unreconciled; no historical balances changed.

Latest authenticated provider usage shows JSON registry storage, but no Sandbox compute line yet and warns of up to1hour lag. Credits are not counted twice;21.32USDgross plan reserve stays intact. Actual R3/R4/R5/R6/bootstrap final costs remain unknown.

JSON image is uploaded/provider-ready. Native image upload remains unresolved; authenticated repository UI shows no ready image. Do not repeat its push without proper reconciliation and approved VCR access. Runtime token scope is not expanded to solve registry access. A fresh singular repository GET with both exact team/project selectors still returned403. Documented registry-protocol HEAD returned404 for both the unknown native digest and the known-ready JSON positive control; protocol/auth remains unverified and these404s do not establish native absence. No mint/login/upload or credential expansion occurred.

## Remaining release gates

1. Resolve bootstrap command-result evidence with bounded polling/observability; root/cgroup proof remains unverified. Any new paid VM requires fresh explicit approval. Historical START HTTP400 cause remains unknown.
2. Run actual physical/cgroup proof and all required runtime, correctness, isolation, recovery and performance qualification. Local/synthetic tests do not establish these.
3. Reconcile native image, qualify its exact immutable runtime.
4. Freeze concurrent backend/UI/editorial/discovery/config/dependency source and run full candidate checks. Older release195checks and earlier UI/browser proofs are scoped snapshots and are not current whole-candidate certification.
5. Complete genuine Google/Auth/AppCheck/editorial/business acceptance and900paired EN/VI publication. Editorial production preflight allowlist remains closed until technical gates pass.
6. Bind accepted artifacts/provider state to signed bootstrap/readiness; first backend/Hosting deployment, exact service grants, readback and rollback validation; activate automatic main release only after accepted baseline.

## Review and delivery state

Newest aggregate review is BLOCKED. Scoped provisioning passed; the four historical live smoke attempts and the later one-use bootstrap probe did not pass qualification. Reviewed provisioning findings were fixed through six identity/role review cycles and two binding cycles; admission review took three cycles. Full review histories/findings remain in `final-review.json` and scoped evidence. Governed runtime report tooling was unavailable; this report is evidence-based manual reporting, not runtime conformance.

Agent token usage and billed cost: Unavailable. Actual Sandbox final bill: not reconciled. Memory candidates: None.

## Evidence

- `production-credential-human-approval.json`, `production-token-created-readback.json`
- `production-secret-seed-readback.json`, `credential-provisioning-source-seal.json`, `credential-provisioning-quality-gates.json`
- `runner-iam-created-readback.json`, `runner-iam-bindings-readback.json`, `runner-iam-local-review.json`
- `first-json-smoke-r3-admission.json`, `first-json-smoke-r3-entry-reconciliation.json`
- `first-json-smoke-r3-provider-readback.json`, `first-json-smoke-r3-provider-detail-readback.json`, `first-json-smoke-r3-close-readback.json`
- `vercel-usage-r3-readback.json`, `production-credential-fee-envelope.json`
- `r3-capacity-recovery-review.json`, `r3-capacity-recovery-readback.json`
- `first-json-smoke-r5-operator-review.json`, `first-json-smoke-r5-provider-detail-readback.json`
- `first-json-smoke-r5-financial-readback.json`, `first-json-smoke-r5-close-readback.json`, `first-json-smoke-r5-ui-readback.json`
- `first-json-smoke-r6-operator-review.json`, `first-json-smoke-r6-provider-detail-readback.json`, `first-json-smoke-r6-financial-readback.json`, `first-json-smoke-r6-close-readback.json`
- `vercel-start-400-support-draft.md` (APPROVED_SENT), `vercel-support-submission-readback.json`, `vercel-support-response.txt`, `github-workflow-registration-readback.json`
- `final-review.json`, `weekend-handoff.md`

Current bootstrap evidence: `bootstrap-probe-financial-readback.json`, `bootstrap-probe-provider-detail-readback.json`, `bootstrap-probe-close-readback.json`, and `../vercel-firebase-dsa-release-v1/bootstrap-probe-607e8e8d-b4bd-4e06-8dbd-565bee9d95b4.json`.

## Latest observation admission checkpoint — 2026-10-15 01:49 UTC

Direct human answer to call_ae9676caf9c94ed0b08c46c622dcbdfb approved one further probe while lowering qualification to5USD all-in; compute subcap now4.50USD plus0.50USD shared reserve, monthly100USD unchanged. Final30source201856005390921d940d1b9f48fbad11dd1a14a0ca45a9db9f6502c1a9cb9bdc passed30local tests and independent integration review. Case40a690f5-309b-49ce-bccd-eb68ad52c57e invocation stopped at RESERVE: operator lowered combined cap but omitted rebinding liability coverage externalReservationEvidenceHash. Source predicate deterministically rejects that mismatch; actual exception was sanitized.

Both flags immediately closed/read back. Fresh owned-document readback confirms reservation/capacity/session/START/STOP absent, both slots FREE, both ledgers held500000/spent0/revision5. No new Sandbox CREATE was reached; no new hold was created. One-use approval record exists and is bound to this case; no reset, deletion or blind retry. Exact pre-reserve recovery requires reviewed control handling. Earlier bootstrap root/cgroup proof remains NOT_VERIFIED. See bootstrap-observation-reserve-reconciliation.json.

Human now explicitly authorizes committing all release-scope source, pushing main and deploying production AFTER the other-chat Vercel work completes. Condition is not yet met; full gates, coherent candidate, production readback and rollback remain required.
