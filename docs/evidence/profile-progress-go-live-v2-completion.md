# Profile / My Progress — real Google and go-live checkpoint

Date: 2026-10-12 America/Chicago. Task: SATSCODE-PROFILE-PROGRESS-GOLIVE-v2. **IN_PROGRESS / production NOT_READY.** This checkpoint does not replace the historical v1 local completion/review.

## Executed result

- Normal production Chrome, `https://satsuniccode.web.app/account`: real Google chooser appeared when foregrounded. Human selected the account. Authenticated Profile rendered Google One Tap identity, removed guest CTA, and restored the signed-in UI after full document navigation. **VERIFIED**. No private identity/token/session payload was recorded.
- Authenticated `/progress`: **FAILED**, visible “The action did not complete. Check your connection and try again.” Existing hosted UI has no v1 editable profile. Durable new profile/progress cloud E2E **NOT_FULFILLED**.
- Read-only authenticated cloud metadata: existing live Hosting and enabled billing verified; reCAPTCHA Enterprise API enabled. Cloud Functions/Build/Run/Artifact Registry APIs absent at readback. Functions inventory **NOT_VERIFIED** because listing failed, not treated as zero.
- Local production config has Firebase app/API/Google client entries, but no App Check site-key entry (presence only). Actual App Check registration is **NOT_VERIFIED**; setup belongs to the separate reCAPTCHA owner. Their S0/local reservations and USD5 cap do not authorize continuous production or Functions cost.
- Twelve source/dependency paths drifted since the v1 frozen review. No source from peer work was reverted. No application, runtime, infrastructure, auth/provider configuration or Rules was modified in this continuation. No deployment, production learner mutation, new account, commit/push, reset or reseed ran.
- Automatic approval review rejected a Google chooser screenshot because it contained private email addresses. Capture was abandoned; the tab was preserved for the human. No screenshot or account data from that chooser exists as task evidence.

Evidence: [provider metadata](profile-progress-go-live-v2-provider.json), [source/runtime audit](profile-progress-go-live-v2-audit.json), [concrete delta plan](../plans/profile-progress-go-live-v2.md).

## Acceptance ledger

Weights for v2 are not approved, so overall weighted progress is **NOT_SCORED**. Proposed equal-weight criteria below are a reviewable local/live split, not a release percentage.

| Criterion | Status |
| --- | --- |
| Real Google authentication on selected production origin | PASSED: human-mediated chooser and authenticated application UI |
| Session restore after full document navigation | PASSED: Google identity UI restored, no guest CTA |
| Separate fail-closed learner activation and bounded read admission | NOT_IMPLEMENTED: batch A delta approval required |
| Terminal activation UX and recovery regression | NOT_RUN: no new code/strings changed |
| Compatible selected cloud callables/Rules/indexes | NOT_READY: provider setup/release authority and current cloud evidence required |
| Production App Check and continuous-spend control | NOT_VERIFIED: separate owner handoff and budget authority required |
| New profile durable save/reload/second-session | NOT_FULFILLED: unpublished UI/backend |
| Practice→counts/calendar/history/saved/draft cloud journey | NOT_FULFILLED: authenticated live Progress error |
| Two-account owner isolation, logout, failure/rollback and observability | NOT_RUN on live feature: need selected QA accounts/current release |
| Current immutable candidate and final independent go-live review | BLOCKED: missing implementation/cloud acceptance; review checkpoint recorded separately |

## Quality gates and context

| Gate | Current result |
| --- | --- |
| Repository intelligence | DEGRADED: both healthy indexes stale; CodeGraph structural query then CocoIndex semantic query, critical source checked directly |
| Scope/architecture/privacy | Observed boundary and exact pending delta recorded; auth/App Check/Community ownership preserved |
| Compilation/unit/build/static checks for v2 changes | NOT_RUN: no protected implementation yet; previous v1 passing checks belong to their recorded snapshot |
| Integration/Rules/browser regression for batch A | NOT_RUN: proposed new behavior pending approval; no emulator reset or concurrent heavy test launched |
| Real provider Auth | PASSED for normal Chrome/human-selected account only; no Firefox/WebKit/physical-device claim |
| Real learner API/data acceptance | FAILED / NOT_FULFILLED; cloud inventory partly unavailable |
| Product language/design/motion gate for this diff | NOT_APPLICABLE: planning/evidence documents only; batch A error-copy changes require current inventory/eight principles/in-context evidence |
| Migration/backfill/deletion | NOT_APPLICABLE: none performed or authorized |
| Production release/rollback | NOT_RUN; exact artifact/configuration/QA/cost authority held |
| Independent review | BLOCKED intake, all8dimensions NOT_RUN; stricter reviewer READY prerequisite not met; no go-live approval |

Stack observed: TypeScript, React19.3/Router7.18, Vite, Firebase12.19, Functions7.4/Admin14.5, Node22, Firestore, Vitest/Playwright. Planned profiles: universal/typescript/web/frontend/API/database/concurrency/memory/product-content/visual/motion. Critical sources: `firebase.ts`, `session.tsx`, `google-one-tap.ts`, OneTapController/GoogleAction, learner adapters/notices, `community.actor/communityOptions`, learner profile/progress handlers, index exports and private Rules. Historical approval explicitly permits local v1 only; current generic continuation request is not an approved file-by-file production activation delta.

## Current findings and next step

1. HIGH: learner activation shares Community guard/flag. Batch A proposes separate non-anonymous/App-Check-protected pilot guard, default closed; never enable Community to make learner work.
2. HIGH: required cloud callables/current Rules/index readiness and production App Check are not qualified. Exact setup/deploy/activation is held for separate authority and real evidence.
3. HIGH: live profile/progress acceptance fails on old deployed client/backend. Combined candidate and peer ownership must be approved before whole-frontend Hosting publication.
4. MEDIUM: existing One Tap logs repeated initialization/background Abort. Foreground authentication succeeded; root cause of a persistent auth defect is not established. Do not redesign sign-in or change browser privacy settings on this evidence.
5. HIGH release gate: retention/storage/support, Functions/Firestore budget and continuous App Check admission, monitoring and rollback remain owner decisions/evidence. A bounded pilot cannot be represented as public general availability or full-platform readiness.

Pending concrete decision: approve batch A local helper/learner/Rules/error-state/test/docs changes in the linked plan. Batch B remains held until actual artifact, provider controls, budget and named-QA-account release decision. Already authorized read-only/real-Auth verification can continue independently. No known implementation fix was applied in this continuation.

Git: HEAD `d72dfb0605416752da8590206e33a932a673e9c0`, dirty concurrent worktree preserved. New task files contain plan/audit/provider/checkpoint evidence only. No successful go-live handoff is claimed. Independent intake cycle1 was BLOCKED before source review; no reviewer findings were invented or attributed. Root refreshed existing indexes once successfully after the initial sandbox permission failure, but the final escalated gate remained DEGRADED (both healthy/stale) under concurrent worktree changes. No repeated indexing loop or broad peer pause was imposed. Root source/runtime observations above are distinct from independent findings.

Runtime ledger CLI is currently unavailable on PATH (command lookup exit1); manual evidence-linked ledger remains the disclosed fallback. Provider-reported tokens, actual billed cost and API-equivalent cost: **Unavailable**. Memory candidates: **None**.
