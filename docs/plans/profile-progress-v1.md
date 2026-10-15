# Profile & My Progress — SATSCODE-PROFILE-PROGRESS-v1

Status: PLAN_READY / AWAITING_HUMAN_APPROVAL. Date: 2026-10-12.
Base: d72dfb0605416752da8590206e33a932a673e9c0 plus the current dirty worktree, especially the Studio integration. This document does not grant implementation or release authority.

## Outcome and scope

Complete the private learner journey: sign in → edit personal learning profile → choose a collection or published roadmap → practice → explicitly record progress → resume/review → inspect history and weekly consistency → reload on another session without losing state. Keep SatsunicCode's existing header, account menu, typography and blue/white/navy direction.

A functioning self-reported learning journey is the deliverable. Trusted code judging remains unavailable until its separate runner/provider gate is satisfied. Do not manufacture Accepted results, acceptance rates, rank, badges, mastery, historic activity or public social profiles to imitate reference sites.

## Repository intelligence brief

- Initial gate: DEGRADED, both indexes stale. One incremental refresh succeeded; recheck: READY, both health queries passed, commit d72dfb0 unchanged.
- CodeGraph queried `Account Progress getLearningProgress changeLearningProgress VersionedProgress getOwnVersionedProgress changeOwnPublishedProgress useLearningActivity`; verified important conclusions in source. Graph's lack of detected tests is not proof of no coverage: real unit/integration/E2E tests exist.
- CocoIndex searched learner profile/progress/activity/streak/bookmarks/versioned roadmaps; useful hits: `docs/plans/community-progress-v1.md`, `docs/plans/studio-v1.md`, `docs/design-system.md`. Older design-system prose is incomplete; source takes priority.
- Source: React 19.3.0, TypeScript 7.0.2, Vite 8.3.2, React Router 7.18.4, Firebase Web 12.19.0; Functions Node 22, Admin 14.5.0, Functions 7.4.0; Zod, Vitest 5.0.3, Playwright 1.63.0, axe. Root requires Node >=22.12 and npm 11.12.1.
- Catalog verified: 450 references, NeetCode 150 = 150, Blind 75 = 75, 18 graph topics. NeetCode 150 difficulty denominator is 28 Easy / 101 Medium / 21 Hard. All reference records carry REFERENCE_ONLY. Preserve metadata attribution and existing original challenge content.
- Baseline verification: `vitest run tests/unit/progress.test.ts tests/unit/dsa-reference.test.ts`: 2 files, 5 tests passed. This is current baseline evidence, not validation of the proposed implementation.
- Working tree is dirty. A 12-file SHA-256 source baseline is saved at `.ai/local/profile-progress-v1/source-baseline.json`; no application edits made by this planning task.
- Skills used: repository-intelligence, change-impact-plan, write-product-content; design direction follows the existing system. Planning is serial; no agent writes dispatched. `ai-agent-kit` executable is unavailable on PATH; runtime report/ledger receipts are unavailable, not fabricated.

## Reference research, observed 2026-10-12

Primary information architecture: [NeetCode practice](https://neetcode.io/practice/practice/neetcode150), opened in a real browser signed out. Observed collection selection, solved/starred filters, topic accordion with numerator/denominator, status/star/problem/difficulty/solution columns, difficulty breakdown, calendar and current/best streak. Opened Arrays & Hashing to inspect actual row controls. No account or status was changed.

Secondary: [LeetCode profile](https://leetcode.com/u/leetcode/), opened in a real browser, and [Progress](https://leetcode.com/progress/), read through web retrieval. Observed identity sidebar, language/skill summaries, solved-by-difficulty and activity/list destinations; Progress has practice history, last result, submissions and summary. Some LeetCode data failed to hydrate through text retrieval while browser values rendered. Do not reproduce its unavailable/NaN display.

Adapt task hierarchy and interaction patterns; use original Satsunic UI, copy and CSS. No reference assets, styles or implementation copied. Research does not prove any private signed-in features or cross-device behavior of either service.

## Verified current flow and gaps

1. `/account` → `features/Account.tsx` → Firebase Auth name/photo/email. No editable private learning profile, goals or timezone. Settings are browser-local and must stay clearly labeled.
2. `/progress` → `features/Progress.tsx` → `community/api.ts#getProgress` → `getLearningProgress` → users/{uid} root, topicStatuses, learningActivity/resume, drafts (10), starred bookmarks (10).
3. Topic update → `changeProgress` (fresh UUID on every call) → strict learningRequest → `changeLearningProgress` transaction with receipt and rate limit. Four self-report states; clients cannot mint VERIFIED. Same request is idempotent server-side, but retries need a retained request ID client-side.
4. `useLearningActivity` is mounted by Lesson/Practice/ReferenceProblem. It records only the latest destination. Navigation is not completion or a meaningful activity day. No historical event log exists.
5. `VersionedProgress` is appended below the legacy surface and separately reads Studio enrollments and project evidence through `getOwnVersionedProgress`. Preserve version pinning, project links and learner support; avoid removing them when unifying presentation.
6. Async legacy Progress loads/mutations have no UID/request-generation fence. A response started under account A can update component state after account B signs in. This is a source-observed race risk; browser reproduction is NOT_RUN.
7. Saved list currently fetches 50 rows before filtering starred and text locally; matching starred rows beyond that window can be omitted. Progress quick-access IDs are raw slugs/revision-derived paths. Need correct titles, visible bounded coverage and valid route resolution.
8. `createSubmission`, `createRun`, execution capabilities and legacy enrollment/next-actions have explicit readiness gates. `getNextActions` uses verified prerequisites against an empty progress object. Do not weaken those gates or redefine verified prerequisites as self-reported completion.
9. No current period/day aggregation, weekly goal, practice-level self-report, unified curriculum summary, review queue or editable learner profile. Historical calendar cannot be reconstructed truthfully from a single resume record.

## Concrete product design

Prototype: `docs/design/profile-progress-v1.html`. It uses synthetic data and memory-only interaction, explicitly labeled. It is a design to approve, not a functional account or backend.

Reading this as: a private learner workspace for choosing the next useful action and understanding personal consistency, grounded in existing SatsunicCode typography, shapes and color roles. Layout variance 3/10 (stable main/aside composition); motion 1/10 (no decorative animation); information density 7/10 (compact summaries and rows, progressive detail).

### Profile `/account`

- Google identity and account email remain private and tied to authentication. Do not claim One Tap as the only possible sign-in method; derive provider information.
- Add private optional display-name override (1–80 characters when supplied), short bio (0–240), optional target role (0–80), weekly learning-day target (unset or 1–7) and IANA timezone. No public handle, public route, avatar upload, URLs or sharing in V1.
- Name override applies only to learner profile. Existing navbar retains Auth identity in V1 to avoid changing shared sign-in semantics.
- Native edit dialog, validation, save/cancel, unsaved-input protection, pending/acknowledged/error states. Preserve edited values after recoverable error; show success only after durable confirmation.
- Compact learning snapshot links to detailed Progress. Each metric specifies self-reported vs reviewed evidence; unknown results stay unavailable.

### My Progress `/progress`

- Compact heading and shared learner navigation (Profile / My Progress / Saved / Submissions / Settings), replacing the oversized community hero on this page only.
- Main action is Resume with real content title, current topic and valid internal link. With no history, offer a real available starting item. Missing/archived destinations offer the pinned roadmap and explanatory recovery.
- Overview: distinct self-practiced items, items needing review, active days, optional weekly goal; separate trusted graded capability/results.
- Collection selector uses actual catalog membership: NeetCode 150 / Blind 75 / All reference problems, plus a separate published-roadmap list. Per-set totals never combine incompatible items or count the same item twice.
- Topic accordions and search/difficulty/status filters. Rows offer explicit `Not started`, `Learning`, `Practiced · Self-reported`, `Needs review`, bookmark and Open. Show counts and coverage honestly. Reference-only entries retain a reference/content availability indicator.
- Review queue reflects explicit Needs review; no fabricated spaced-repetition schedule. Explain deterministic next suggestions: resume, explicit review, then first unpracticed available item in selected topic/collection. Recommendations never grant prerequisite completion; the existing verified-evidence next-action contract stays intact.
- Activity calendar has day details and a text/list alternative, timezone label, current/best consistency streak, optional weekly target. Opening a page, saving a bookmark/draft or editing a profile does not create a learning day. No automatic paid-model calls.
- Private recent activity list is cursor-paginated. Quick access shows real titles and separates account-synced drafts from local-only drafts. Do not upload local code or scan another account's storage to create a count.
- Versioned Studio enrollment summaries retain pinned IDs and policy/source labels; project evidence remains a distinct reviewed-project section, not accepted-code statistics. Preserve support and project destinations.

### States and localization

VI/EN, light/dark, 390/768/1280/1440 widths and 200% text. Native dialog keyboard/Escape/focus return, visible focus, real labels, live announcements, counts with units. Loading, first-use, filtered empty, true zero, unavailable, permission/auth-restoring, offline, stale, partial data, pending save, retry and conflict all need explicit outcomes.

Private routes stay out of sitemap. Add noindex to account/progress routes if the current document has none, and restore route metadata on navigation; noindex is not access control. No public SEO redesign.

## Data and server design

Risk: HIGH for privacy/concurrency/data meaning; MEDIUM for UI. Extend the existing model additively; no automatic migration, reset or production backfill.

1. Private profile: `users/{uid}/learnerProfile/current` with validated optional fields, timezone, weeklyDayGoal, revision, schemaVersion and server timestamps. Read/write through dedicated authenticated callables. Reject owner/role/provider/evidence fields and oversized/invalid text; render as text. Separate from Google identity and browser settings.
2. Explicit problem progress: `users/{uid}/practiceStatuses/{catalogVersion--slug}`; validate membership/version and status against server catalog. Store source=SELF_REPORTED, revision and timestamps. Existing topicStatuses and Studio enrollment records remain authoritative for their own scopes; never convert a reviewed topic into solved problems.
3. Meaningful activity: server-issued compact immutable events in `users/{uid}/learningEvents/{eventId}` plus server-owned daily aggregation. Only an acknowledged meaningful transition (first learning/practiced/review flag for a resource) creates an event; duplicate request, no-op, repeated toggles or two tabs cannot inflate it. Navigation continues to update resume separately. Profile/bookmark/draft actions are excluded.
4. Daily ledger counts distinct resources per local calendar day, plus active boolean. Canonical events retain server UTC time and timezone at write. Do not silently rebucket prior days when timezone changes; show a history boundary and keep historical daily keys. Current streak is consecutive active dates ending today or yesterday; a missing historical interval is unknown, not zero. Week starts Monday in the chosen timezone; goal setting is optional and does not create activity.
5. Weekly summaries and bounded daily rows must be server-derived from current ledger; client cannot set counts/streak/evidence. Transaction reads precede writes, receipt and update share a transaction, expectedRevision rejects stale edits, same-ID/different-payload rejects replay. Retain one request ID for an uncertain logical command; reconcile outcome before sending a new one. Rate limits and bounded payload sizes remain.
6. Calendar begins at the new collection start; pre-feature dates are explicitly unrecorded. Legacy resume/statuses are shown without invented timestamps/events. No mass backfill or destructive retention schedule. Before any production activation, owner must settle event retention/storage limits and cloud prerequisites.
7. Extend `getLearningProgress` additively or add a separate bounded dashboard callable, keeping current fields working. Return availability, fetchedAt, timezone, historyStart, next cursors and coverage per section. A failed section does not zero other metrics. No unbounded collection scan to compute totals; use transactional counters for new per-item metrics and bounded source-aware Studio reads. Collection/version counters are deduplicated by canonical resource identity.
8. Firestore Rules deny direct client writes to new profile, status, event, receipt and aggregate collections. Owner-only reads where intentionally exposed; no public/private joins, no cross-user query/list path. Project evidence cannot join community review/salary identities. Keep App Check/readiness enforcement and claims unchanged.

## Exact implementation boundary (approval requested)

| File/module | Functions/responsibility |
| --- | --- |
| `apps/web/src/features/Account.tsx` | Keep saved/submissions/settings behavior, replace private profile view with Profile component; fix bounded starred query and cursor paging in saved tab |
| `apps/web/src/features/Progress.tsx` | Compose unified dashboard; replace legacy data-load lifecycle with scoped resource handling; preserve Studio/project/support destinations |
| New `apps/web/src/features/learner/{Profile,ProfileForm,ProgressDashboard,LearnerNav,ActivityCalendar,PracticeProgressList,ReviewQueue}.tsx` | Original compact UI, accessible forms/calendar/list, state coverage |
| New `apps/web/src/features/learner/{api,useLearnerData,learner.css}` | Typed transport, stable retry identity, UID/request-generation isolation, cleanup; styles scoped to learner content |
| `apps/web/src/features/community/api.ts` | Keep existing export compatibility; forward learning calls to typed adapter, no community transport refactor |
| `apps/web/src/hooks/useLearningActivity.ts` | Preserve navigation-only resume; fence account switch and pending results; no completion on navigation |
| `apps/web/src/features/{Practice,ReferenceProblem,Lesson}.tsx` | Mount compact explicit practice/topic status controls only; preserve editor/draft/run/submit behavior |
| `apps/web/src/features/{PracticeCatalog,DsaRoadmap}.tsx` | Render consistent acknowledged per-item counts/statuses and links using the shared adapter; no graph/layout redesign |
| `apps/web/src/studio/LearnerStudio.tsx` | Extract/export enrollment summaries for the unified surface; preserve published progress editor, reviewed evidence, support and project links |
| `packages/contracts/src/progress.ts` | Add strict profile/practice/activity/dashboard schemas and typed availability/cursors; preserve existing learningRequest variants |
| `packages/domain/src/progress.ts` | Pure timezone-day, streak, distinct-count, collection, status, resume and recommendation functions; retain legacy IDs |
| `functions/src/progress.ts` | Extend authenticated learning commands/read model without weakening actor options/limits; legacy compatibility |
| New `functions/src/learner-profile.ts` | Authenticated get/change private profile with revision, receipt, validation and quota |
| `functions/src/studio-progress.ts` | Source-labeled bounded summary adapter only if needed; preserve existing published-progress/evidence contracts |
| `functions/src/index.ts` | Export new profile/dashboard callables only; do not touch judging, assistant, enrollment readiness or grants |
| `firestore.rules` / `firestore.indexes.json` | Explicit private collection boundaries and only required bounded-query indexes; retain all dirty Studio/community changes |
| `apps/web/src/App.tsx` | Route-scoped private noindex lifecycle/import if needed; no router/shell/auth redesign |
| Tests: `tests/unit/{progress,learner-profile}.test.ts`, `tests/integration/{progress,learner-profile}.test.ts`, `tests/rules/{access,learner-profile}.test.ts`, `tests/e2e/{progress,profile}.spec.ts` | Test business invariants and adverse paths; existing tests updated only when approved behavior changes |
| `docs/plans/profile-progress-v1.md`, `docs/design/profile-progress-v1*`, `docs/evidence/profile-progress-v1*`, `docs/community-progress-operations.md` | Implementation evidence, content inventory/review, schema/ops/compatibility and completion report |

New learner files can be split differently inside `features/learner/` when the same responsibilities and boundary are retained. No new dependencies. All existing dirty files must be re-read before edits. Material schema/behavior expansion beyond this additive private learning model needs delta approval.

Excluded: billing, paid AI, execution runner, security-policy weakening, new tracks/content authoring, public profiles/portfolio sharing, rankings/social/following, employer/user linkage, community/salary data model, broad shell redesign, avatar/storage uploads, infrastructure/CI, production writes/deploy, commit/push. Historical unrelated approvals do not authorize this release.

## Implementation sequence

1. Bind human approval to this plan/version and exact paths; freeze current hashes and inspect concurrent drift. Validate implementation approval before protected edits.
2. Implement pure contracts/domain invariants and private transactional callables/Rules; prove owner isolation, replay and revision behavior first.
3. Implement UID-scoped typed adapter and private profile form; then unified dashboard, practice controls and source-aware Studio summaries. Render loading/empty/errors alongside happy path.
4. Integrate filters/pagination, calendar, goals, review and resume. Finish full VI/EN content inventory and current in-context Product Language Gate.
5. Verify focused checks and shared routes/drafts/Studio regressions. Freeze candidate hashes; run a fresh final-implementation-review, fix approved findings and repeat verification/review until a fresh pass.
6. Report local evidence, unresolved external gates, exact Git status and remaining work. Deployment remains a separate decision with provider readback and rollback posture.

## Acceptance and validation

| ID | Required evidence |
| --- | --- |
| PP-01 | Profile create/edit/cancel/validation → durable save → reload and second isolated browser session; provider/email immutable; private by default |
| PP-02 | Selecting a problem/collection/roadmap → explicit progress save → counts agree across workspace, catalog, roadmap, Profile and Progress; legacy and versioned data survive |
| PP-03 | Resume/review opens correct real route, drafts keep owner/language/revision; unknown or archived item has a useful fallback; no data from another account flashes |
| PP-04 | Goal, calendar/day details and streak use server timestamps, declared timezone and Monday week; midnight/DST/leap day/today-vs-yesterday tests; unknown history stays unknown |
| PP-05 | Retry same ID, changed payload, double click, two tabs, concurrent revision and no-op/repeated toggles do not inflate counts or overwrite newer state; unknown timeout reconciles |
| PP-06 | Owner A/B isolation through UI/API/Rules; forged UID/VERIFIED/counters/role/provider, invalid catalogs/paths, XSS text, oversized input, anonymous/unauthed and quota abuse rejected |
| PP-07 | Failure/offline/stale/partial/loading/empty/filter-empty/auth-restoring states; safe edits retained; section retry; acknowledged success only; logout/account switch cancels or discards old responses |
| PP-08 | Saved and recent activity pagination includes matching items beyond the first page; no false global totals from partial reads; 450/150/75 counts remain catalog-bound |
| PP-09 | VI/EN, light/dark, 390/768/1280/1440, 200% text, long values, native keyboard/dialog/focus, textual calendar alternative and axe in Chromium/Firefox/WebKit |
| PP-10 | No new dependency, paid-provider call or shared auth/runner/Studio behavior regression; bounded query/write budget measured; private routes noindex and no public sitemap leaks |

Commands after approval: focused Vitest domain tests; `npm run typecheck`; `npm test`; `npm run build`; isolated demo-only Rules and Functions integration; scoped Playwright profile/progress plus account/shared-layout/learning/workspace/Studio regression. Check process/runtime ownership before launching emulators; never reset or reuse SatsunicGo ports (5207/18207/etc.). Integration and cross-device/provider claims require executed evidence, not mocks.

Selected profiles: universal, typescript-javascript, frontend-html-css, web-app, visual-design, product-content, database, api, concurrency. No material animation; honor reduced motion. Security, performance and observability are explicit review dimensions. Private-route crawler checks are scoped; no public SEO work.

## Compatibility, operations and rollback

- Additive documents and response fields; legacy topic/learningActivity/drafts/bookmarks and Studio revision contracts kept. No silent enrollment migration or loss of historical records. Do not rewrite shared request schema into incompatible states.
- Server deploy before client activation; required indexes must be ready before bounded queries are used. This is a future sequencing plan, not authorization to deploy.
- Rollback client to previous presentation, keep server compatibility and new private data. Do not delete new history or use destructive datafix to roll back. New features must not become required for existing bookmark/draft access.
- Structured operational metrics: command outcome/error code, bounded query duration, revision conflicts, replay counts, aggregation failures and coverage; avoid bios, email, code, raw activity or other personal data in logs. Retention policy and alert thresholds require owner decisions before production activation.

## Assumptions, options and approval

Assume Profile and My Progress stay private, optional goals measure active learning days (not minutes), and explicit self-report is acceptable while judging is unavailable. Current public catalog is the collection source; dynamic Studio versions remain separate and pinned. These choices are visible in the prototype and the requested approval.

UI-only refresh was considered but cannot fulfill persistence/history/recovery. A runner/social-profile rebuild would expand scope materially. Recommend the additive private end-to-end learning slice described above.

Unknowns: current cloud activation/readiness and production retention are unverified; signed-in reference-only service screens were not accessed. Physical-device, screen-reader, provider and production checks remain NOT_RUN. They cannot be claimed as local test passes.

Approval requested: approve SATSCODE-PROFILE-PROGRESS-v1 and its prototype for local end-to-end implementation, backend/Rules/tests and documented regressions. This does not include deployment, billing, public exposure, destructive migration, commit or push. Record approver, task reference/time, approved paths and constraints before edits. Until then, application implementation is BLOCKED_APPROVAL.
