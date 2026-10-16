# Feedcode growth, engagement, badges and feedback

Plan ID: `FEEDCODE-GROWTH-ENGAGEMENT-V1` · 2026-10-15 (America/Chicago)
Status: **PROPOSED — awaiting human plan approval. No application edits.**
Owner chat: `01a14215-e1d3-7632-bfda-d9caf22bfbdd`.

**Review update:** [V2 interactive mockup and full workflow package](../design/feedcode-growth-engagement-v1/README.md) expands and supersedes this proposal where details differ. Human implementation approval remains pending. V2 includes artifact-only browser/content review; the NOT_RUN statements below describe application implementation.

## Outcome and scope

When an authorized operator opens Studio Overview, they can understand whether Feedcode is gaining visitors, turning them into registered learners, helping them practice, and bringing them back. Separate charts explain acquisition, conversion, DSA, other features, retention and satisfaction. A private user directory includes country and meaningful activity. Learners receive evidence-based XP and badges. A feedback button sits directly above the minimized Ask Anything button on the same vertical axis.

This approval request covers local implementation and verification of all three increments below. It does not request deployment, production collection activation, bulk historical backfills, paid services, release changes, or changes to execution/grading authority.

## Repository intelligence and current evidence

- Baseline HEAD: `04c669b6517e28c2d30a3189e286c2dedb76be65`. Shared checkout contains extensive concurrent WIP; HEAD alone does not identify its source state. Re-read and hash integration targets before editing.
- CodeGraph queried first; CocoIndex queried second. Both returned temporary/generated copies mixed with source. Gate reported healthy tools but stale indexes: **DEGRADED**. One bounded incremental refresh completed successfully; concurrent edits and polluted result scope still prevent claiming exhaustive impact coverage. Critical facts below were verified directly against current source.
- React 19 / TypeScript / Vite frontend; Node 22 Firebase Functions; Firebase Auth, Firestore, Zod; Vitest, Playwright and Firebase rules/emulator tooling. No new library is proposed.
- `apps/web/src/analytics.ts`: opt-in Firebase Analytics, route/action/outcome allowlists, sanitized acquisition, no pre-consent event replay. Current outcomes are login/bookmark/progress; login is not a first-registration event. Studio/private routes are excluded.
- `apps/web/src/session.tsx`: observes Google login and calls `trackOutcome`; it is not authoritative registration counting.
- `apps/web/src/studio/ManagementOverview.tsx` → `getStudioManagementOverview` in `functions/src/studio-operations.ts`: scoped project/support queues, not growth reporting.
- `functions/src/progress.ts`, `packages/domain/src/progress.ts`: learner-recorded statuses and activity are separate from verified grading.
- `functions/src/execution/coordinator.ts::commitResult`: validates retained result evidence and writes submissions/verified progress transactionally. Consume eligible persisted records downstream; do not add analytics failure to the execution transaction or modify the coordinator.
- `functions/src/learner-profile.ts`, `apps/web/src/features/learner/Profile.tsx`: private learner profile; no country/ranking/badge system found in the inspected surfaces. Existing private profile names must not become public automatically.
- `functions/src/studio-support.ts::openOwnSupportCase`: requires a published learning version and track. General site feedback must not invent a version to fit that API.
- `apps/web/src/features/Assistant.tsx` and `Assistant.module.css`: minimized portal launcher already anchored bottom-right. Extend its docking layout narrowly rather than introducing overlapping independent fixed positions.
- SatsunicGo reference inspected read-only: `functions/src/analytics-ingest.ts`, `analytics-worker.ts`, `dashboard-analytics.ts`, `packages/domain/analytics.ts`, and `src/features/crm/Dashboard.tsx`. Reusable patterns: consent, retry receipts, bounded collection, aggregation, freshness, RBAC, chart groups. US/JP/KR counters originate from order markets, not visitor geolocation. No claim about SatsunicGo production readiness is made.
- Shared `.ai/context/repository-map.md` and `build-test-commands.md` are placeholders; package manifests and source were used instead.

## Cross-chat ownership agreement

User explicitly requested syncup. Messages were sent to both active Studio chats; their current assistant responses acknowledge non-overlapping scope:

| Chat | Current ownership | This lane's boundary |
| --- | --- | --- |
| `01a141ae-7c43-7991-ae77-e1e7928fc5eb` — Làm studio gọn và dễ dùng hơn | C2 curriculum contract, CMS callables, authoring form, AI Builder reader and tests | No edits to curriculum CMS, curriculum reader or their tests. The chat explicitly excludes analytics, XP/badges and feedback. |
| `01a14206-d32f-7503-a0ef-a995fb2538c3` — Làm đẹp giao diện FeedCode Studio | Anonymous branch in `Studio.tsx`; `.studio-login*` rules in `studio.css` | Preserve that branch and all login CSS. The chat explicitly excludes authenticated navigation, analytics, ranking and feedback. |

Acknowledgement is not a shared-file release. `Studio.tsx`, `studio.css`, `functions/src/index.ts`, Firestore rules/indexes and shared domain contracts require current-state comparison and a serialized integration handoff. Prefer new feature modules and CSS modules. Never restore an old whole-file snapshot, regenerate unrelated files, or commit another chat's WIP. Browser/emulator ports must be checked and reserved separately. This lane currently owns only this plan document.

## Dashboard and metric contract

Preserve operational queues, placing growth first for authorized growth viewers. Date controls: 7 / 30 / 90 days and bounded custom dates, comparison with the equal preceding interval, explicit report timezone (UTC initially), data start date and update timestamp. Small multiples and labeled values use Feedcode dark/mint style; charts have equivalent tables, keyboard-accessible details and readable light-theme variants.

| Group | Separate visualization | Definition / important limit |
| --- | --- | --- |
| Growth | Daily visitor and new-account lines; cumulative registered users | Visitor = distinct consented browser identity within the selected period, not a guaranteed distinct human. Account = distinct non-anonymous verified sign-in identity registered server-side. Show collection coverage separately. |
| Conversion | Ordered visitor → registration → first activity → verified achievement funnel | Linked consented browser cohort only. First registration must occur within 7 days of cohort entry; first activity within 7 days of registration; first verified achievement within 14 days. Display incomplete windows as provisional. No division of unrelated GA4 visitor totals by all Auth accounts. |
| Acquisition | Source/medium bars and source conversion table | Allowlisted first-touch source for the cohort; direct and unknown remain separate. No raw URLs, search text or query strings. |
| Retention | D1 / D7 / D30 cohort heatmap | Distinct linked learners returning on the specified UTC day after registration / eligible mature cohort. Define activity consistently; show numerator, denominator and incomplete cohorts. |
| DSA | Active learners and verified solves over time; verdict bars; topic/difficulty distribution | Open, Run intent, completed Run, Submit, evaluated verdict and first accepted problem are distinct. Accepted solves only from trusted persisted submit outcomes. Exclude infrastructure failures from correctness denominator and report them separately. |
| Other features | One panel each for AI Builder, roadmaps/lessons, projects, interview content and Ask | Feature-specific opens, meaningful actions, successful outcomes and return activity. Reading or user-marked progress is not an evaluated project pass. Unimplemented outcome instrumentation says Not measured. |
| Geography | Country bars plus country table | User directory country is optional self-declared ISO country, with provenance. Visitor country remains Unknown until a trusted coarse country source is explicitly available and verified; never infer from language/timezone, or call self-declared data geolocation. |
| Satisfaction | Rating distribution and trend; feedback volume by category/status | Optional 1–5 experience rating, response count and response rate. Engagement/retention are behavior signals, not proof that users enjoy the product. |

Also show DAU, WAU, MAU and DAU/MAU for a documented eligible activity set. Period unique totals use union/deduplication, never sum daily uniques. Zero denominator returns unavailable, not 0%. Late events and replays must not inflate charts. No historical numbers are manufactured before collection began.

## User directory and achievement contract

- Private paginated Studio directory: learner display name, joined date, optional country, last qualifying activity, preferred feature inferred only from eligible activity, verified DSA count, XP, rank and badges. Search/filter by country, date, activity and feature with bounded indexed queries. No unrestricted Auth dump, emails, IPs or cross-scope profile access.
- Distinct permissions: `growth-read`, `learners-read`, `feedback-manage`; extend grant validation and access UI together (the existing enum has 16 entries and max length 16). Existing permissions do not silently gain access. Every request/cache hit rechecks active grant, expiry and scope.
- XP V1 proposal: first verified accepted DSA problem earns Easy 10 / Medium 25 / Hard 50. Deduplicate by canonical problem identity across revisions; retry or re-solving never awards again. Unknown difficulty remains pending classification. No XP for clicks, time with a tab open, feedback quantity, or toggling self-reported progress.
- Separate future learning/project achievement types; only enable after their authoritative outcome adapters exist. Do not compare unrelated tracks with an invented combined competence score.
- Initial badges: First Solve (1 unique verified solve), Problem Solver (10), DSA Explorer (first solve in 3 distinct canonical topics), Consistent Learner (qualifying verified work on 3 distinct days in a fixed UTC week), Weekly Goal (5 days in a UTC week). Display exact requirements and progress. No negative points, pressure notifications or false celebration while an award is pending.
- DSA ranking: weekly / monthly / all-time XP, optional country filter, equal score = equal rank. Historical accepted work is not backdated into current weekly rankings. Public participation and public display name/country are separate explicit opt-ins; email and private profile remain private. Account withdrawal/deletion removes public entries and restricts retained internal records.
- Versioned award ledger with deterministic source IDs, transactional deduplication, out-of-order handling and correction/revocation records. Rankings only expose complete materialized snapshots. No production historical recomputation in this scope.

## Data and processing design

Build first-party reporting on Firebase, adapting SatsunicGo concepts rather than copying its commerce model. Keep existing GA4 integration; do not merge its different identity/coverage totals into this funnel. A GA4 Data API integration is a separate optional future scope.

1. Consent-aware client emits bounded allowlisted events after consent. Create a random browser identifier only after consent; rotate/clear on revocation. Short-lived server-issued session capability, hashed at rest, binds batch receipts to identity/session. No fingerprinting, raw IP retention, code, chat text or feedback body in analytics.
2. Server validates payload size/schema, event IDs, allowed feature/action, time window, quota and App Check. Server timestamps determine ingestion; client timestamps cannot grant achievements. Content-free events fail independently from the user action. Repeated batch IDs reconcile the original receipt, not new counts.
3. Registration uses server-verified Auth metadata and a unique registration receipt. Anonymous→registered linking only after consent, within a bounded window, with no pre-consent reconstruction and no cross-account linking on shared devices. Anonymous Auth identities do not count as registrations. All account totals and the linked-consent funnel have explicit separate denominators.
4. Firestore event processors consume persisted verified submissions/progress and eligible project outcomes. They fetch trusted source records, reject fixtures/unqualified results, deduplicate and update aggregates asynchronously. Execution/grading owners keep their existing source files.
5. Store immutable input receipts, bounded daily dimension counters, distinct-membership/cohort records, per-user directory projections, XP ledger, badge awards and leaderboard snapshots. Partition counters to avoid a global write hotspot; chart reads use snapshots rather than scanning event history.
6. Proposed retention: raw consented behavioral events and session/link records 45 days; pseudonymous cohort working records 120 days to support 90-day reports plus D30 maturity; daily aggregate charts 13 months. Public achievement data follows account visibility; private feedback 180 days, with explicit removal support. Enforce query expiry even before TTL deletion; scheduled cleanup/TTL configuration and account cleanup are part of deployment preparation, not permission to modify production now.
7. Health shows last successful aggregation, lag, coverage start, incomplete windows, dropped/rejected batches and retry/dead-letter counts without sensitive content. Missing, stale, partial, disabled and unavailable are different states. Enforce bounded reads, batch limits, retries and cache keys including authorization scope. Load/Firestore operation budgets will be measured locally; no production cost estimate is invented.

## Feedback interaction

- Single vertical dock: feedback above minimized Ask Anything; consistent right alignment, 12px gap, touch targets at least 44px, safe-area support, no editor/console overlap. Preserve Ask open/minimize animations and route behavior.
- Accessible dialog: category (bug / idea / content / other), feature, free text (max 2,000 characters), optional 1–5 experience rating. Do not preselect a positive rating. Optional sanitized current route, visibly disclosed. No automatic screenshots, source code, transcript or raw location attachment.
- Guest and signed-in feedback supported through a dedicated rate-limited endpoint; guest submission requires an App Check-backed short-lived submission capability. No forced login solely to provide feedback, no anonymous Firebase account creation as a side effect, and no claim of guest identity verification. Apply bounded global/session quotas and existing risk escalation only when needed.
- Stable request ID + payload-bound receipt prevents duplicate submission after lost responses. Preserve text on failure, retry the same request, and show success only after persistence acknowledgement. Close/Escape restores focus; avoid two simultaneous dialogs. Discard confirmation only for nonempty unsent text.
- Dedicated Studio feedback inbox: new → reviewing → planned → resolved / declined, authorized assignment/notes, revision conflict checks and audit. Do not imply an email reply, notification or delivery promise. User-provided text is untrusted plain text. No outbound communication in this scope.

## File/function implementation map and order

Names marked New are proposed; recheck existence and ownership before creation. Shared files get minimal reviewed integration patches after lane release.

| Increment | Files / functions | Work |
| --- | --- | --- |
| A: contracts and collection | New `packages/contracts/src/growth.ts`, `packages/domain/src/growth.ts`; new `apps/web/src/growth/{client,events}.ts`; `analytics.ts`, `AnalyticsController.tsx`, `session.tsx` | Metric/event schemas, consent/session handling, event taxonomy, registration link. Preserve GA4 behavior and opt-out. |
| A: reporting backend | New `functions/src/growth/{ingest,registration,aggregate,queries,cleanup}.ts` | Session/ingest/link callables, server registration receipts, source adapters, aggregate worker, cohort math, bounded reporting and account cleanup. |
| A: dashboard and directory | New `apps/web/src/studio/growth/{GrowthOverview,GrowthCharts,UserDirectory}.tsx`, `growth.module.css`, `api.ts` | Lazy-loaded charts/tables, filters, real empty/error states, directory and source/freshness labels. |
| B: achievements | New `packages/domain/src/achievements.ts`, `functions/src/achievements/{awards,queries,projection}.ts`, `apps/web/src/features/achievements/{BadgeCollection,Leaderboard,Preferences}.tsx` | Versioned XP rules, award receipts, badges, snapshots, opt-in visibility. Downstream reads only from verified grading records. |
| B: learner integration | `features/learner/Profile.tsx`, `ProgressDashboard.tsx`, `api.ts` | Minimal slots for badges and private XP; keep self-reported progress separate. Optional country stored in the new achievement/profile-preference contract so old strict profile schema is not silently widened. |
| C: feedback | New `packages/contracts/src/feedback.ts`, `functions/src/feedback.ts`, `features/feedback/{FeedbackDialog,FeedbackButton}.tsx`, `feedback.module.css`, `studio/feedback/FeedbackInbox.tsx` | Guest/signed-in ingest, idempotent receipt, private triage and optional satisfaction rating. |
| C: docking | `features/Assistant.tsx`, `Assistant.module.css` | Shared vertical dock, state coordination and keyboard recovery; preserve Ask behavior. |
| Shared integration | `studio/Studio.tsx`, `ManagementOverview.tsx`, `StudioAccess.tsx`, `packages/domain/src/studio-management.ts`, `functions/src/studio-core.ts`, `functions/src/index.ts`, `firestore.rules`, `firestore.indexes.json` | Explicit permissions, lazy route/overview slots, exports, deny direct client writes to analytics/awards, query indexes. Preserve login/C2 and existing grants. No wholesale CSS rewrite. |
| Evidence and tests | New targeted `tests/unit/growth*.test.ts`, `achievements*.test.ts`, `feedback*.test.ts`; rules/emulator tests; `tests/e2e/growth-feedback.spec.ts`; `docs/evidence/feedcode-growth-engagement-v1/` | Contracts, adversarial persistence, chart math, browser behavior and current product-content/final-review evidence. |

## Validation and acceptance

Use isolated local fixtures with synthetic accounts and visibly labeled sample data only. Never present fixture charts as live product growth.

- Unit: consent/revocation/no replay, registration vs login, shared-device unlinking, unique union counts, cohort windows and censored D30, zero denominator, timezone boundaries, late events, partial snapshots, XP replay/revision dedup, tied ranks, country provenance and ranking opt-out.
- Emulator/API/rules: authenticated/private access, grant expiry/revocation/cache isolation, direct-write denial, spoofed accepted outcomes, anonymous identity handling, abusive batches, idempotent concurrency, trigger retries, deletion/retention and feedback lost-response reconciliation. Event aggregation failure must not affect Run/Submit/progress saves.
- Browser: authorized overview opens growth panels; inaccessible panels hidden and server-denied; date/feature filters synchronize all charts; table equivalents match; true zero vs missing vs stale; guest/sign-in feedback, failed submit retaining text, repeated clicks, keyboard focus/Escape, Ask overlap, 320/390/1440px, light/dark, VI/EN, 200% text and reduced motion.
- Commands from current manifests: targeted `npx vitest run <new tests>`, `npm run typecheck`, `npm run build -w apps/web`, `npm run build -w functions`; targeted Playwright and scoped Firebase emulator/rules execution after coordinating ports. No tests run merely to claim a baseline pass for unimplemented features.
- Apply universal, TypeScript/JavaScript, web, Firebase/data/security and product-content quality profiles as applicable. Complete current rendered `.ai/templates/product-content-review.md` evidence for Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft and Delight. Apply final-implementation-review after implementation, fix/retest/review until current evidence passes.
- Before implementation: fresh owner/file-state check and approval record naming this plan, approver, scope and constraints. Before future deployment: permissions, App Check, TTL/index readiness, collection flags, capacity/cost bounds, source snapshot and rollback. Production activation requires separate explicit authorization.

## Risks, alternatives and rollback

The main risks are misleading conversion math, spam-inflated rankings, disclosure of private learner identity, feedback abuse, Firestore write/read growth, and collisions with other chats. The explicit contracts above address these directly. Start with bounded reporting and separate authority for events versus awards; defer arbitrary cross-filter combinations and raw event export.

Alternative: GA4-only charts are smaller, but would not provide a trustworthy unified learner directory, transactional achievements or private feedback workflow. Recommended: first-party Firebase read models plus the existing GA4 stream, with clearly separate denominators.

Keep collection and UI modules independently disabled by configuration until qualified. Rollback hides new modules/stops new behavioral collection while retaining existing login, DSA and progress. Do not delete collected data or undo grants automatically. Failed workers retry bounded idempotent records; corrections rebuild only affected snapshots from valid retained sources, never invent history.

## Current delivery status

- Research and cross-chat scope acknowledgement: completed, source-bound and limited as stated.
- Application implementation, product-content rendered review, unit/emulator/browser checks and final implementation review: **NOT_RUN** (plan approval pending).
- Production readiness: **NOT_READY**; no deployment or production writes performed.
- Memory candidates: None. Provider token usage and actual billed cost: Unavailable.
- Next action: human approval of `FEEDCODE-GROWTH-ENGAGEMENT-V1`, then staged local implementation with serialized shared-file integration.
