# Bootstrap observation window delta v1

Status: LOCAL OBSERVATION FIX AUTHORIZED within existing human hardening/at-most4 GET/shared15s scope by root clarification; NEW PAID CASE NOT AUTHORIZED. Prior one-VM approval is consumed. Preserve historical30-file da76ac8253bd7c3ea1ce934aee4fa67bab152d7c2b93b72a27930da4958560f5 source/proof. Implement/test/freeze local timing and fixed observability only; update new exact approval binding only after an actual additional human receipt. Coordinator requests the extra VM only after concrete local review.

## Actual evidence and limits

Case607e8e8d-b4bd-4e06-8dbd-565bee9d95b4 used the exact approved image/SDK and fixed owned sudo=false probe. Actual report: CREATE association passed; START ACK843.407416ms; commandGets4, aggregate command-read1152.429333ms; fileReads0; failedStage COMMAND_READ; exitClass UNKNOWN and IO_UNCLASSIFIED; STOP acknowledged. Total17661.598417ms is AFTER_HOLD through cleanup, not learner or Run/Submit latency. Actual verified command receipt hash exists, but no UID/cgroup/root-file metadata was observed.

Independent readbacks: `docs/evidence/first-production-release/bootstrap-probe-provider-detail-readback.json` confirms stopped/resume=false; `bootstrap-probe-financial-readback.json` confirms both admission flags false, both slots free, both held ledgers500000microUSD, spent0/revision5, consumed one-use approval, START/STOP acknowledged. No command listing was performed or is proposed. Final billing remains unreconciled.

The only source path to the fourth logical command GET is three earlier successful validations with exitCode=null, given the source's one-shot transport/global counter. This supports first-three pending status as a bounded source inference. The fourth outcome is UNKNOWN: pending exhaustion, local schema/association failure or another unclassified read failure are not distinguished in the saved report. Do not assert all four pending, that the process hung, that it ran as root, or that sudo alone caused the previous400.

## Source-grounded observation weakness

The current loop has four reads and only three250ms pauses, so intentional waiting totals750ms. Combined with1152.429333ms of actual GET work, the observation component was approximately1902.429333ms, apart from other overhead; it did not intentionally use the existing15-second read allowance. This is an observation weakness, not proven provider startup latency or a Python code defect. No deterministic root/probe defect has been established from the current evidence. Do not change the image, Python, cgroup code or root guard on speculation.

## Smallest selected delta

Keep the exact probe bytes, image digest, SDK pin, command body/sudo=false/stdin=false, nonce/root guard, empty-owned-cgroup checks, result schema, network policy, resource limits and production code unchanged.

1. Schedule at most four command GET attempts at monotonic offsets0,3000,6000,10000ms from read-budget start immediately after START ACK. Before each intentional poll, wait only until that absolute target; do not add intervals cumulatively after HTTP latency. If a previous read has already passed the next target, that one scheduled poll may dispatch once when the prior read completes; do not add extra catch-up calls, a full new interval, or extend the budget. Only successfully verified pending status advances to the next scheduled poll.
2. Preserve the shared15-second read cutoff,45-second overall work cutoff and60-second provider lifetime. Each request deadline stays<=5s clipped to remaining shared read/work time. The existing normalized actual-HTTP global counter<=4 remains authoritative across SDK attempts/routes. Root-file observation shares the same remaining15s budget; it does not reset a new timer. A completed result at an earlier poll stops immediately; no mandatory four reads if already done.
3. Retain a bounded array of<=4 observations, each only ordinal1..4, monotonic elapsedMs from read-budget start, fixed statusClass and optional hash of the strictly verified selected command receipt. No raw response, args/source, paths, environment, exception text or new arbitrary provider value. Record elapsed time when response/error classification completes; an over-budget completion is recorded as late and never accepted as successful. No truncation to make timing appear compliant.
4. Fixed status classes distinguish verified PENDING, EXIT_ZERO, EXIT_NON_ROOT, EXIT_UNSAFE_CONTEXT, EXIT_PROBE_FAILED, UNEXPECTED_EXIT, HTTP_FAILURE, SDK_SCHEMA_FAILURE, LOCAL_SCHEMA_FAILURE, ASSOCIATION_FAILURE, NETWORK_OR_BOUNDARY_FAILURE, per-request READ_TIMEOUT and shared-window READ_DEADLINE. Classify at owned code points/parser results; never trust arbitrary provider error.message as an internal failure enum. Keep existing sanitized HTTP/code hints separately.
5. Add a fixed terminal observationFailure category: PENDING_EXHAUSTED only when all permitted reads were successfully verified pending, READ_DEADLINE when the monotonic read cutoff was reached, and the distinct owned read/validation category for other failures. Preserve lastVerifiedStatusClass/receipt hash independently of a failed later read. No more generic IO_UNCLASSIFIED as the sole explanation for intentional poll exhaustion.
6. Keep one CREATE/START, zero input/learner/browser/child process, one STOP fence, exact cleanup association and capacity-only release. Missing/late result remains failure/unknown, never fallback EXEC, broader filesystem permissions, extra GET/list/resume or a second START. The original case is never queried again by this proposal.

This improves observation and evidence; it does not guarantee that the process finishes by10–15s or establishes the original400 cause. If four spaced reads still fail, retain the precise new classification and stop; no automatic further VM.

## Identity, approval and financial binding

Add the literal observation schedule/read budget to the diagnostic profile (or a fixed observation-protocol revision included in its hash), so the new profile/purpose explicitly describes what was measured. Source seal changes as well. Keep the command/probe hash equal only if actual bytes are equal; new case nonce makes the new command-body hash case-specific. Derive all values with the existing canonical helpers, not hand-written hashes. Production runner profiles/registrations remain untouched.

A new approval receipt must explicitly authorize exactly one new VM, the observation-only source change, required empty cgroup test unchanged and at most100000microUSD new hold. Bind its exact receipt hash and question/plan in the packet/CLI; retain the fixed literal receipt guard and create-once executionQualificationBootstrapApprovals/<newReceiptSHA> record before reserve/CREATE. Do not accept arbitrary approvalHash, delete/reset the consumed original approval, reuse the original case UUID, or mutate old evidence.

The currently verified500000microUSD remains held. One newly approved100000microUSD hold would yield at least600000microUSD held, before other existing obligations. Keep the existing100USD/month and10USD qualification ceilings, shared registry/subscription/legacy liabilities, fresh headroom/authority/scope checks and full all-fees purpose-bound floor. The resource/lifecycle envelope does not increase: same60s VM life and4GET/4file ceilings, no new image/storage. Propose the same0.10USD full conservative reservation, not an estimated final bill. Reject if the reviewed floor or actual headroom requires more. Update the prior-held precondition from400000 to the current verified500000; never erase earlier holds.

## Exact proposed changed files under local hardening authorization; paid binding after new human approval

- `functions/src/execution/vercel-bootstrap-qualification-entry.ts`: monotonic absolute poll targets, profile observation identity, bounded typed observation results and owned failure classification; new exact approved receipt literal/prior500000 guard.
- `scripts/feedcode-vercel-bootstrap-qualification.cjs`: pin the new exact human receipt/question/plan and minimum prior-held scope, preserve all existing prechecks and one-use behavior. No new credentials or SDK methods.
- `tests/unit/dsa-bootstrap-qualification.test.ts`: deterministic pending/late/fourth-malformed schedules, proof metadata, approval reuse and financial invariants.
- New source seal/review/handoff and immutable approval/case evidence after checks. No edit to fixed Python probe, shared budget/transport, production runner/callables/workers, images or SDK.

## Meaningful local verification before paid intake

Use synthetic monotonic time and actual pinned SDK with synthetic HTTP, not provider calls:

- Exit visible at3s: current250ms loop exhausts before visibility; new schedule observes it at second intentional poll. Exit visible at9s: observed by scheduled10s poll if the real request completes inside remaining budget. This demonstrates scheduling behavior only, not actual provider latency.
- All four verified pending: precise PENDING_EXHAUSTED with<=4 observations/actualGETs and no file read, followed by STOP/retained hold.
- Fourth response malformed/foreign: first three pending observations retained, fourth LOCAL_SCHEMA/ASSOCIATION failure, never mislabeled all-pending.
- Hanging read/HTTP500/SDK hidden retry: one-shot boundary denies resend, actual GET counter stays<=4, timer abort and shared cutoff hold, no fresh-route retry workaround.
- HTTP latency crossing target offsets: absolute scheduling does not drift/add another interval; no poll dispatched after read/work cutoff; root-file read clipped to same budget.
- Root success, nonroot/unsafe context, failed empty group metadata, output404/oversize/foreign nonce, STOP uncertainty and single-use approval remain covered.
- Fresh root/Functions compilation, scoped review and exact source-sealed CI copy. Preserve the previous30-source proof and original607 outcome.

## Human decision requested by coordinator

Local observation implementation/testing is already authorized. Approve or reject ONLY running exactly one additional fresh CI-owned probe from the reviewed frozen observation source, with required empty-group validation and at most0.10USD additional hold, retaining the existing0.50USD holds. No production deployment/change or additional retries are included. Full DSA correctness, security/OOM, recovery, native browser, business/UI and performance qualification remain required for the release goal.
