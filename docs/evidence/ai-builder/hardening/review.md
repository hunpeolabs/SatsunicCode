# AI Builder hardening — NOT_READY for production release

Review date: 2026-10-13 UTC. Scope: current AI Builder app, full-content draft, preserved legacy projects and their backend/DB boundaries. No deployment, commit, push, production data write or service activation. Review conducted serially by root author, with no independent-review claim.

## Findings

| ID         | Severity/state                           | Finding and concrete impact                                                                                                                                                                                                         | Evidence / disposition                                                                                                                                                                  |
| ---------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI-01      | Medium / FIXED                           | Roadmap module-load failure previously replaced the entire page with the general route error, removing legacy catalog and chrome.                                                                                                   | Local BuilderBoundary in Projects.tsx; 12 failure/recovery and 4 compiled checks pass; legacy tail unchanged                                                                            |
| DATA-01    | Medium / OPEN, release blocker           | OwnProject truncates publication IDs to 60 characters for the persisted work key. Two valid 61-character IDs sharing that prefix address the same learner work. Opening B returns A's work while the UI uses B's definition.        | Reproduced through isolated real callables/Firestore, `project-id-collision.json`; no cross-owner leak observed. Compatibility delta and 9-assertion prototype prepared, not integrated |
| CONTENT-01 | Required goal / OPEN                     | Full 01–14 content and downloadable lab remain a standalone draft. Application still serves full lessons only for 01–04 and outlines for 05–14.                                                                                     | App/catalog imports and approved v1 scope verified; v2 integration awaits reviewed plan approval                                                                                        |
| LIVE-01    | High release gate / NOT_VERIFIED         | Cloud Functions describe returns SERVICE_DISABLED for cloudfunctions.googleapis.com; enabled-service metadata also omits it. Actual callable deployment, STUDIO_ENABLED and App Check protected-call acceptance cannot be verified. | Read-only cloud metadata; no activation, IAM, billing or deployment change. Disabled API alone does not prove no old endpoint can execute                                               |
| RESTORE-01 | Required release evidence / NOT_VERIFIED | Firestore has zero configured backup schedules; PITR and delete protection disabled. Manual exports/backups and a restore drill are unverified.                                                                                     | Current metadata only. No assertion that all possible manual backups are absent; no paid backup feature enabled. Source release gate already requires restore evidence                  |

`scripts/release-gate.mjs` currently exits 1/NOT_READY unconditionally. Its listed historical gaps are not all re-certified by this audit; the executed blockers above are separate current evidence. Do not weaken or edit the gate to obtain a pass.

## Verified flows and boundaries

```mermaid
flowchart TD
  P[Projects route] --> A[AI Builder static catalog and lessons]
  A --> C[Session-only checks / clipboard text]
  P --> L[Legacy public catalog]
  L --> D[Published project or lab version]
  D --> W[Authenticated own work UI]
  W --> F[Callable identity / revision / receipt / rate / grants]
  F --> DB[Owner work + immutable attempts / reviews + reviewed evidence]
  F --> S[Verified private artifact bytes]
```

AI Builder reads static bundled content and URL state; it has no enrollment/submission/persistence backend. This is intentional v1 behavior, not missing DB implementation concealed as a save. Legacy work is UID-scoped and version-pinned, with self-reported milestone checks separate from reviewed attainment.

Backend source review: nonanonymous identity; production STUDIO_ENABLED gate; production App Check enforcement; strict Zod input; current grants and scope rechecked; optimistic revisions; request fingerprints/idempotent receipts; per-user rate budget; audit coupled with transactional writes; independent assigned review; immutable histories; criterion/milestone mapping; ready/owned/hash-verified artifacts. Private SDK work/review/asset writes are denied by Rules. Selected adversarial tests validate these paths locally, not on production.

## Executed checks

| Layer                                        | Current result                    | Practical limit                                                                                                                                                            |
| -------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository intelligence                      | READY                             | Structural then semantic evidence verified against current source                                                                                                          |
| Frontend/tests + backend compiler            | PASSED                            | Final exact command exits recorded in command-checks.json                                                                                                                  |
| Units                                        | 265 PASSED, 26 files              | Current repository unit set; not provider execution                                                                                                                        |
| Web build                                    | PASSED                            | Isolated outDir; existing large-chunk warning retained; no shared dist changed                                                                                             |
| Actual roadmap UI                            | 46 PASSED / 2 intentional SKIPPED | Three engines, VI/EN, themes, desktop/mobile, axe, dialog/history/keyboard/gesture/clipboard/offline/text expansion; skipped native clipboard cases on unsupported engines |
| Error/recovery UI                            | 12 PASSED                         | Both locales,320/1280,three engines; six overlap earlier full-run recovery coverage                                                                                        |
| Compiled frontend                            | 4 PASSED                          | Built chunk failure/reload, locales/widths; external requests blocked before I/O. No live data/provider proof                                                              |
| Backend + Rules                              | 9 PASSED /19 unselected           | Seven selected callable cases +two Rules cases; existing assertions, only emulator addresses adapted                                                                       |
| Legacy UI → callable → DB                    | 3 PASSED                          | Offline-before-write, lost-response receipt replay, pagination preserving draft; Chromium, frozen snapshot/private emulators                                               |
| Starter solvability                          | PASSED                            | Rebuilt ZIP exactly matches; Node22.22.2; starter4pass/16intentionalfail; identical tests with reference20/20pass                                                          |
| Identity correction proposal                 | 9 assertions PASSED               | Demonstrates compatible resolution only; no application change/DB migration                                                                                                |
| Formatting/content                           | PASSED scoped                     | Three new localized error strings, actual-context eight-principle review                                                                                                   |
| Production metadata                          | READ_ONLY VERIFIED                | Firestore Native/asia-southeast1/PESSIMISTIC; billingEnabled true observed, no billing change. Not cost or usage proof                                                     |
| Production business flow / restore / release | NOT_RUN / NOT_READY               | No production auth/callable/DB business mutation or restore drill, no deployment                                                                                           |

A concurrent new DSA test briefly failed root typecheck after the initial pass. This task did not modify it. Later root compiler checks pass and the unit count increased from194 to265 as the peer's test set arrived; the final result is265, not inherited194 evidence.

WebKit local Firestore Listen stream errors are retained as environment annotations in roadmap tests. They do not count as verified legacy live transport. The separate frozen legacy UI/callable/DB cases use isolated emulators and have their own results.

## Environment, preservation and quality

Application/package stack: React19.3, TypeScript7, Vite8.3, Node22.22.2, Vitest5, Playwright1.63; Firebase SDK/Admin/Functions. Profiles: universal, typescript-javascript, web-app, product-content, visual-design, security, database/concurrency/observability concerns. Existing test/config commands retained, no dependency changes.

Disposable Auth19095, Firestore18085, Storage19195, Functions15005 under demo-satsuniccode, private frontend5187. Backend/domain source snapshot compiled without changes; test and UI adapters only relocate emulator addresses. Synthetic fixtures only. Shared9099/8080/5001 services not restarted/reset. All private test services stopped after checks. Existing owned dev5185 remains available; compiled preview5186 stopped after checks.

Baseline164 app/backend/domain/rule/package files: only Projects.tsx changed by this task. All code from ProjectDetail through the legacy work/link functions is byte-identical. Existing map/viewports/global styles/backend/auth/rules/package files unchanged. Two approved app/test paths edited; design/evidence/proposal files added. Concurrent unrelated WIP preserved. No production data inspected or written.

Local error boundary has no additional API, listener, timer, persistence or dependency. Native reload deliberately resets the page; no fake in-place lazy retry. Legacy submission error recovery/replay and transactions were reviewed through source and executed adverse cases. No API/schema/migration change in the implemented correction. Artifact verification remains bounded; no batch/save-loop anti-pattern introduced.

Observability: existing project mutations couple audit records/receipts/rate state in transactions; sampled tests assert durable revision/audit/receipt behavior. Production dashboards/alerts/retention/cost/restore and live App Check wiring are not verified by local logs. Large existing frontend chunks were reported without unsolicited refactoring.

## Decision and remaining work

Scoped roadmap recovery fix: validated locally. Complete user goal: NOT_FULFILLED; final review BLOCKED; production NOT_READY.

1. Review/approve the precise compatible work-identity delta in project-identity-plan.md, then integrate and rerun long-ID/legacy/account-change/transport regressions. No old record deletion or automatic migration.
2. Review/approve full14-node/lab integration in docs/plans/ai-builder-content-v2.md, then validate actual integrated content/download and drawer/map regressions.
3. Prepare an explicitly approved production activation/configuration/release and backup/restore plan. Existing “no deploy” remains in force; this code review does not authorize enabling services, increasing cost, modifying IAM or running a live restore.

The scope stop follows `.ai/workflows/plan-existing-system-change.md`: “stop and request approval for a delta-impact plan”. The mandatory [final-implementation-review skill](../../../../.ai/skills-src/final-implementation-review/SKILL.md) also requires: “If a cycle cannot progress because a fix is out of scope, destructive, production-impacting, or requires missing authority/evidence, record `BLOCKED` and ask for the exact approval or input needed.” No approval is inferred for persisted-key changes or v2 integration.

Runtime report: `.ai-agent-kit/runtime/reports/AI-BUILDER-HARDENING-v1.txt`, rendered after evidence records. Token usage, actual billed cost and API-equivalent estimate: Unavailable. Memory candidates: None; no memory writes.
