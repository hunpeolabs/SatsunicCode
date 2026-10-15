# Project identity hardening — local handoff

The approved compatible work-key correction is implemented and locally verified. Two valid publication IDs sharing the first60characters now keep separate work. Matching old work retains its key, progress and submissions. No deployment, commit/push, production write, schema/Rules/index/backend/dependency change or automatic migration occurred.

## Ownership and scope

User explicitly approved the reviewed identity plan and requested cross-chat synchronization. This task owns packages/domain/src/studio-projects.ts, Projects.tsx ProjectWorkPanel/LongProjectWork/OwnProject, studio-phase2 unit and studio-hardening E2E. Curriculum14nodes/42lessons/lab/map/ZIP and roadmap tests belong to the other AI Builder task. BuilderBoundary/Projects fallback was handed off by exact hunk boundary; the protected identity hunk SHA256 is eaa13561c15dc377cdccb6223817f9eb93b4f89126afe1592df78ce1a49ca0f6. Peer fallback work is separately approved/verified; this report does not certify it.

## Behavior and compatibility

IDs up to60characters keep the exact old key. Longer valid IDs use a66character SHA256 key of the full publication ID and revision. Canonical work is preferred; only matching legacy version/id is reused. Transport/permission errors propagate, mismatched canonical work fails closed, and stale account/publication responses cannot paint another work panel. Initial verified detail is reused, so a normal resolution takes one or at most two own-work callable reads; development StrictMode may replay effects. No extra initial OwnProject request is added. Server UID, revision checks, receipts, submissions, review/evidence and history contracts are unchanged.

Review also corrected mismatched refreshed work remaining editable, locale-dependent repeated identity lookup, and misleading read-error/not-found handling. A failed identity hides actions while keeping prior verified detail internally for unsaved-draft comparison. Existing links, ProjectDetail and domain definitions remain byte-preserved outside the approved hunk.

## Validation

| Check | Result | Scope |
| --- | --- | --- |
| Phase2 unit |21/21PASS |11identity contracts plus10original contracts |
| Sealed shared unit readback |1013/1013PASS |Verified Profile artifact, including same21tests; not a command executed by this task |
| Compiler/build |PASS |Own root noEmit/private backend compiler; sealed shared web/test and Functions noEmit EXIT0 plus web build readback |
| Backend/Rules |9PASS,19unselected |Private demo emulator, Node22; no full provider-suite claim |
| Identity UI |30/30unique latest PASS |10cases across Chromium/Firefox/WebKit, one worker |
| Legacy regression |3/3PASS |Chromium offline-before-write, committed lost-response replay, history preserves unsaved selection |
| Product Language Gate |PASSED |Eight principles/current VI desktop and EN320px, semantic controls/keyboard |
| Resources |PASSED |Owned emulator/Vite processes stopped, owned ports verified free after every gap |

All initial failures are retained. The first selector command found0tests. The first30UI run had9passes/21fixture failures because seed request IDs were not UUIDs. After fixing only the fixture,18/21passed;3language cases selected visible EN rather than the existing accessible name. That one selector was fixed and only3cases rerun, all passed. No product/schema validation, assertion or skip was weakened; no automatic retries. ui-summary.json selects the latest result for each exact title+browser and proves33unique UI passes, rather than adding repeated executions.

## Review and quality

Serial author review, no independent-human/subagent claim. Selected profiles: universal, TypeScript/JavaScript, web-app, API, database, concurrency, product-content. React19.3/TS7.0.2/Vite8.3.2/Zod4.6.5, Node22Functions and Vitest5.0.3/Playwright1.63. No separate linter; scoped Prettier passes. CodeGraph current call flow and critical source verified; CocoIndex MCP search refresh=false works. The ordinary sandbox CLI gate reports DEGRADED because it could not open the CocoIndex daemon log; no daemon restart or forced index refresh was performed. This limits repository-wide impact/readiness claims, not the executed bounded source/UI checks.

Review cycles and harness findings are retained in final-review history. Final local author review: PASSED (cycle4). A successful handoff additionally requires the current ignored runtime receipt/report; this file does not certify full product production readiness. Token usage/API-equivalent cost/actual billed cost: Unavailable. Memory candidates: None.

## Release readiness

Full AI Builder/product production release remains NOT_READY. Fresh read-only provider metadata shows Cloud Functions/Cloud Run management APIs not enabled; actual deployed callable/AppCheck behavior remains unverified. Firestore PITR/delete protection are disabled and backup schedules list0; manual backups/restore proof are unknown. Source at readback declares4studioProjectAttempts composites while provider metadata lists no matching project composites; this is configuration drift, not proof of query failure because [Firestore supports equality-index merging](https://firebase.google.com/docs/firestore/query-data/index-overview). No protected live query or planner was run. Source Functions region is us-central1 and DB metadata asia-southeast1; live latency/SLO remain unknown.

Local-loopback, compiled-source and emulator proof does not certify production auth, indexing, backup/restore, performance or billing. Physical devices/screen readers and full light/nativezoom matrix were not run. The other task still owns full roadmap/WebKit reload hardening.

Rollback is partially reversible: no old records were altered, but new canonical records must remain. An old cached client retains the truncation bug until refreshed. Never auto-delete/merge canonical records or reconstruct historically misfiled work; any data repair or return to the old client needs a separately approved plan. No release/activation is requested by this report.
