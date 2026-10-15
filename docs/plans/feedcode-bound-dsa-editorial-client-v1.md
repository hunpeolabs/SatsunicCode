# FEEDCODE-BOUND-DSA-EDITORIAL-CLIENT-v1

Status: bounded implementation assigned by release coordinator under existing human-approved release scope. P1 amendment: all existing Studio ID entry links must use a validated detail-discriminating wrapper; bound records without a manifest open read-only preview/import guidance, never the legacy editor. Legacy records retain their existing editor. No new authority or production operation is authorized by this document.

## Evidence and impact

Repository intelligence: CodeGraph queried first, CocoIndex second; both healthy but stale, therefore DEGRADED. Current bounded source reads verify `studio/api.ts`, `StudioEditor.tsx`, domain `studio-dsa.ts`, and Functions `studio.ts`/`studio-dsa.ts`. This is not exhaustive repository impact analysis. Supporting audit: `docs/evidence/first-production-release/editorial-existing-contract-integration-plan.md` and `editorial-receipt-read-audit.json`.

Existing authenticated callables already support bound records. The legacy editor requires body/examples/starters and omits promotion CAS/result phases; all 900 bound inputs fail its legacy schema. Detail already includes `dsaPublication`; list summaries do not identify record format. No backend API, schema, Firestore Rules, identity delegation, grant or IAM addition is needed.

Candidate remains execution-v2 manifest SHA256 `b363ee40649dfbe99eec1fc1b924cc3348e9eb846bc367ccc69faca9d04549de`: 450 pairs, 900 locale records, 3600 commands, initial publication. Never mutate this manifest or replay predecessors to probe receipts.

## File boundary

| File | Proposed change |
| --- | --- |
| `apps/web/src/studio/Studio.tsx` | Add guarded `view=dsa-publishing` entry/render using current authenticated EditorialGrant. Transfer exact navigation/render hunks before edits. |
| `apps/web/src/studio/StudioDsaPublishing.tsx` (new) | Controlled local-file admission, pair selector, exact artifact preview, actor-specific actions and durable recovery UI. |
| `apps/web/src/studio/StudioEditorialEntry.tsx` (new) | Validate fetched detail format before routing every existing ID entry to legacy editor or bound read-only/publishing view. |
| `apps/web/src/studio/dsa-publishing-client.ts` (new) | Typed existing callable adapter; strict bound detail/result parsing; include `expectedPromotionRevision`; owner checks before and after awaits. |
| `apps/web/src/studio/dsa-publishing-manifest.ts` (new) | Bounded file/hash/structure/UUID/actor/binding validation; immutable normalized command selection. |
| `apps/web/src/studio/dsa-publishing-session.ts` (new) | Single-flight sequencing, pacing, CAS, actor fences, ambiguity and explicit resume. |
| `apps/web/src/studio/dsa-publishing-journal.ts` (new) | Transactional IndexedDB exact-command journal and cross-tab dispatch exclusion. |
| Scoped unit and actual-Studio E2E tests (new) | Admission, parsing, journal, failure paths, genuine two-actor callable workflow and legacy regression. |

Reuse exported `call<unknown>` and domain schemas rather than changing legacy API types/editor. Keep `StudioEditor`, existing creation forms, Firebase initialization, public loader contracts and learner execution behavior intact. New view opens bound detail from manifest IDs; existing list remains a discovery projection, never a trusted binding discriminator. No changes to backend-owned files, shared loading markup or sealed content artifacts.

## Admission, identity and preview

Import via local file picker only; never bundle manifest, actor mappings, receipts or reviewer artifacts into public assets. Enforce 8 MiB limit before reading (candidate currently 4,200,265 bytes), exact byte SHA, format and bounded structure. Validate 900 unique IDs, 450 EN/VI pairs, 3600 unique UUIDs, action/order/revision/input digests, actor hashes and each binding against registered public artifacts. Treat source provenance as operator metadata, not visible learner copy or instructions. Reject partial/corrupt/foreign candidates.

Use existing Google Auth/AppCheck session and authenticated Studio capabilities. Actual current UID hash must match the appropriate manifest actor; author and independent reviewer/publisher remain separate sessions. Recheck owner after asynchronous work; backend active roles, tracks, expiry and anti-self-review remain authoritative. No credentials, tokens, anonymous identities, custom-token impersonation, ADC or service-account publication in this UI.

Preview the exact registered current/archive public artifact through verified loader and `DsaProblemContent`, with immutable binding/title/outcome/rights/dependencies. Verify public hash and revision, show both locales. Never manufacture legacy ContentView fields. Earlier projection-only rights screenshots do not close this actual editorial product gate.

## Commands and recovery

1. Require CI/operator existing-authority READONLY exact-receipt preflight across all three manifests plus records/pairs/pointers, with concurrent dispatch frozen. Explicit missing is ABSENT; errors are UNKNOWN; fingerprint/state conflicts stop admission. The frontend has no receipt-read endpoint or permission. Missing/stale preflight is a blocked dependency, not a reason to replay obsolete commands.
2. Author performs exact manifest save then submit; independent reviewer confirms artifact/dependencies and performs approve then publish. Read both locale details and current pointer before each new pair publication; bind fresh `expectedPromotionRevision`. If live state differs from sealed initial-publication commands, stop for a reviewed continuation; never silently rewrite the candidate.
3. Normalize with existing strict domain schema. Atomically persist exact wire command, backend-compatible ordered-JSON fingerprint, UUID, actor hash, manifest hash and dispatch state before sending. Manifest canonical digest and backend ordered-JSON fingerprint are distinct. Storage failure blocks dispatch. Do not store credentials or private graders; namespace journal by actor and manifest.
4. One write in flight and one tab owner. Start no faster than one command per 1500 ms, below the existing 120/minute actor guard. Resource-exhausted pauses; account change, expiry, permission denial, conflict or unknown result stops the queue. Resume requires an explicit foreground action. No background automatic POST/review/role switching.
5. A sent request with timeout, malformed response or lost acknowledgement remains uncertain through reload. Preserve its original UUID, payload and CAS. An explicit same-actor exact-command retry may execute if the first send was never received; label it accordingly. Never describe replay as read-only. Record revision alone cannot prove receipt acknowledgement. Missing journal or inaccessible actor requires operator reconciliation.
6. Parse result identity/revision/status and publication phase. STAGED means awaiting the other locale; PROMOTED requires both locale details and matching pointer/public immutable versions. Failed refresh after acknowledged mutation means saved but refresh needed. Never report Published solely because a publish callable returned.

## Validation and acceptance

Unit checks: all900 admission, changed byte/digest/actor/UUID rejection, strict envelopes, promotion CAS, exact fingerprint parity, storage failure, multi-tab exclusion, pacing, stale async completions and no automatic replay. Preserve legacy editor regression.

Isolated actual Studio + Firebase SDK acceptance: initial not-found save; author submit; reload journal; lost-response exact replay; second actor approval; first locale STAGED; second PROMOTED and public readback; stale dependencies/pointer, self-review, revoked grant, wrong actor, 429 and corrupt responses. Emulator fixtures are explicitly synthetic, not Google/AppCheck production proof. Test JSON and native artifact previews, EN/VI desktop/mobile, keyboard, 200% zoom and Axe. Inventory every displayed string/state and complete product-content review with all eight principles plus current screenshots. Run required final implementation review after fixes, with immutable candidate hashes.

Measure admission, journal, callable acknowledgement, pair refresh and public observation separately in milliseconds and seconds; report sample count and environment. Pacing is operational capacity control, not a latency SLO. Real Google/AppCheck sessions, 900 authenticated records/450 public pointers, actual provider qualification and production readback remain separate release gates. No successful production claim from offline planner or projection renders.

## Risk, rollback and handoff

Risk: financial/publication integrity through ambiguous mutation, stale CAS and mixed actors. Backend transaction/auth guards stay unchanged. Hiding the new view stops new dispatch but cannot undo published records; retain journals and reconcile pending work. No autonomous content deletion/rollback. Existing domain schema and React/TypeScript quality profiles apply; root noEmit, scoped tests and mandatory product/final review are required.

Firebase confirms no read-support delta is needed; CI owns operational exactUUID preflight. UI owns the listed frontend files after coordinator assignment. Backend, Firebase, CI and loading owners retain their current files. New evidence must identify exact source candidate, remaining gates, token usage unavailable unless measured, and cost status: no paid jobs or publication performed by this plan. Memory candidates: None.
