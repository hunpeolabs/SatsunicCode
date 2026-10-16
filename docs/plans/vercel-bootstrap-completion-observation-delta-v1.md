# Bootstrap completion observation delta v1

Status: PLAN ONLY. No runtime/source/SDK/provider change or new VM is authorized by this document. Keep actual feb701790cdd0881d050f26e3034e493cc6341c03d9e3bd59d81765e0e2bb7da source and all case evidence immutable.

## Actual result and source-backed diagnosis

The recovered40a case ran once: all four command metadata responses at208.067708,3156.679250,6178.403833 and10169.9235ms contained exitCode=null and the same verified receipt hash88b43a2aae85eb4173a67dcc156e370fb7388f30f9e894a001d1c6e72edf11a9. It exhausted its approved reads without any root-file read. STOP acknowledged; total22523.542166ms is operator after-hold→cleanup, not learner or Run/Submit latency. Readback confirms600000microUSD held, spent0/revision6, flags closed and both slots free. No more requests to that stopped case are proposed.

These observations establish nullable command metadata, not definitive continued guest execution. No UID, cgroup or probe failure category was read. A completed root guard77 or cgroup79 is still compatible with an unobserved completion; Python hanging is not established.

Primary reference: https://vercel.com/docs/sandbox/sdk-reference#command-class explains that detached completion uses command.wait() and returns CommandFinished with a populated exit code. The inspected source-pinned3.8.0 package (pin3aa1a0444f3ede9f052b88a807795ca2f8571974308b79c103e382ea5e5cdaa0) confirms:

- Session.getCommand calls the API without wait and constructs a Command from returned metadata.
- Command copies the returned exitCode into a snapshot field; no local background completion observer updates it.
- Command.wait calls `client.getCommand({sessionId, cmdId, wait:true, signal})` and returns CommandFinished.
- With no stdin pipe, the helper path is `if (!pipe) return finished;`. No logs, stdout/stderr reads, shell or EXEC are part of that path.
- APIClient.getCommand adds wait=true and uses CommandFinishedResponse, which requires numeric exitCode; its outer withRetry permits two internal retries. The inner HTTP request specifies retries0, so our existing one-shot transport/global counter must still deny any outer resend before network.
- APIClient.request merges teamId before the requested query. BaseClient appends query keys in that order. The exact reviewed GET route is /api/v2/sandboxes/sessions/KNOWN_SESSION/cmd/KNOWN_COMMAND?teamId=EXACT_TEAM&wait=true.

Local source references: candidate dist/API client source maps identify src/session.ts, src/command.ts, src/utils/pipe-stdin.ts, src/api-client/api-client.ts, src/api-client/base-client.ts and validators.ts. These are verified package source, not a private server implementation. Public docs/source support a completion-contract mismatch hypothesis; they do not retrospectively prove the guest result.

The fixed Python has no intentional waits, stdin read, learner code, subprocess or network client. It has bounded-byte file reads and a system pwd lookup; filesystem/kernel/NSS operations have no individual timeout and could block. No observed phase identifies any such block. Check the supported completion contract before changing the immutable Python/image or weakening cgroup isolation.

## Smallest selected future source delta

Use the ORIGINAL in-memory Command handle returned by the exact source-pinned Session.runCommand. It already holds the captured API client/fetch and explicit non-JWT credential. Never deserialize, reconstruct an ambient client, use Session.getCommand then an unrelated handle, or enable logs/stdout/stderr callbacks.

Replace the four ordinary metadata polls with exactly ONE bounded command.wait({signal}) completion read for that same already acknowledged command. No second START or command is issued. Do not combine four old polls plus an extra wait. Source caps actual command-status HTTP IO to1 for this protocol; the previous4 ceiling is reduced, not enlarged. A retry/resend is denied by the consumed one-shot route and is terminal.

Pin the exact wait=true GET URL above in READ_ONLY mode. Existing shared transport supports a command GET endpoint and exact query URL; no shared transport relaxation is needed. A synthetic test must verify real pinned SDK serialization/order rather than inventing a URL or invoking the private APIClient directly.

Keep command response cap131072, root result cap4096, per-request timeout<=5000ms clipped to remaining shared read15s/work45s, provider hard60s. Use an AbortController whose signal is passed to command.wait AND captured by the existing transport; the signal also stops SDK retry backoff. Await the operation completely before closing/replacing its route or entering STOP. A timeout ends this attempt; no second wait/poll, extra GET, log stream or fallback root-file read is allowed. Never raise the request deadline to the15s window implicitly.

Validate both the observed raw selected command metadata and returned CommandFinished against exact command/session/name/cwd/args/body binding. Require numeric exitCode; null on the completion route is COMPLETION_SCHEMA_FAILURE, not a new PENDING loop. Emit only a bounded fixed completion class, elapsedMs and verified receipt hash, never raw command/source/body/output/error text.

Map0/77/78/79 to existing fixed exit classes. For verified0 or79 only, read the same protected root file once within the SAME remaining15s read budget and strict UID/nonce/schema checks. Keep other exit codes as unexpected. Successful probe still requires numeric0, valid root/required-empty-group metadata and acknowledged STOP. A successful wait alone is not qualification.

Keep one CREATE/START, zero INPUT/learner/browser, exact Python bytes/image/SDK/sudo=false command, root guard, empty-group ownership checks, deny-all/empty ports/mounts and STOP/capacity/full-hold behavior unchanged. Do not change production callables, production sudo command or runner behavior.

## Identity and protected scope

This deliberately changes a protected operator observation contract: the prior plan excluded wait helpers and pinned ordinary GET query semantics. Review is required before implementing the new wait=true query; no claim that it was already tested under old profiles. Bind completionProtocol=SDK_WAIT_TRUE_ONCE_V1, actualGetLimit1 and timeout/read bounds in a distinct diagnostic profile identity. Do not describe it as having measured0/3/6/10 polling. Source/profile/purpose/cost/receipt hashes all refresh; command/probe/image hashes remain unchanged where actual bytes are equal.

Only bootstrap entry, operator CLI approval/profile intake and associated synthetic tests should change; no SDK/dependency/image/shared transport/memory module edit. Historical40a recovery is complete and MUST NOT be reused; leave its guards/results/source intact. A future completion case uses a fresh separately authorized UUID and exact new human receipt/create-once guard, not a reset/deletion of prior guards. No general retry or old-session resume API is included.

## Meaningful non-paid verification before any case

1. Actual pinned SDK with synthetic HTTP: ordinary GET returns null snapshot; the wait=true endpoint returns a valid numeric completed command. Assert exactly one underlying wait GET with exact teamId/wait query and captured fetch, no logs/extraEXEC/ambient OAuth.
2. Completion0/77/78/79, foreign command/session/args, malformed or null exit, oversized response, root file404/oversize/foreign nonce, and failed empty-group metadata remain fail-closed.
3. HTTP500/internal SDK retry attempt and hanging response: underlying GET count stays1; abort works within<=5s and the remaining shared budget; no next route/poll/retry after uncertainty. Last response/status evidence survives a blocked retry.
4. Numeric exit and command receipt hash are validated independently; no raw args/source/error text is persisted. Actual final command duration, if provided by CommandFinished, is a separately labelled provider metric rather than client E2E.
5. STOP ACK/full hold/slot invariants, single-use new receipt, prior holds and all-in caps; compile, review, new immutable source seal before CI intake. These are local contract tests, not proof of actual server completion behavior.

## Next-case authority and cost boundary

No VM remains authorized by the completed40a case. Coordinator must determine new specific authorization before any paid completion case. A candidate is ONE fresh VM, ONE START, ONE completion GET and at mostONE root-file read with a full100000microUSD (0.10USD) conservative hold, no new image/storage. Existing600000microUSD held stays intact; minimum held would become700000microUSD. Keep user5USD ALL-IN qualification including at least500000 shared testing reserve and any other testing liabilities, source compute subcap<=4500000 or lower, monthly100USD unchanged, fresh exact purpose/cost/coverage/revision/headroom checks. This is a reservation proposal, not final invoice or permission to spend the remainder of5USD.

If the supported completion read times out or fails, retain its precise evidence and stop. No automatic next VM or further query is authorized. Full DSA execution/correctness/security/OOM/native/recovery/business/UI/performance qualification and production release remain outstanding.
