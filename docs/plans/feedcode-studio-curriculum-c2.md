# Feedcode curriculum CMS C2 — implementation contract

Plan ID/version: STUDIO-C2-v1
Approval: User request in this task, 2026-10-15: “tiếp tục fix các blocker còn lại và implement C2 curriculum CMS full end to end, test happy case bad case tới khi production ready, chưa deploy”. This follows the approved full Studio implementation. No deployment, production writes, dependency changes, or release configuration changes.

Repository intelligence: DEGRADED. CodeGraph and CocoIndex queried; partial/stale results include generated/baseline paths. Critical evidence verified directly in studio.ts, studio-core.ts, studio-site.ts, firestore.rules, AiBuilderRoadmap.tsx and the current merged pilot.ts/curriculum.json. Source is the current checkout, never the old mockup.

## Impact and decisions

- Add dedicated bilingual curriculum contract and seed assembled from current 14 stages, 42 merged lessons, 19 workshops and sources. Keep graph identities/order/layout and downloadable lab/workshop identities stable; this CMS edits teaching content, not the executable runner or grading contracts.
- Dedicated private `studioCurricula/ai-builder` draft + immutable published versions; public `publicCurricula/ai-builder` atomically stores a complete validated snapshot. No database migration/backfill needed. Existing source remains fallback.
- Reuse editorial editor/reviewer/publisher roles scoped to `ai-builder` or `*`, enforce active/expiry on every read/write/replay. Independent author/reviewer/publisher (publisher cannot be author; existing role model permits reviewer to publish). Approval binds content hash; edits invalidate approval. Restore creates draft requiring review again.
- Strict input schema, stable IDs/references, safe HTTPS sources, bounded arrays/text/UTF-8 snapshot below Firestore limit. Plain text rendering; commands are displayed only. Transactions enforce expected revision, immutable version, actor/payload-bound receipts and audit/rate limit. No client writes, no public drafts or reviewer identity.
- Studio gets structured bilingual editing, search, stage panels, preview, validation, save/submit/return/approve/publish, paged version history/restore. Preserve unsaved edits on conflict/failure and expose explicit reload/export recovery. Unknown outcome retries original request.
- Learner page reads one public snapshot, validates it, pins it for the active lesson, and uses bundled current content if absent/offline/invalid/timeout. Retry does not block reading. Include lessons, practice, workshop, prompt scope, sources and self-checks consistently.
- Resolve existing blockers only after fresh verification. Do not modify already-fixed concurrent visualizer WIP. Tooling discrepancies must be corrected at their canonical source, never fabricated receipts or READY claims.

## Acceptance and checks

Typecheck web/domain and Functions; schema/lifecycle/recovery units; isolated real Functions/Auth/Firestore rules tests for author→reviewer→publisher→learner, restore, stale edits, replay, changed payload, role/track/expiry/revocation, invalid content, direct writes/private reads, bounded history. Browser desktop/mobile VI/EN: editable forms, validation, preview, retained edits, offline/unknown-outcome recovery, role actions, published learner content. Build and fresh final review + in-context product-language evidence. Distinguish predeployment candidate from deployed production verification. No deploy.

## Rollback

Before deployment no state exists in production. After a future authorized deployment, restore a published version as a new reviewed draft and republish; public readers also retain bundled fallback. Removing the new public document falls back on the next page load but requires separately authorized production operation. Never mutate immutable history.

## Consumer completion — current inspection

Discovery guides and `/projects` SEO overview also read stage titles/lessons. C2 full end-to-end authorization includes these existing content consumers: add an optional public curriculum read capability to the discovery store/resolver and an optional curriculum argument to staticDocument. Existing paths/crawler policy/escaping stay unchanged; no deployment. Browser dev fallback shares the reader's in-memory request. Tests cover published vs missing/invalid/unavailable snapshot and escaped output. Also fix remaining verified blockers: align the canonical approval validator with its documented DEGRADED policy (still requires explicit human approval and evidence/disclosure), use the already-cached trusted kit CLI for actual review/report receipts, and align the Studio login assertion with the current concurrent UI copy.

## Menu-wide usability refinement (2026-10-15)
Human steering explicitly requests every Studio menu page to be concise, balanced, aligned and performant. Approved implementation remains local, no deployment. Review all 14 navigation destinations at desktop/mobile, preserve module permissions and domain semantics. Target shared spacing/control sizing, bounded reading widths, stable loading headings, keyboard focus, and curriculum render work. Do not add growth, analytics, badge or feedback modules. Validate current rendered pages and meaningful C2 recovery flows; local timing is not production latency.
