# Owned local-demo CI E2E lanes

Scope: `FEEDCODE-CI-E2E-ISOLATION-v1`. No provider qualification, production identity/AppCheck proof, or deployment permission is inferred from these tests. Workflow remains owned by CI. Root Playwright config/package scripts are intentionally unchanged until CI intake.

Use installed pinned Node22.22.2, npm11.12.1, Java21 and Playwright1.63.0. CI must install Chromium, Firefox and WebKit with OS dependencies using its approved dependency lane; this harness does not install tools. Supported hosts: Linux/macOS POSIX. Windows fails explicitly.

```sh
node --test tests/release/e2e/contracts.test.cjs
node tests/release/e2e/inventory.cjs --matrix
node tests/release/e2e/inventory.cjs --preflight
```

`--matrix` emits every required lane/browser (38 specs, 11 lanes, 27 lane/browser entries at implementation). A new spec, duplicate assignment, missing discovery or unsupported CDP engine fails validation. General remains Chromium as in the existing CI contract. AI native runs in Firefox so its Firefox-only case executes instead of silently skipping. The eight specialized UI lanes explicitly cover all three engines; native CDP observers are Chromium only. This is not a claim that all general application tests run in three engines.

CI should run every emitted entry on an isolated runner (or serialize on one runner) with a new shared report-directory per workflow attempt. Merge artifacts without overwriting receipt filenames. Example single entry:

```sh
node tests/release/e2e/run-lane.cjs execution-panel --browser chromium --run-id local-attempt-unique --report-dir /tmp/fresh-e2e-attempt
node tests/release/e2e/run-lane.cjs studio-publishing --browsers chromium,firefox,webkit --run-id local-attempt-unique --report-dir /tmp/fresh-e2e-attempt
node tests/release/e2e/verify-evidence.cjs /tmp/fresh-e2e-attempt local-attempt-unique
```

Do not use the literal sample directory/run ID for repeated runs. CI must supply the same explicit --run-id derived from its trusted GitHub run_id and run_attempt to every lane and pass that exact expected ID to the aggregate. The aggregate rejects receipts from other attempts even when their source/lane/browser match. CI owns sourcing those IDs and its required-job/artifact wiring. Local runs need a fresh explicit unique ID. Existing receipt files cause failure rather than overwrite. The aggregate only succeeds when **all** inventory entries from the same source seal have discovery/results JSON, positive executed counts, zero failures/flakes/skips, exact expected lane/browser binding and verified cleanup. It rehashes and reparses the underlying JSON, including relocated evidence bundles; it does not trust self-reported counts. Each receipt remains separate from immutable source input hashes. Absolute allocation paths in receipts are historical runtime locations, not paths needed by the aggregate after artifact relocation.

`--list` uses the same lane/guard setup but performs discovery only; it never starts web/emulators/seeds and produces `*-discovery.json` receipts with `DISCOVERED_NOT_EXECUTED`. Snapshot preparation may compile the existing inert demo backend fixture. Discovery never satisfies the aggregate. Do not set all opt-ins in the general suite or remove guards.

## Runtime ownership

Allocations are fresh directories under the canonical OS temporary root, with a bounded marker binding kind, exact demo project, repo realpath and nonce. Symlinks, unmarked paths, other projects and kind mismatches fail. Older unmarked local allocations must be replaced by fresh `prepare` runs, never relabeled.

Before non-discovery execution the orchestrator verifies fixed lane ports are free. Every launched command has its own stable supervisor/process-group leader. The leader remains alive after its target exits, preserving ownership until cleanup even when descendants survive. Cleanup sends TERM then KILL only with that live owner witness, attempts every group despite earlier failures, then checks free binds. Lost owner, occupied ports, timeout or signals fail the receipt. Parent IPC loss causes the supervisor to kill its own group. No global process kill/reset/reseed is used. Uncooperative descendants that deliberately create a new session are outside these trusted-fixture harnesses; arbitrary learner programs must never be run here.

- Execution panel28814; authored workspace28815: suite-owned Vite, synthetic/inert data only.
- Published SDK/real app: Auth28611, Functions28612, Firestore28613, web28614, hub28615, logging28616, websocket28617;28618 reserved. Fresh `demo-dsa-ui-sdk` seed per browser. Editorial render needs the same sealed source snapshot but no emulator.
- Studio: corresponding28711–18, exact `demo-editorial-ui`, fresh demo roles, synthetic manifests/pins only in copied source. No preseeded content/published pairs.
- Rights rendering owns28614 without backend.
- Projects data: Firestore18084, hub18085, logging18086, websocket18087, web5344/5345 (seeded/empty); demo-only Rules changes and44 synthetic publications seeded by the suite. Both web apps use actual supported Firebase emulator environment inputs; no served-module text rewriting.
- General: existing demo-satsuniccode, web5173/Auth9099/Firestore8080/Database9000/Storage9199/Functions5001, hub4400/log4500/websocket9150. Existing guarded seed executes once in a fresh emulator process. Coordinator owns developer-specific browser import/output path adapters.

The preflight surfaces remaining nonportable paths or obsolete Projects adapters; no filesystem aliases, source rewriting, silent exclusions or disabled assertions are used to hide them. Full Linux execution remains a required downstream gate.

Input seals include actual test/harness/app/backend/runner/content sources and required fixture documents/config/lockfiles. Python caches, logs, `.DS_Store` and tooling caches are excluded; source code remains included. Shared installed node_modules bytes are not independently sealed: lockfile/pinned-toolchain provisioning must be verified by CI. Phase durations use one monotonic clock, recorded in milliseconds and seconds; prepare may include startup/seed subtimings, so phases must not be summed as disjoint latency. These durations are not provider Run/Submit E2E or an SLO.

Dedicated fixture receipts bind initial/final actual compiled fixture/handlers, bootstrap index and package hashes to the captured backend manifest; the compiled bundle must match it and remain unchanged. Artifact bundles retain fixture-proof.json, backend/app input manifests and the exact isolated compiled fixture/bootstrap/package bytes in fixture-build/. The aggregate rehashes those actual copied bytes. These server/test bundles must never be published as frontend assets. The aggregate verifies these exact bindings separately from the CI-owned shared-build provenance packet described in ci-intake-contract.md.

Outputs are copied into `<lane>-<browser>-evidence` under the report-directory: input hashes, Playwright JSON, logs, trace/test artifacts. New DSA screenshots/timing files use the marked allocation rather than overwriting historical evidence. Never upload credentials, full emulator exports, seed identities or entire temporary allocations. Freshness, readback, qualification and production release gates stay with their owners.
