# Native pipe direction and pre-cleanup browser exit diagnostic addendum

Plan ID: FEEDCODE-NATIVE-PIPE-EXIT-DIAGNOSTIC-v1
Status: PLAN_ONLY_AWAITING_ROOT_REVIEW. No implementation, Docker, build, registry, provider, financial or shared-source operation is authorized by this document. Candidate c47 and its four-file source packet stay frozen. A UI Docker lease is active; do not acquire/run Docker before explicit release and assignment.

## Baseline and repository intelligence

Exact private image baseline: `/private/tmp/feedcode-native-stage-image-kt3sgy0f`, index `c47eb625256a382dba661733d38a33173b609a7a4694ccdf82d8eade633d4ea1`, platform `0443d476df74806d02eb19624b161984d8ce3701e7de0ca2d26802da6093b730`, config `1b965cc24f978cbb8c72f8dfd1f1edc2138364aa61026955d158531582f89f2c`. Root local image review: `docs/evidence/first-production-release/native-stage-image-v1/root-review.json`. Four-file source approval: `native-stage-diagnostic-implementation-root-review.json`; candidate `/private/tmp/feedcode-native-stage-v1-vfiv9k0c`.

CodeGraph/CocoIndex were queried for native main/CDP and verified against source in this lane. They do not index this exact private successor; intelligence is DEGRADED for this delta, with bounded source/test/receipt verification rather than exhaustive impact. Python3.13 Linux-root native runner; TypeScript/Zod3/Node22 operator. Profiles: universal, Python, TypeScript, backend/security/observability. No product UI, database or public API change.

## Observed gap, not a provider root-cause claim

Actual c47 local HelloWorld Run0 returned protected SUPERVISE/INFRASTRUCTURE, exit70, `NATIVE_CDP_VERSION_CDP_CLOSED`, duration9436.07125ms and verified cleanup. Current CdpPipe collapses write BrokenPipe/OSError and read EOF into CDP_CLOSED. The native handler samples process.poll only as an argument to a helper that detects OOM/ambiguous SIGKILL; ordinary exits and RUNNING-at-observation are not retained. Cleanup subsequently kills/reaps the process, so sampling exit afterward can misattribute cleanup SIGKILL as initial failure. No recorded evidence proves namespace failure or provider viability.

FD mapping appears consistent by source: command-read to3, response-write to4, pass_fds retains both. Chromium source documents these directions; CPython3.13 child_exec closes unkept FDs after preexec. This is static assessment, not a runtime FD attestation.

## Smallest change

1. `native/cdp.py`, CdpPipe.call: change only existing write BrokenPipeError/OSError classification to CDP_WRITE_FAILED; change zero-byte read to CDP_READ_EOF. Preserve deadlines, packet/session checks, pipe topology, method set and all other I/O/error behavior. Keep legacy CDP_CLOSED vocabulary accepted for old image receipts. Do not add read retries, calls, subprocesses or stderr handling.
2. `native/main.py`: extend the finite reasons with these two literals. Keep existing three-element diagnostic tuple intact. Add one optional validated `browser_exit` field to NativeFailure/stage_failure, with default absent. Snapshot exactly once, synchronously, using process.poll in the CDP failure handler BEFORE any pipe/process/context/directory cleanup. No waits, repeated polls, clock extension or extra child creation. Capture only for the originating CDP_VERSION exception with either new pipe reason. Preserve the existing child-exit policy precedence: an OOM-controlled MEMORY_LIMIT remains unchanged; ambiguous kill still produces BROWSER_CHILD_KILL, with the captured suffix retained on that infrastructure failure. Other stages, controlled learner verdicts, timeouts and successful frames keep existing behavior.
3. Fixed classifier: None => RUNNING (only alive-at-observation, never healthy or eventually alive); exact int0 => EXIT_ZERO; exact int1..255 => EXIT_NONZERO; negative SIGABRT/SIGTRAP/SIGSYS/SIGSEGV/SIGKILL/SIGTERM => corresponding literal; other exact int in -64..-1 => OTHER_SIGNAL. Missing process, bool/non-int/out-of-range return, or poll exception => UNAVAILABLE without inspecting exception text. No numeric exit, PID or timestamps need be emitted. Use this single captured observation for both existing child-exit checking and classification; do not poll again for diagnostics. If poll cannot be observed, use UNAVAILABLE and pass no invented exit code to the existing policy check; enrichment exceptions must not replace the originating pipe failure.
4. Preserve the optional field whenever primary failure is rewrapped by cleanup_preserving_failure and preserving_cleanup/native_directory. Never overwrite primary stage/reason or manufacture a post-cleanup exit class. Cleanup failure still escalates controlled failures to infrastructure according to current policy; controlled verdicts without cleanup failure remain unchanged. Diagnostic enrichment failure must not replace primary error or block cleanup/STOP.
5. Emit exactly ONE fixed marker: current primary marker, optional `_CLEANUP_FAILED`, then `_BEXIT_<class>` only for eligible prelearner CDP_VERSION pipe failures or their existing BROWSER_CHILD_KILL translation. Retaining the existing kill translation may take diagnostic precedence over direction; the suffix records observed SIGKILL without asserting OOM or namespace cause. Example `NATIVE_CDP_VERSION_CDP_READ_EOF_CLEANUP_FAILED_BEXIT_EXIT_NONZERO`. Eleven exit classes ×three emitted reasons (CDP_WRITE_FAILED, CDP_READ_EOF, BROWSER_CHILD_KILL) ×two cleanup variants =66 new suffixed markers; exhaustive length arithmetic max71, below existing80 invariant. Generic new reasons at other stages may use the existing unsuffixed marker construction. No second marker line, no free-form suffix, no raw stderr/exception/source/CDP bytes.
6. Operator diagnostics: mirror finite reason/exit vocabularies and add ONLY those66 suffixed categories. Retain all legacy categories, 16KiB log limit, existing deadline, newline/truncation/ambiguity handling and UNTRUSTED_FIXED_STDERR_HINT_NOT_VERDICT authority. Do not append arbitrary parsed strings or broaden regex acceptance. The diagnostic never grants qualification, changes protected failure or selects a fix automatically.

## Exact six-file implementation boundary after approval

| File | Frozen baseline SHA256 | Change |
| --- | --- | --- |
| functions/runner/native/main.py | 687c1e874fffd6360091a64daf8efdfd136ffafb47d692070430e2f557642703 | One precleanup snapshot, finite optional field and preserving one-marker emission |
| functions/runner/native/cdp.py | 7c00e1422cf7a9808c6e1fdc88010c012b7da97c0890203233b35c4a9f8525d5 | Two existing pipe failure sites get distinct fixed literals |
| functions/src/execution/vercel-qualification-diagnostics.ts | 44d0e524687c784771c3d8283f2de64028b7fc9d313ae3b90ec72942cba1f158 | Exact finite allowlist parity;66 eligible suffix categories |
| tests/unit/dsa-native-cdp-data.test.py | b939f12d99d96b67e52f0ab35b097262202bc688c27b62b63f8270bbc9623a2a | Mock write failure/read EOF classification and existing protocol guards |
| tests/unit/dsa-native-failure-diagnostics-data.test.py | c4f280e7d2638a32920563beb49f3af928baab6494fd00a75e57a447e2de62bc | Classifier/capture timing/primary preservation/finite parity mocks |
| tests/unit/dsa-native-stage-diagnostic.test.ts | 9d0d3305a934006f3502c4f96770eebebd8700a5f5c35c31c9d17350d5c038e9 | Operator acceptance/rejection and legacy compatibility |

Create a new private successor from these exact baselines after root review. No edits to c47 private tree, shared checkout, c9/current CI campaign tree, current READY tags, or previously approved source seals. If CI integrates another diagnostics delta first, STOP and review the changed baseline; do not overwrite it. Shared helper tests may run unchanged; a seventh protected file requires explicit delta review.

## Tests and acceptance

All listed new tests are NOT_RUN because this is a plan.

- Mock CdpPipe write BrokenPipeError and OSError => CDP_WRITE_FAILED; zero-byte read => CDP_READ_EOF; partial writes still work; deadlines/notifications/foreign IDs/packet byte-message limits unchanged. No browser or learner on host.
- Exhaustive classifier: None, zero, positive codes1/255, selected negative signals, other bounded signal; bool, strings, oversized/invalid values, missing process and throwing poll => UNAVAILABLE; no exception text retained.
- Mock complete CDP_VERSION failure path: poll called once BEFORE pipe.close/cleanup/tempdir cleanup; cleanup changes process to SIGKILL but emitted class stays captured EXIT_NONZERO or RUNNING. Primary reason/stage and optional class survive pipe/process/directory cleanup failures, including combinations; cleanup still attempted when enrichment or close fails.
- Existing c47 legacy marker, parser/checker kill distinction, controlled runtime/compile/time/memory failure behavior and successful native DSAN0001 bytes remain compatible. No exit suffix for OBSERVE/user-code failures, successful runs or unrelated categories.
- Python/TS exact vocabulary parity; all66 suffix variants accepted only at CDP_VERSION and the three specified emitted reasons; max71 characters; legacy markers accepted. Unknown class/stage/reason, suffix at other stage, raw number/path/extra text, missing newline, multiple known markers and oversized log stream remain rejected/truncated/ambiguous as before.
- Run focused Python data tests for CDP, failure diagnostics and cleanup; focused TS native diagnostic plus existing protected-failure/qualification diagnostics tests; Python AST; backend and focused TypeScript typechecks. Fresh final review must pass on exact six-file patch before build.
- Only after separate Docker lease/build assignment: new image recipe/export/source parity and ONE bounded local owned native smoke, preserving sandbox/NNP/UID/resources. Local engine may still fail; acceptance of this diagnostic change is finite accurate failure enrichment +cleanup, not native semantic PASS. Actual provider root cause still requires its own exact-image observation.

## Preserved contracts and operational gates

No Chromium args/version, UID/GID, NNP, capabilities, sysctl, namespace, seccomp, FD mapping, pipe privacy, network, limits, wall deadlines, input/expected separation, native success frame, protected failure schema, cloud collections, SDK/request/fence set, paid job count or budget change. No raw Chromium stderr capture in this addendum. No additional EXEC or log calls; only existing fixed root marker consumed by existing bounded operator diagnostic flow.

Native main+cdp asset hashes, harness, image/index/platform/config, profile/purpose and complete operator/compiled seals will change after implementation/build; regenerate and independently review, do not reuse c47 or earlier sealed purpose. Existing image/holds stay immutable and retained. Future VCR fee graph must be reviewed against the existing shared670000 reserve before push; current full-image-one-month increment53728 exceeds cushion9943. This plan does not resolve that financial gate, renew authority or authorize any provider probe. CI remains sole registry/provider writer.

Rollback: do not select/publish the new candidate; retain c47 and earlier artifacts. No deletion or hold release. Root approval of this plan authorizes only the explicitly assigned next private implementation stage; image build/push/paid qualification remain separate assigned gates.

Sources reviewed: immutable private baseline files above, c47 local lifecycle/protected failure and image handoff; https://raw.githubusercontent.com/python/cpython/v3.13.0/Modules/_posixsubprocess.c (inheritability/preexec/close order); https://chromium.googlesource.com/chromium/src/+/HEAD/content/public/browser/devtools_agent_host.h (FD3/4 contract). These upstream references are not an exact Chromium155 runtime attestation.

Plan self-check: six-file boundary, finite66-marker/max71 proposal, primary/cleanup preservation, no raw data/control weakening, unknown RUNNING race and ordinary-exit attribution limitations explicit. Implementation/review/test/build/provider: NOT_RUN. Token usage and billed cost: Unavailable. Memory candidates: None.
