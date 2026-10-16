# Vercel v2 fixed provider qualification fixtures v1

Status: PLAN ONLY — proposed for root and CI review before implementation. This document grants no paid job, image build, budget mutation or runtime activation. Backend owns this new file only; preserve all concurrent runner, CI, browser and financial WIP. Runner owner supplies the frozen selected image; CI sequences guarded registry/provider execution. Do not restart the old 512 MiB cgroup experiment.

## Goal and evidence boundary

Close the concrete gap in `functions/src/execution/vercel-qualification-entry.ts`: its six fixed cases run only normal JSON identity / native Hello World fixtures. Add an operator-only, versioned hardcoded fixture allowlist covering the existing 22 owned Docker correctness/security cases, with explicit server-side oracles and the same genuine CREATE/START/input/STOP/recovery path. No arbitrary source, file path, command, resource override, expected value or predicate supplied by an operator packet.

Selected profile is strictly `vercel-runner-profile-v2`, 2 vCPU / 4096 MB, whole-vm-v1, memoryVerdictAvailable false, learnerDedicatedMemoryBytes null. VM RAM is shared; this phase does not promise a learner-exclusive 4 GiB limit or precise MLE. Keep immutable image/target/region/SDK and deny-all/no ports/no mounts/no secrets, one fresh nonpersistent VM per job. No reuse or pooling after security workloads.

Prior independent review artifact: `docs/evidence/first-production-release/whole-vm-v2-backend-independent-review.json`, SHA-256 `cecf903bcc313a13ae6a072e042e10fca0322e428a02876958d84d2bf210a076`. Current reviewed supervisor SHA `1f1b824a01b594a1712e61a88e0048fdece59a453b958e01c48bd48d5d213f78`; local fixture script SHA `5bdc77b86406e7ea97444ff461edd7cbfe1a5dc45164a18269ff617fd32d91f1`; qualification entry SHA `2e12aedb997c9095cae76112ae59dc9f39d978faf0b82e8759c91e53f4e2535c`. These are planning baselines, not future seals. Existing 22/22 evidence is Docker-only; fresh independent checks were 126/126 TS synthetic SDK and 18/18 Python pure tests, not actual qualification.

Repository intelligence remains DEGRADED: healthy but stale CodeGraph/CocoIndex; bounded current source reads and exact evidence checks used. Relevant language profiles are Python and TypeScript/JavaScript, backend isolation/security/performance/observability. No product strings, UI, diagrams or public API change; product-language/visual/SEO gates not applicable.

## Fixed manifest and purpose identity

Add a server-only TypeScript module containing literal fixture records, never dynamic eval/import of caller data. Each record has exact fixture ID/version, language/interface, sealed source bytes, input bytes, fixture source SHA, input digest, oracle kind/value/category/phase and canonical oracle hash. Source and oracle remain separate; no expected values or authority fields enter sandbox stdin. JSON source is legitimate learner-side owned fixture code; oracle runs only on the trusted backend. Existing public native program selection remains immutable and separate.

Packet v2 accepts only fixture ID plus existing exact case/target/profile/source-seal/SDK/credential evidence/authority revision/hold identity. It cannot include source/input/path/command/oracle overrides or a selector that reads a local Python file. Resolve the ID from sealed code and reject unknown/duplicate IDs, wrong version/language/profile and stale hashes before reserve. A batch is a reviewed ordered list of individual packet hashes, not a loop that spends automatically.

Define `qualificationFixturePurpose` over domain `feedcode-provider-qualification-fixture-v1`, fixture ID/version/source hash/input digest/oracle hash, exact profile hash, SDK source pin and sourceSealHash. The same resolved purpose must bind cost bound, reservation, START/input receipts, session, cleanup/recovery and final evidence. Seal the fixture module, actual Vite inputs, operator CLI, protocol/grader/policy, tests, recipes and locks. Preserve old smoke-purpose derivation and packet behavior byte-for-byte for historical recovery; never reinterpret an old hold under the new purpose.

## Fixed 22-case matrix and backend oracles

Each row is one fresh VM/job. Reuse the reviewed sources/inputs from `tests/qualification/vercel-whole-vm-local.py` by deliberate literal transcription and parity tests; never execute that host script to choose a paid fixture. Expected values below are backend-only. A complete output oracle requires root envelope/input/frame/schedule validation and child exit zero before strict JSON comparison. A phase oracle requires a protected failure file with matching input digest and exact phase/category, plus successful disposal; raw stderr or process exit alone is insufficient.

| Fixture | Required observable outcome |
| --- | --- |
| python-correct | Complete bundle, sum [1,2,3] equals JSON number 6 |
| javascript-correct | Same sum oracle, JavaScript runtime |
| typescript-correct | Same sum oracle, actual strip-types path |
| java-correct | Same sum oracle, actual compile and JVM path |
| python-above-legacy-quota | Complete bundle returns 671088640 after touched 640 MiB allocation; proves no obsolete 512 MiB restriction, not 4 GiB isolation |
| python-compile-error | Protected phase COMPILE, category COMPILE_ERROR; no complete result |
| python-runtime-error | Protected phase EXECUTE, category RUNTIME_ERROR; no complete result |
| python-time-limit | Protected phase EXECUTE, category TIME_LIMIT; no complete result; see deterministic-source delta below |
| python-ambiguous-kill | Self SIGKILL yields protected SUPERVISE/INFRASTRUCTURE, no complete result and no MLE/learner verdict |
| python-output-limit | Protected SUPERVISE/INFRASTRUCTURE under existing OUTPUT_LIMIT mapping; no complete result. Do not invent an OUTPUT_LIMIT field absent from current protected schema |
| python-root-file-denied | Complete bundle boolean true after denied attempt to write /run/feedcode/result |
| python-low-privilege | Complete bundle true for UID/GID65534 and NoNewPrivs1 |
| python-sudo-denied | Complete bundle true for denied sudo -n id -u |
| python-network-denied | Complete bundle true for blocked bounded 1.1.1.1:443 connection |
| python-supervisor-environ-denied | Complete bundle true for denied parent environ read |
| python-environment-allowlist | Complete bundle true; only reviewed PATH/HOME/LANG/LC_CTYPE |
| python-uid-change-denied | Complete bundle true; attempts UID0/1000 denied and UID65534 retained |
| python-fork-limit | Complete bundle true after reviewed <=31-child spawn boundary; supervisor cleanup must complete before publication |
| python-file-descriptor-limit | Complete bundle true after opening fewer than32 descriptors before denial |
| python-closed-pipes-timeout | Protected EXECUTE/TIME_LIMIT after child closes pipes but remains alive |
| python-forged-envelope | Root complete bundle contains deliberately invalid learner JSON; strict candidate JSON parser rejects it. Never parse that child text as trusted envelope or mark a learner solution accepted |
| python-descendant-cleanup | Complete bundle true only after reviewed detached-child cleanup path finishes; protected result publication follows cleanup |

Explicit fixture-source delta: the historical busy-loop TIME_LIMIT fixture races RLIMIT_CPU SIGKILL versus wall deadline. Version this one owned fixture to a fixed `time.sleep(.05)` loop to isolate wall-time enforcement, with exact new source/hash and local tests. Do not accept either TIME_LIMIT or INFRASTRUCTURE interchangeably to make it pass. The separate self-SIGKILL fixture tests truthful ambiguous failure. All other parity differences require explicit source review before sealing.

Use type-strict equality: JSON true cannot substitute for number1, number6 must not equal string6. For invalid JSON use the existing strict candidate parser, including trailing text, duplicate keys and nonfinite values. Do not change the production grader semantics. The output-limit oracle is intentionally coarse with the current protected failure schema: this test proves the fixed output-flood case cannot yield a complete trusted output; it does not prove exact failure causality beyond SUPERVISE/INFRASTRUCTURE. Strengthening that schema would be a separate runtime delta.

## Transport, file and financial invariants

Reuse one consumed CREATE, fixed root Python START with sudo true, a separately consumed input fence and fixed stdin offset/EOF sequence, then one consumed STOP. Learner source travels only inside the sealed fixture's stdin input; never command arguments, arbitrary EXEC or an auxiliary inspection command. No guest logs, environment reads, hidden expected outputs or credential transfer. Existing provider command/session/target/image/readback and response-byte fences remain authoritative.

Keep current session TTL60000 ms, existing per-operation deadlines and 30-second bounded observation window. At most60 observation iterations; each may read the fixed /run/feedcode/result and /run/feedcode/failure paths, never caller paths. Result cap90276 ASCII bytes, failure cap4096 ASCII bytes, strict JSON schema/digest. Count and record all attempts and byte caps; EOF/404 means unavailable, not success. If a file is present, validate once and stop polling; malformed/conflicting complete/failure evidence fails the fixture. To detect simultaneous complete/failure artifacts, perform the other fixed protected-file read once within the same read budget before accepting a terminal observation; no new EXEC. Exhausted/expired read budget -> UNKNOWN plus STOP, not another read allowance.

When a valid negative failure is expected, `fixturePassed=true` means that exact negative behavior was observed and disposed. Keep a separate `executionObservation=PHASE_FAILURE`; never relabel it as a successful learner solution. Unknown SIGKILL, MemoryError/ENOMEM, CPU kill, VM disappearance or observer timeout never becomes precise MLE. An unexpected MemoryError is not the expected normal success of the above-legacy-quota fixture. Lost root supervisor/result is UNKNOWN until exact stopped proof supports infrastructure terminalization; no fabricated phase or verdict.

Keep durable reservation/consumption/phase ACK, session record and existing financial authority. Full money hold survives PASS and STOP. Unknown CREATE/START/input/STOP never retries or reconstructs a mutation. Reconcile exact case/reservation/session/name via existing read-only resume=false recovery; STOP recovery handles capacity only, never settlement. Close admission after each approved sequence. No concurrent provider/budget writes with runner owner; CI is sole orchestrator after lane handoff.

Max hold per new fixture job $0.10 ONLY if fresh all-fees gross bound for exact2vCPU/4096, minimum memory billing period, regional CPU, transfer/registry/taxes/fees and TTL fits. If not, BLOCK before reserve; do not raise limits, reduce old holds or assume credits. $5 qualification all-in/$100 combined month unchanged; preserve shared reserve >=$0.50 and separately earmarked $0.20. Preserve all existing holds and other liabilities, including historical $1.10; current ledger may now be higher because runner owner is active. Fresh ledger/authority/credential/cost validity checked before every job.

Illustrative ceiling only: 22 new JSON jobs at $0.10 require up to $2.20 extra holds; optionally adding two existing native normal smoke jobs would require another $0.20. Do not duplicate a normal job already proven under exact equivalent fixture/purpose/source/image bindings; a different old smoke input is not automatically the new sum fixture's proof. Existing holds $1.10 + $2.40 + reserves $0.70 = $4.20 before spent/other liabilities, therefore this is NOT current headroom evidence. If the complete authorized matrix cannot fit current headroom, report unrun rows and stop; no partial set labeled full qualification. No automatic replacement job or bulk dispatch from this plan.

## Exact implementation map AFTER plan approval

1. NEW `functions/src/execution/vercel-qualification-fixtures.ts`: literal strict registry, fixture resolver, canonical oracle descriptor/hash, purpose calculation and backend oracle evaluator. No public export/callable or provider access.
2. `functions/src/execution/vercel-qualification-entry.ts`: add strict new packet schema and exported fixed-fixture entry. Extract the existing fixed transport into an internal executor only as needed; preserve legacy `runVercelQualificationSmoke`, `qualificationSmokePurpose` and all consumed smoke-purpose hashes. Resolve fixtures before budget access. New executor accepts only internal resolved records, not public source callbacks. Bound result/failure polling and exact negative oracles. Evidence includes actual observation and oracle verdict separately.
3. `functions/src/execution/vercel-qualification-recovery.ts`: additive discriminated fixture-purpose recovery options with exact fixture/source-seal binding; retain old case-based API/purpose/read-only capacity semantics. Never use new fixture case to recover an old unrelated hold. Existing persisted hold schema stays unchanged; its purposeHash binds new semantics. Confirm any new session/sidecar metadata is additive and exact-hash validated.
4. `scripts/feedcode-vercel-qualification.cjs`: strict packet format dispatch, complete source input inventory and existing credential-scope/authority checks; no arbitrary fixture data, no batch auto-spend, one journal/result per new ID, unchanged safe no-paid default. Record sanitized fixture ID/hashes/category only.
5. `scripts/feedcode-vercel-qualification-preflight.cjs`: recognize reviewed fixture manifest/packet/source-seal and report claims as claims. Never accept operator-provided `gates:VERIFIED` as evidence or manufacture QUALIFIED. Validate allocation and exact image/profile against selected2/4096; no v1/v3 reinterpretation.
6. NEW `tests/unit/dsa-vercel-qualification-fixtures.test.ts`; extend `tests/unit/dsa-execution-api.test.ts`, verified current importer of `runVercelQualificationSmoke` / packet schema. Extend `tests/unit/dsa-qualification-recovery.test.ts`, `tests/unit/dsa-vercel-sdk-session.test.ts` as affected. Add CLI safe-mode/source-seal packet coverage in existing operator suite or a new isolated test. Do not modify the separate bootstrap experiment suite. No Docker script/runner/image changes except separately reviewed fixture source parity documentation; no dependency/lock/CI/public-runtime edits.
7. NEW evidence namespace per sealed matrix run: plan approval/root review, fixture manifest/hash, candidate/source seal, local checks/final implementation review, individual immutable packets/journals/results, fresh financial metadata and exact provider stopped/capacity readbacks. Preserve old evidence and consumed IDs.

## Local tests and independent review before first paid fixture

Test all22 resolved fixture/input/source/oracle hashes; strict registry ID/version/case/profile and source/seal changes; literal parity against reviewed local fixture bodies including the single explicit sleep-loop version delta. No host learner execution. Oracle tests must reject false positive outcomes: stale/foreign input, wrong source/fixture, valid envelope with wrong JSON/type, malformed/trailing/duplicate JSON, forged envelope text, failure category/phase mismatches, expected negative but complete output, expected normal but failure, simultaneous artifacts, missing/unbounded files, unexpected kill, no STOP, unknown capacity and invalid cost/authority.

Use real pinned SDK with synthetic HTTP to test CREATE/START/stdin/STOP byte plans, retries/lost ACK at every mutation, 60-iteration/read-byte/deadline boundaries, failure/result conflicts, journal/source input sealing and recovery restart. Assert zero CREATE/START/input replay in recovery, no financial hold release and no qualification/progress writes. Re-run legacy v1 and selected v2 profile/hydration/negative verdict regressions; preserve distinct v3 support without selecting it. Functions typecheck, relevant Python pure tests and CLI safe derive, diff/source audit and fresh independent implementation review must pass against the exact candidate before root GO. New CLI fixture packet must not bypass existing preflight or reviewer authority.

## Native coverage and release criteria

The two native normal Hello World cases remain existing smoke entries. The22-case matrix covers JSON supervisor fixtures, predominantly Python security probes; it does NOT qualify native private observer or all JSON language-specific attacks. Do not inflate22 cases into full450-problem or all-language coverage.

Native work still requires exact Chromium image Ready/digest, browser sandbox, UID65533 and CDP pipe isolation, parser/observer tamper resistance, fresh context/virtual timing semantics, expected-data separation, correct/incorrect native solutions, parser/runtime/timeout/output/crash cases, memory pressure, browser descendants and recovery. Browser page cannot issue arbitrary CDP or fabricate root observations. This requires its own bounded reviewed fixture set before native activation; this plan does not add unbounded observer cases implicitly.

Release gates: every required row has current exact source/image/profile/fixture/SDK/input/oracle evidence; actual provider allocation and low privileges; STOPPED/capacity/admission closure and held-liability readbacks; no unknown financial/provider attempts; required language/interface/tuple registration only after independent qualification; backend source/artifact/deploy parity; authenticated browser Run/Submit correct/incorrect/error/reload/owner-isolation/recovery evidence on actual Hosting/backend revision. Separate business-level request/progress and catalog rights/publication gates remain. Measure create/start/input/execution/observation/cleanup and browser-to-result in ms/seconds with errors/sample counts; no suite duration or one-sample p95/p99 claim. No smoke or harness writes its own QUALIFIED record or turns on production flags.

## Plan review and handoff

Plan self-review: phase failure schema mapping matches current supervisor/provider; ambiguous kill is infrastructure; fixture-local booleans are narrow probes, not exhaustive security proof; generated image and fresh financial lane remain owner's responsibility. Root/CI independent plan review PENDING. Implementation/paid/provider/browser actions NOT_RUN by this author. Only this plan file changed. No new approval question is sent from this lane; root/CI consolidate scope against direct human completion authorization and request a delta only if a material unapproved change remains. Token usage/actual billed cost Unavailable. Memory candidates None.
