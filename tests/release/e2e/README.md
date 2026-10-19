# Owned local-demo CI E2E lanes

Scope: `FEEDCODE-CI-E2E-ISOLATION-v1`. No provider qualification, production identity/AppCheck proof, or deployment permission is inferred from these tests. Workflow remains owned by CI. Root Playwright config/package scripts are intentionally unchanged until CI intake.

Use installed pinned Node22.22.2, npm11.12.1, Java21 and Playwright1.63.0. CI must install Chromium, Firefox and WebKit with OS dependencies using its approved dependency lane; this harness does not install tools. Supported hosts: Linux/macOS POSIX. Windows fails explicitly.

CI runs automatically for pull requests and pushes to `main`. For a branch without a pull request, dispatch the existing workflow with `stage=prepare`. The verify job compiles and seals Functions once, then builds the demo web app; both outputs remain bound to the same run's build manifest. Java setup runs only for Rules checks and all `general*` groups and the `published-sdk`, `real-app`, `studio-publishing`, and `projects-data` emulator lanes. Browser coverage and production build/admission requirements are unchanged.

Use the current run's `e2e-*` pair and aggregate artifacts for browser evidence. Tracked reports under `docs/evidence` are historical and are not uploaded as current CI results. For a new GitHub run attempt, choose **Re-run all jobs**: rerunning only failed E2E jobs retains an older build/provenance packet, which the current-attempt checks intentionally reject.

```sh
node --test tests/release/e2e/*.test.cjs
node tests/release/e2e/inventory.cjs --matrix
node tests/release/e2e/inventory.cjs --preflight
```

`--matrix` emits every required lane/browser (41 specs, 19 lanes, 39 lane/browser entries). A new spec, duplicate assignment, missing discovery or unsupported CDP engine fails validation. General remains Chromium, split into seven disjoint groups (learning, account, builder, workspace, Studio, Studio identity, and remaining shell tests) with all original specs retained and the unchanged ten-minute process deadline. Playwright stops at nine minutes so its failure report can flush before the owner deadline; timeouts still fail qualification. AI native runs in Firefox so its Firefox-only case executes instead of silently skipping. The eight specialized UI lanes explicitly cover all three engines; native CDP observers are Chromium only. This is not a claim that all general application tests run in three engines.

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
- General: existing demo-satsuniccode, web5173/Auth9099/Firestore8080/Database9000/Storage9199/Functions5001, hub4400/log4500/websocket19150. Existing guarded seed executes once in a fresh emulator process. Coordinator owns developer-specific browser import/output path adapters.

The preflight surfaces remaining nonportable paths or obsolete Projects adapters; no filesystem aliases, source rewriting, silent exclusions or disabled assertions are used to hide them. Full Linux execution remains a required downstream gate.

Input seals include actual test/harness/app/backend/runner/content sources and required fixture documents/config/lockfiles. Python caches, logs, `.DS_Store` and tooling caches are excluded; source code remains included. Shared installed node_modules bytes are not independently sealed: lockfile/pinned-toolchain provisioning must be verified by CI. Phase durations use one monotonic clock, recorded in milliseconds and seconds; prepare may include startup/seed subtimings, so phases must not be summed as disjoint latency. These durations are not provider Run/Submit E2E or an SLO.

Dedicated fixture receipts bind initial/final actual compiled fixture/handlers, bootstrap index and package hashes to the captured backend manifest; the compiled bundle must match it and remain unchanged. Artifact bundles retain fixture-proof.json, backend/app input manifests and the exact isolated compiled fixture/bootstrap/package bytes in fixture-build/. The aggregate rehashes those actual copied bytes. These server/test bundles must never be published as frontend assets. The aggregate verifies these exact bindings separately from the CI-owned shared-build provenance packet described in ci-intake-contract.md.

Outputs are copied into `<lane>-<browser>-evidence` under the report-directory: input hashes, Playwright JSON, logs, trace/test artifacts. New DSA screenshots/timing files use the marked allocation rather than overwriting historical evidence. Never upload credentials, full emulator exports, seed identities or entire temporary allocations. Freshness, readback, qualification and production release gates stay with their owners.

General groups copy the actual compiled Functions package and Rules into their owned allocation with config-relative paths. The Functions callable must return its expected unauthenticated error before seeding or browser tests start; a running emulator hub alone is insufficient. Snapshot files are hashed before/after and retained in the evidence bundle for revalidation. Only the CI-installed dependency directory is linked; env/secret files are excluded.

Both Studio groups additionally seed the existing guarded synthetic staff fixture and one parser-validated project template in its fresh owned demo emulator. The template write is create-only; project, loopback endpoints and allocation ownership are checked before initialization. These seed sources and the local sign-in page are included in the input seal. CI executes every `*.test.cjs` harness contract after compiling the backend, including the fixture guards.

Automatic release activation is rejected in the policy job with `POSTDEPLOY_ACQUISITION_NOT_CONFIGURED` until a trusted postdeploy acceptance producer and acquisition path are implemented. This avoids deploying a candidate that cannot finish signed acceptance. It does not replace the existing signature, freshness, journal-binding or publication checks; bootstrap and prepare remain available under their existing gates.

The general Google One Tap test uses the owned local app and a deterministic GIS script fixture; it verifies the real loader/adapter without exchanging credentials. An explicitly configured localhost `GOOGLE_TEST_ORIGIN` retains the separate real-GIS check. Local CI evidence is not Google OAuth/provider acceptance. Playwright owns tracing; specs do not start a second trace session.

The general lane enables all 16 reCAPTCHA component checks using tracked fixtures and the existing local Vite/Auth/Firestore services. Only that browser context injects synthetic reCAPTCHA client keys; all non-local requests are blocked except the intercepted fake Google SDK. These checks cover component behavior and emulator rules, not live Google assessments.

Studio runs navigation, management and learner serially in general-studio; the ten identity cases run in the separate general-studio-identity lane. The two spec files share explicitly registered synthetic fixture hooks. Test bodies and assertions are retained. The all-destinations journey remains intact. The previous composite accessibility test is split into39 Studio module scans and2 published-reader scans, preserving the390px/English/dark reader starting state. Each lane discovery must match its explicit22/10-title partition, whose disjoint union is all32 cases; new, missing, duplicate or unassigned cases fail instead of being silently filtered.

Every Studio segment starts fresh emulator processes and the same guarded seeds. The owned compiled snapshot is reused only after byte verification; no emulator data is imported/exported. All owned processes stop and all ports must be free before the next group starts. The browser budget is cumulative540seconds across all segments within each owned lane, with one cumulative60second reporter/owner allowance; the existing outer2100second CI deadline is unchanged. Setup overhead is additional measured work inside that outer limit, not permission for more paid jobs or a larger budget.

Studio evidence retains each selected discovery, raw result, trace, source digest, timing and cleanup record under studio-segments/. The parent combines raw results only after exact group checks; the aggregate revalidates every group hash, coverage union, source seal, cleanup and cumulative budget. One failure stops the sequence. This isolates retained local emulator workers; it is not proof of production memory behavior or GitHub AMD64 success.
