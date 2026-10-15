# AI Builder hardening review

Scope: current AI Builder v1 application, content-v2 standalone draft, and preserved legacy project backend/data boundaries. Human request 2026-10-13: review UI/UX, business logic, backend and DB for production-release readiness. No deployment, production writes, dependency changes or automatic infrastructure activation. Full v2 integration remains outside the previously approved 01–04 scope until its reviewed delta is approved.

Repository intelligence: READY at this turn; CodeGraph structural query, CocoIndex semantic query, then direct verification. Source baseline: d72dfb0605416752da8590206e33a932a673e9c0, 164 application/backend/domain/rule/package files in baseline.json. Concurrent worktree remains dirty; ownership protected.

Observed flows:

- `/projects` lazily renders AiBuilderRoadmap; static catalog/pilot data; URL-selected dialog; session-only checks and clipboard-only prompts; no roadmap backend/DB writes.
- Legacy catalog reads bounded public snapshots; detail loads project/lab publication; authenticated OwnProject calls begin/save/submit; version-pinned work under owner path; immutable attempts/reviews and separately reviewed evidence.
- Callables enforce nonanonymous identity, current grants, revisions, receipts/rate limits and audit in transactions. Storage artifacts are verified and rechecked before evidence. SDK Rules deny direct private work/review/asset writes.
- Production studioIdentity requires STUDIO_ENABLED and production callables enforce App Check. Live configuration/deployment/restore evidence cannot be inferred from local success.

Small in-scope UI correction under existing v1 approved Projects path and requested hardening:

| File/symbol                                                | Change                                                                                                              | Preserved behavior / verification                                                                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Projects.tsx / BuilderBoundary (new local class), Projects | Catch roadmap lazy/render failures locally. Show short VI/EN error + page reload; legacy section and chrome remain. | No ProjectDetail/ProjectWorkPanel/OwnProject edits; no global boundary/styles; map success unchanged. Reproduce module abort, check legacy presence, reload recovery and locales. |
| tests/e2e/ai-builder.spec.ts                               | Add actual module-load failure and recovery regression, scoped current test path                                    | Dev/compiled chunk URL support; no Firebase mutation; retain original gesture/dialog/keyboard/accessibility checks.                                                               |

No other application changes preapproved here. Any discovered data-contract or backend defect requires a concrete delta plan, not opportunistic modification or data migration.

Validation: frontend/backend compiler; current units; isolated web build; actual roadmap UI checks; local chunk-failure recovery; extracted lab red→green; disposable Auth/Firestore/Storage/Functions at 19095/18085/19195/15005 using unchanged source and existing test assertions (only test environment addresses adapted). Shared emulators/runtime left untouched. Read-only cloud metadata only, no real customer data or provider execution. Record all selected/skipped/not-run checks, snapshot differences and release blockers. Fresh product-content and final-review gates before handoff.

Known constraints already observed: v2 not integrated; global release-gate script returns NOT_READY; production Cloud Functions API read is SERVICE_DISABLED. These are not waived by tests or UI fixes. Production readiness is a decision based on remaining current evidence, not a guarantee.
