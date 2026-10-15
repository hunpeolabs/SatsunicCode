# Vercel bootstrap identity probe delta v1

Status: PROPOSED; HUMAN DELTA APPROVAL REQUIRED BEFORE IMPLEMENTATION OR PAID CASE. No code, recipe, build, provider or ledger change is made by this plan. Current production/smoke54 source remains frozen. Support AI statements about guest sudo and OCI default root are unverified hypotheses, not engineer/log evidence.

## Decision and measured question

Can the existing immutable custom image execute one fixed owned Python metadata probe with sudo=false, with all real/effective/saved UIDs verified root before any metadata collection or kernel preparation? This can establish bootstrap identity for that exact diagnostic invocation without changing the production command. It cannot by itself prove why the existing sudo=true supervisor START returned400, nor qualify learner execution.

New independently read metadata: `docs/evidence/first-production-release/json-oci-user-metadata-readback.json` verifies the existing exact OCI archive manifest7e98e6cae604d043340c83bf13fa3a5f400e458a44952b7341fe110e03a0e402 and config253cdeb416b702dd08c0a84318177ff9e9aad1f9c79156b881ef85b0502e10e0 have no explicit User field; separate exact local Docker inspect also returns empty Config.User. Root performed metadata reads only, zero container executions/provider calls. This makes unset-USER a verified image fact, while Vercel execution UID remains NOT_VERIFIED. No repeated Docker/UI/payment operation is needed to establish the image metadata.

Default proposal is exactly ONE fresh diagnostic VM, ONE START, zero input deliveries and no learner/browser process, INCLUDING required create/configure/readback/remove validation of one owned empty cgroup. Human approval must explicitly cover that transient kernel operation; it is not optional within the selected default. Retain target, region sin1,1CPU/2048MiB,60s timeout, deny-all, no mounts/ports, same JSON OCI digest, same source-pinned SDK3.8.0 and explicit runtime credential. A diagnostic schema is separate from the production runner profile/registration, and can never mint QUALIFIED or learner progress.

## Fixed command and root guard

The immutable image has no diagnostic file and must not be rebuilt just to place it. A new reviewed local owned source file supplies the exact inline Python argument bytes: command /usr/local/bin/python3.13, args [-I,-c,FIXED_OWNED_PROBE_BYTES,REVIEWED_CASE_NONCE], cwd /opt/satscode, env {}, sudo=false, stdin=false, detached=true. The SDK serializes no attachStdin field when stdin=false. Command identity/fence binds the complete exact source-owned code bytes and all parameters before START. No caller code, path, environment, expression or script is accepted. The sole variable argument is the strict generated case nonce already bound in the reviewed private packet; the probe validates its UUID format and never evaluates it. Do not put code/token on a shell command line or in a public report; the reviewed operator bundle constructs SDK parameters internally.

The first program checks are Linux, os.getresuid()==(0,0,0), getuid()==geteuid()==0 and credential-environment rejection equivalent to the root supervisor. Failure exits a dedicated fixed NON_ROOT/UNSAFE_CONTEXT code before metadata, private output writes or any cgroup operation. It does not attempt sudo, switch user, repair permissions or fall back. If non-root, record only verified command exit-class; no exact non-root UID is inferred or extra command used to discover it.

This is trusted qualification code executed by the authorized operator, not learner source. It must not import/evaluate author references, hidden fixtures, learner code or the supervisor's execution loop. No shell, subprocess, package manager, network client or child process is allowed inside the probe.

## Bounded observations and output

After the root guard, report only:

- Exact numeric real/effective/saved UID triple; the accepted result must be0/0/0.
- Presence/access metadata for fixed sudo executable paths, fixed ubuntu account existence, and bounded fixed Debian package status for sudo only. No full passwd/group/environment/package database, username list or arbitrary filesystem data is emitted. File presence is not automatically package or execution-policy proof.
- Cgroupv2 membership validity and memory controller already enabled on the exact current delegated parent; output booleans, not raw host membership paths or PIDs.
- Required approved empty-group validation below, and fixed cleanup status. No OOM/descendant containment claim.

Use one fixed root-owned result path /run/feedcode/bootstrap-probe.json, parent root-owned0700, reject symlinks, file created O_EXCL/no-follow0600, bounded JSON<=4096ASCII bytes with strict schema and no raw exception/traceback. The result contains a fixed protocol version and the frozen per-case nonce. The operator binds these to the source/probe hash and exact diagnostic profile through the independently verified command receipt/body hash and case/session association. Do not embed the profile hash into code whose command-body hash itself participates in that profile: that creates a circular identity. It contains no test inputs, expected values, code, token, arbitrary strings or support text. The operator checks exact session/command/result association through the pinned SDK; no unauthenticated local JSON is accepted as provider evidence.

### Command metadata cap verified against pinned SDK source

Actual source-pinned3.8.0 `src/api-client/validators.ts` defines Command with id,name,args,cwd,sessionId,exitCode,durationMs?,startedAt; CommandResponse/CommandFinishedResponse wrap that command. The args array includes the complete inline Python string on both START and GET, so4096bytes is unsafe for command metadata.

Before any paid call, require the sealed owned probe source to be ASCII and<=16384UTF8 bytes. The fixed case UUID is36ASCII bytes. Compute the exact serialized START body and a maximum expected CommandResponse envelope from those sealed bytes and the strict bounded known fields. A conservative6x JSON string escape expansion plus16384bytes of bounded metadata gives<=114688bytes; set START and GET command response cap131072bytes, within the existing transport1MiB maximum. Require this derived envelope bound<=131072 during packet/preflight validation; otherwise refuse the case and revise the source plan before spending. Reject non-ASCII/oversize probe source instead of raising the cap dynamically.

CREATE/STOP receipt response caps remain the existing<=1MiB with exact association validation. Root result file cap remains4096, independent of command metadata. Never emit/persist command args or the command response body in the sanitized operator report; retain only verified command binding hashes and fixed status/exit classes. Test a sealed inline probe larger than4096 and its escaping at the command envelope boundary, plus oversized/foreign command args. These are local synthetic SDK tests before intake, not provider execution.

A non-root failure cannot create the protected result. It must be distinguished using one bounded exact command read with verified command ID/session and fixed exit class. If command status cannot be verified, outcome is UNKNOWN, not NON_ROOT. Do not fetch stdout/stderr/log streams as a workaround.

## Cgroup delegation boundary

Read-only controller/mode/access checks are hints and CANNOT prove writable delegation. The selected default actually tests empty-group configuration, so the human delta must explicitly include this small transient kernel mutation:

1. In the fresh one-use VM, create root-owned0600 /run/feedcode/job-claimed with O_EXCL. Refuse a preexisting marker; no VM reuse.
2. Verify the immutable image's existing memory-group.py hash matches the sealed reviewed asset, then load only that fixed trusted module and construct its existing LearnerMemoryGroup. Its source derives the current parent, requires memory already enabled, creates a unique child, sets memory.max536870912, memory.swap.max0 and memory.oom.group1, and reads them back. Never enable controllers or write ancestor/foreign limits.
3. Verify the new child has no processes, close its owned descriptor and remove only that exact freshly created empty group. Do not enter a child, fork, execute code, allocate an OOM workload or inspect other groups. Record fixed creation/readback/empty/removal booleans.
4. On partial failure, retain a fixed failure category and attempt only bounded owned cleanup. Retain the partially constructed owned group object before calling its initializer so a constructor failure cannot lose its exact path/descriptor; remove it only after exact ownership/path/empty checks, otherwise mark cleanup UNKNOWN and rely on verified VM STOP. Unknown cleanup fails the diagnostic result; perform existing VM STOP and retain the whole hold. Never broaden path cleanup or continue to learner execution.

This validates root identity and empty cgroup configuration only. It does not validate descendant membership, actual memory enforcement/OOM, root-file inaccessibility to a learner, or browser sandbox. Those remain mandatory later real qualification gates. A metadata-only variant excluding the transient child operation is an alternative NOT included in this default. It would require an amended explicit approval and distinct profile/purpose and report delegation=NOT_VERIFIED; never silently downgrade the selected default to it.

## Operator fences, protected observation and cleanup

Use a separate internal operator entry, not a public callable or production runner option. Before CREATE, reserve and consume the existing genuine qualification budget and global slot with a fresh UUID/purpose and reviewed authority. CREATE/name/image/session/resources/network association remains exact. Persist the observed session and consume one START fence binding the new command body. A START failure is terminal UNKNOWN/failed for execution; no retry, altered sudo value or additional command on that VM.

On a verified command ACK, consume no INPUT phase and deliver no stdin. Use only bounded read-only GET of the exact command and fixed root-file SDK read; these endpoints/body hashes/response caps/deadlines must be source-planned. Default one observed command, at most4 command-status reads and4 result reads. Root-file result remains<=4096bytes; command START/GET metadata has a separate<=131072byte cap because the SDK response echoes the full inline code argument. Each read deadline<=5s, with a shared read budget<=15s and an absolute start/read cutoff leaving15s for STOP within the provider60s lifetime. Budget-sidecar/SDK delays cannot extend the cutoff; a late response is rejected and cleanup attempted. The actual pinned SDK getCommand uses internal withRetry(retries=2). Therefore four high-level SDK calls do not by themselves bound HTTP calls. The operator must enforce a single shared monotonic deadline plus a synchronous global command-status network-IO counter<=4, incremented before each permitted fallible network operation; a new poll/route cannot reset either. Each exact command GET route authorizes exactly one actual HTTP request through the existing consumed transport boundary. A hidden SDK resend is denied before network IO and makes that logical read terminal; it must not trigger a fresh route/poll as a retry workaround. Only a successful pending-status response may advance to another of the at-most-four intentional polls. Start/getCommand callers must await the complete SDK operation before replacing the route or starting STOP; no background log/stdout/stderr callbacks, wait/log helpers or detached unawaited retry promises. No alternate SDK client or ambient fetch is accepted. Test both the count of SDK invocations and the underlying network count for500, timeout, replay denial and pending status; prove maximum4 actual command-status HTTP calls and no requests after the absolute cutoff. The separate at-most-four file-read cap also counts actual permitted HTTP IO, not just SDK method invocations.

Result404 is pending/missing, never a license to EXEC, change file permissions or use sudo/asUser. If root-protected file read fails under the provider API, record FILE_OBSERVATION_UNAVAILABLE and STOP; do not relax0700/0600 protections.

Finally consume the existing STOP fence, verify exact stopped-session association and release capacity only on verified cleanup. Preserve the full money hold on success, failure, unknown result or cleanup. Keep missing/uncertain state recoverable using original source/profile/session; never seed a zero ledger, refund an estimate, retry a consumed UUID or write QUALIFIED/progress.

## Diagnostic identity, source and purpose rebind

Introduce an explicit diagnostic-only profile format, e.g. feedcode-vercel-bootstrap-probe-profile-v1, containing the exact target/image reference+digest, SDK version/pin, probe protocol/source hash, command-body hash including sudo=false/stdin disabled, memory-module asset hash and stated probe-only resource/read bounds. Validate it independently; do not misuse the production VercelRunnerProfile as proof that its unchanged sudo=true START contract was tested.

Define a new purpose with a separate namespace feedcode-bootstrap-identity-probe-v1 over diagnostic profile hash, source seal hash, case kind/root-guard/required-empty-group validation and SDK pin. Bind its cost-bound evidence to that purpose. Private qualification session records may carry this diagnostic hash, but no production registration/manifest/profile is activated. Source seal, packet, credential scope, budget authority and case UUID all refresh. Existing smoke/source/image/profile/financial evidence stays immutable. The new result scope is QUALIFICATION_BOOTSTRAP_PROBE_NOT_DSA_OR_PRODUCTION.

The default sudo=false probe and historic sudo=true supervisor cases change two factors (sudo and program), so a positive probe establishes only that THIS fixed non-sudo root bootstrap works. It does not prove that sudo alone caused400. If a causal comparison is later essential, propose a separately approved fresh VM using the identical fixed probe with only sudo=true changed, its own profile/purpose/fences/hold; never toggle sudo and retry START within one VM. This second control is NOT included in the default one-VM proposal.

## Smallest candidate changed files after approval

New files only, wherever practical:

1. functions/runner/qualification-bootstrap-probe.py — fixed owned probe source, not inserted into either image; bundled inline in the operator command after reviewed sealing.
2. functions/src/execution/vercel-bootstrap-qualification-entry.ts — separate strict diagnostic profile/packet, root-result parser, source-pinned SDK composition and existing budget/capacity/phase interfaces. Same-realm SDK loader and budget factory exports; no production imports.
3. scripts/feedcode-vercel-bootstrap-qualification.cjs — explicit operator-only CLI with default no credentials/no execution, evidence prechecks, sealed Vite bundle inputs, exact credential scope/expiry checks and sanitized failure journal. Do not copy an unchecked generic execute interface.
4. tests/unit/dsa-bootstrap-qualification.test.ts — synthetic HTTP with actual pinned SDK, genuine in-memory budget/phase/capacity flow; root guard/output identity/failure and hold invariance tests.
5. tests/unit/dsa-bootstrap-probe.test.py — fixed metadata/cgroup fixture tests with no provider, learner, host cgroup mutation or arbitrary code execution.
6. A new dedicated operator source seal/handoff and review evidence after checks; historical54 smoke and56 recovery seals remain separate.

No edits to production vercel-sdk-session.ts, vercel-qualification-entry.ts, profile builder, recipe generators, images, public callables, workers, registrations, deploy or SDK pin are expected. If reuse requires changing shared transport/budget schemas, STOP and document that exact additional impact before editing. Existing START/STOP/READ/READ_FILE endpoints and opaque budget permit are expected to suffice, to be verified during scoped implementation.

## Cost envelope and existing obligations

Propose a full100000microUSD (0.10USD) conservative reservation for the single probe, not an expected final invoice. Existing R6 obligations are0.40USD as reported; verify the latest actual ledger before use. The combined held amount would be at least0.50USD after one new consumed probe; existing shared registry reserve, subscription/legacy obligations and every other liability remain in their existing ledgers. No new image push/storage allocation is proposed.

Reuse no old purpose-bound cost document: review a fresh all-fees upper-bound packet for this new diagnostic purpose. The prior CI0.10USD envelope conservatively covered120s compute+creation and372MiB controlled transfer plus stated tax/margin, whereas this probe plans at most a few small read responses and60s VM life. This supports proposing the SAME full hold without reducing it; it is not proof of final fees or current headroom. Fresh combined100USD/month and qualification10USD checks, app/provider constraints, liability freshness and credential validity remain mandatory. If the approved floor/envelope exceeds0.10USD or actual headroom is unavailable, do not create a VM.

An optional later matched sudo=true control would need a separately approved additional0.10USD full hold (at least0.60USD cumulative under the stated prior snapshot), not silently reuse this reservation or release the first. No paid case is authorized until the concrete plan is approved and source+authority are verified.

## Acceptance, limits and next decision

Local: frozen-source/packet/profile/purpose hashes, no arbitrary arguments, no input path, strict root/nonce/profile output validation, SDK403/400/500/retry-denial/timeout/bad association, root-file missing/foreign/oversize result, root/non-root/credential guard, empty-group failure/cleanup, STOP and no-refund/no-qualification tests, root/Functions compilation and fresh final review. Tests must not modify host cgroups or execute learner fixtures.

Actual CI-owned diagnostic: exact CREATE→one START→verified command status/root-file metadata→STOP, all phases timed in ms/seconds, slot and hold readback. Report root bootstrap, empty-group configuration and protected file observation as distinct results; do not call them Run/Submit latency or full containment.

If all probe prerequisites pass, prepare a separate concrete production START compatibility delta with the observed execution identity, security analysis, source/profile/purpose rebind and full qualification plan. Do not automatically change production sudo=true based on probe success. If root guard, delegation or protected observation fails, preserve evidence and reassess the provider contract; do not add privilege, EXEC, learner-root, memory fallback or disable Chromium sandbox.

Goal remains full DSA correctness, negative/security/recovery/business/UI/performance qualification and first production release. This diagnostic is only a gate toward that goal; production readiness stays NOT_READY.
