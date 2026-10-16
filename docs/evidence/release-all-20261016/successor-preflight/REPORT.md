# Full release successor preflight — 2026-10-16

Status: BLOCKED / production NOT_READY. The human approved the exact successor plan and at most USD 5 additional gross liability. That approval is recorded in `docs/plans/release-all-dsa-successor-20261016.md`; it is not runtime qualification or evidence of deployment.

## Scope and source

Owned integration clone: `/private/tmp/feedcode-release-20261016/repo`, branch `hunpeolabs/production-all-20261016`. Base main: `a1de9a5e50dd770dffb14af8f4ccd2d82a97b56c`. Previously pushed candidate: `f8e520fa898093f09bc5c55b30065634a0878a57`. The current patch only changes the approved release/browser harness, tests, and approval/report documentation. Application behavior, production feature flags, quotas, ledger amounts, and live runtime are unchanged by this patch.

All 346 files in the original source snapshot were rehashed in the original workspace during this review: zero drift. The original dirty workspace is preserved. Generated local screenshots are excluded from the commit and retained separately. No force push or broad staging is used.

Repository intelligence: DEGRADED. CodeGraph does not index the integration clone; CocoIndex evidence belongs to the original workspace. Conclusions use bounded source reads, exact diffs, compiler and executable checks. No exhaustive impact claim.

## Review cycles and repairs

1. CI `38956472641` exposed a real general-lane startup defect: Firebase CLI resolves Functions source relative to its config root. The old absolute-source configuration did not load the actual handlers, while hub-only readiness passed. The repair copies actual compiled Functions and Rules into an owned allocation, excludes env/secret files, hashes and revalidates copied bytes, retains them in the evidence bundle, and requires the actual unauthenticated callable response before seeding.
2. General coverage is partitioned into five disjoint Chromium groups. All 27 general specs and all existing specialized browser coverage remain required. Inventory now has 17 lanes and 37 lane/browser pairs. Process deadlines, assertions, and skip/flaky rejection remain unchanged. Websocket port 19150 avoids a separately owned live process on 9150; that process was not touched.
3. Profile tests now scope errors and retries to the actual learner notice/dialog, because separate Growth panels also render alerts. No profile failure, quota, conflict or retry assertion was removed. The local account group passed 29/29.
4. The real-app WebKit fixture uses native keyboard activation after fresh-capability assertions. Its one-second expiry and exactly two create-request assertions remain intact. All three engines passed 4/4 each locally.
5. Project accessibility checks wait for the existing route opacity transition to finish before axe. The failing WebKit lane passed 11/11 locally; no colors or axe rules changed.
6. Rights and AI Builder fixtures use the current explicit public URL locale contract. Rights passed EN/VI at both sizes in all three engines, 4/4 each. Builder checks preserve locale-specific navigation, content and recovery assertions.
7. Authored workspace expectations use the actual public artifact revision. The actual pinned Monaco workers are bundled locally with Vite, rather than serving repeated raw development import graphs. The actual CodeEditor, same-origin requirements, exact fallback injection, two denied file probes, font pin and all original network caps remain checked. Vite's temporary NODE_ENV mutation is restored before the development fixture starts. Synthetic clipboard guard data is explicit because Firefox strips synthetic ClipboardEvent payloads; this is not OS clipboard evidence. Native selection supports both EditContext and textarea; every live worker must resolve to the local origin.
8. Earlier attempts are retained, including a failed initial worker-build attempt, Firefox clipboard/worker discovery failures, and general runs interrupted after their known selector failures. A source change during a run invalidates that receipt; local per-test results do not substitute for a complete current CI aggregate.

## Validation

- Release and harness Node contracts: 553/553 passed (`final-harness-contracts.log`); focused harness rerun: 19/19 passed (`harness-contracts-final.log`). Negative cases cover copied-source drift, added files, path escape, absent actual Functions entry, inventory/engine provenance, and env exclusion.
- TypeScript app and Functions: passed (`final-harness-typecheck.log`). The worker-location, browser-platform and workspace-selector follow-up typechecks also passed.
- Whole current-candidate CI: NOT_VERIFIED. Previous CI also recorded a Firefox editor target crash (14 passed, 1 failed). Preserve that failure and require the new exact-commit matrix; do not relabel it as success.
- Local browser receipts belong to their recorded source seals; they are not a final same-source aggregate. Remaining general groups are incomplete.
- These checks use local inert fixtures/emulators. They do not establish trusted grading, provider qualification, OAuth/AppCheck production identity, or deployed browser acceptance.

## Read-only successor reconciliation

At 2026-10-16T19:51:01Z, the monthly combined ceiling remained USD 100; external obligations USD 64.29; execution held USD 3.42 and spent USD 0; qualification held USD 2.82 and spent USD 0. Financial authority was expired. Held amounts were preserved and are not refundable credit.

At 2026-10-16T19:53:11Z, the existing canary owner had active count 0 and daily count 1 of 2 for UTC day 2026-10-16. The approved sequence needs one Run and one Submit, so current daily headroom is insufficient. Earliest possible natural next day is 2026-10-17T00:00:00Z (19:00 America/Chicago on October 16), subject to fresh readback and every other gate. No quota reset or increase is authorized or performed.

Live runtime revision: `d2fbb81cd2d4185fb0c96762685b91f7a84785643f043b9195a6f1e39ab7c160`; implementation `5ac3ee118fe759cdd56e9e388b78381bd144f3ae009afc59137f568a1096ef85`. The current candidate implementation is `f6884f4b84d9eedd4aa4573f6eb4a928b3c2d73430a15d18eaa3d78e9d5e91e2`. Live state contains one profile and one shard, and its qualification/admission have expired. The prior exact Run is EVALUATED/ACCEPTED. The outstanding USD 0.60 liability was preserved. Credential metadata alone was read; no credential payload was read or exported.

The immutable live source archive generation `1792123686265472` has SHA256 `a1c978103abe63510a4abc35c7fc0ddb585db457354b9e2f9e9bb7c8ebdc174c`. Static comparison found the 65-file DSA callable/worker require closure equal, and old/new package locks equal; six files elsewhere in the compiled package differ. The actual installed SDK 3.8.0 passed the source-pin validator (pin hash `3aa1a0444f3ede9f052b88a807795ca2f8571974308b79c103e382ea5e5cdaa0`), without importing a provider client or reading credentials. Live SDK deployment and current qualification contracts still apply. This static finding does not renew a receipt or qualify the new implementation. The original 24-job qualification packets/evidence index have not been recovered; the historical review record is insufficient to fabricate or relabel them.

No successor financial window, new paid sandbox, new Run/Submit, qualification publication, runtime activation, or application deployment was started. Existing live runtime and recovery posture are preserved. Full release still requires fresh bounded cost/admission/source evidence, qualified successor, final exact-candidate CI and review, rollback proof, guarded deployment, exact provider readback and authenticated browser acceptance.

## Final gate and task accounting

Final implementation review: BLOCKED until current acceptance and release evidence exists. Requirement/security/code-quality/failure/cleanup/compatibility review covered the actual scoped diff; provider and production acceptance remain unverified. No user-facing application strings changed in this harness patch; full-product content acceptance is not inferred from that fact.

Acceptance: reviewed source integration and branch publishing are separate from full CI, successor qualification, deployment, and post-deploy acceptance. The latter criteria remain incomplete. Weighted progress is Unavailable because no authoritative weights/runtime ledger were provided. The local governed-runtime CLI is unavailable; this is a manual evidence report, not a fabricated runtime ledger receipt.

Provider token usage: Unavailable. Actual billed cost: Unavailable. No paid qualification calls in this successor preflight. Memory candidates: None.


## Follow-up review findings

- Authored workspace completed 17/17 on each of Chromium, Firefox and WebKit (`authored-bundled-5`). The built-app editor completed 15/15 on each engine (`editor-platform-1`). Old Ubuntu WebKit select-all/undo failures used Playwright's runner-OS modifier instead of Monaco's browser-user-agent modifier; the harness now follows Monaco's actual platform rule. Ubuntu verification remains required.
- General DSA hardening completed 18/18 after real analytics decline, current public locale URLs, and accessible native-editor selectors. The public catalog verifies visible titles and absence of Practice navigation, matching the existing `NavigationLink` contract; it still rejects invalid/mismatched records and verifies both pagination pages.
- Studio could not initialize on a fresh emulator because its synthetic author/template were absent. A dedicated general-studio group now runs the existing guarded staff fixture and creates one parser-validated synthetic project in its owned demo emulator. It uses create-only publication writes, exact loopback/project/allocation guards, and no production credentials. Seeding and the local sign-in page are included in the input seal. Contract checks reject a foreign project, lane, endpoint or allocation.
- The builder group exposed an actual application regression: filtering for stage `01` produces zero results because the component omits `s.n` from searchable content. The existing assertion is retained. The exact one-line repair is proposed in `docs/plans/release-ai-builder-stage-search-20261016.md`; application code remains unchanged pending the separate approval required by the previously approved delta plan. Three unrelated assistant selector failures were repaired by targeting the actual Hide Ask Feedcode button rather than all aside buttons.
- Latest full CI at the prior SHA completed FAILED. No failed/skipped/current-missing result is counted as a full-product pass. All local receipts and failed traces remain outside Git under `/private/tmp/feedcode-release-20261016/`.

## Latest final review and publish checkpoint

Review cycle: final harness checkpoint. Decision: BLOCKED. Studio initialization now succeeds with actual authenticated local callables, but the first mobile navigation test still targets the old always-visible sidebar. Its first destination times out after the UI displays the current mobile menu button. The run was terminated after that observed failure; scoped cleanup returned `FREE_BIND_VERIFIED`. It remains FAILED, not a successful partial receipt. Workspace and remaining general groups in that sequential attempt did not run. The latest workspace-controls and assistant selectors still need executable browser verification.

CI now runs every harness `*.test.cjs` file after backend compilation, including new snapshot and seed guards. A local recheck without socket permission failed two port-lifecycle tests with EPERM; the permission-correct rerun passed 553/553 (`final-reviewed-contracts-network.log`). No test timeout, assertion, skip/flaky rejection or release prerequisite was relaxed.

The application stage-search fix is still PROPOSED pending the already-presented separate decision. No application edit is included. The daily quota observation and missing current qualification remain independent blockers; do not open the paid window before final CI and review pass. Publishing this checkpoint branch does not authorize merging, deployment, or a production-success claim.
