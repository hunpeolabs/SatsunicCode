# FIREBASE-ANALYTICS-V1

Status: AWAITING_HUMAN_PLAN_APPROVAL
Task: Track user clicks, completed actions, and where visitors come from.
Scope: Public and learner web app analytics. No deployment or live provider configuration authorized by this plan.

## Repository intelligence brief

Current commit: d72dfb0605416752da8590206e33a932a673e9c0. Working tree contains substantial concurrent application work; preserve it.
CodeGraph health/current-index check passed. CocoIndex search returned results, but its gate reports stale index and failed health. Overall intelligence: DEGRADED. Bounded source inspection supplies critical facts; exhaustive impact coverage is not claimed.

Verified source:
- apps/web/package.json: React 19, React Router 7, Firebase 12, Vite web app; Firebase SDK already installed.
- apps/web/src/firebase.ts: production/emulator split, shared Auth/Firestore/Functions/Storage initialization; no Analytics initialization or measurement ID.
- apps/web/src/App.tsx: Shell is the shared router-aware entry; existing Studio/admin and learner route distinctions.
- apps/web/src/hooks/useLearningActivity.ts: authenticated activity updates learning progress; navigation cannot grant completion or a verdict. Keep this flow intact.
- apps/web/src/features/learner/PracticeStatusControl.tsx and LegacyProgress.tsx: save succeeds after changeProgress resolves; subsequent refresh may fail independently. Practice status is self-reported.
- apps/web/src/features/ReferenceProblem.tsx: some execution paths explicitly report unavailable/unverified runners; a Run/Submit click cannot count as execution or grading success.
- .ai/quality-profiles/web-app.yaml requires minimized collection, consent choices, revocation, and exclusion of sensitive form fields.

## Proposed behavior and event contract

1. Initialize Firebase Analytics lazily after explicit analytics opt-in, production configuration and browser support checks. Emulator/test environments never send real events. Missing configuration or blocked SDK must not disrupt the app.
2. Track one sanitized page_view per eligible SPA navigation; avoid Firebase/GA automatic duplicate page views. Send route templates rather than private IDs, raw URLs, search queries, access tokens or invite links. Exclude Studio/admin telemetry and sensitive account/access pages.
3. Instrument an explicit allowlist of key controls: header/navigation, roadmap/topic selection, practice opening, Run/Submit intent, login intent, bookmark intent, and progress updates. Use stable action IDs; never scrape DOM text, input contents or arbitrary link URLs. Keyboard activation follows the same handler.
4. Separate action intent from confirmed result. Emit login only after confirmed Google authentication; bookmark/progress success only after the write resolves. Keep self-reported practice status separate from runner verdicts. Runner unavailable/failure cannot emit a completion event. Do not log raw errors.
5. Attribute traffic using sanitized landing page, external referrer hostname, and allowlisted campaign identifiers (utm_source, utm_medium, utm_campaign, utm_content, utm_term). Reject arbitrary/free-text values and PII-like values. Preserve eligible landing attribution only in memory until consent; do not replay pre-consent clicks. Missing referrer/campaign remains unknown/direct rather than an invented source.
6. Use GA4 coarse country/region/city reporting where available. Do not request GPS or add an IP/geolocation provider. Location is approximate and may be missing or affected by VPNs/privacy settings.
7. Add compact Vietnamese/English consent controls with accept, decline, and a footer preference entry. Persist the choice when storage is available; denial/revocation prevents future app events and disables collection. Advertising consent remains denied. Explain collection accurately. No email, name, Firebase UID, code, chat, salary, review text, form contents or access codes in telemetry.

## File and function plan

- apps/web/src/firebase.ts: export shared app and add measurement ID to production config; preserve current service initialization.
- apps/web/src/analytics.ts (new): typed allowlisted events/parameters, sanitize route/referrer/campaign, lazy initialization, consent/collection lifecycle, error isolation, test adapter.
- apps/web/src/components/AnalyticsController.tsx (new): router page tracking and consent coordination, navigation deduplication.
- apps/web/src/components/AnalyticsConsent.tsx (new), apps/web/src/styles.css, apps/web/src/i18n.tsx: compact accessible bilingual choices and preference surface.
- apps/web/src/App.tsx and components/SiteChrome.tsx: mount controller and consent entry.
- components/GoogleAction.tsx, session.tsx: intent and confirmed login, after checking current auth flow; no user identifiers.
- components/TrackSwitcher.tsx, features/Homepage.tsx, DsaRoadmap.tsx, PracticeCatalog.tsx: allowlisted navigation/selection actions.
- features/Practice.tsx, ReferenceProblem.tsx, workspace/PublishedChallengeWorkspace.tsx: distinguish run/submit intent from actual supported result; preserve drafts and execution semantics.
- components/BookmarkButton.tsx, features/learner/PracticeStatusControl.tsx, features/learner/LegacyProgress.tsx: instrument confirmed results without duplicate refresh/retry counts; verify handlers before implementation.
- tests/unit/analytics.test.ts and tests/e2e/analytics.spec.ts (new): regression coverage with stubbed SDK/transport, no production events.
- README.md and docs/operations/firebase-analytics.md (new): configuration, event catalog, reports, debug verification, rollback and evidence boundaries.
- docs/evidence/firebase-analytics-v1-product-content-review.md (new): string/state inventory and current rendered consent evidence under product-content gate.

## Impact, risk and alternatives

Risk: medium because third-party collection and consent affect every eligible visitor. No Firestore schema, backend API, rules, auth policy, dependencies, billing or infrastructure changes proposed. Small async Analytics load occurs only after consent; tracking exceptions must never block user actions. Avoid blanket click listeners and automatic form/search tracking because they can collect sensitive content. Prefer explicit instrumentation to automatic collection. Existing WIP in shared files requires surgical edits and current source rechecks.

Provider unknowns: current GA4 property/stream linkage, measurement ID, Console permissions, enhanced-measurement settings, report availability. Browser configuration must be inspected before enabling live collection: automatic form/search/outbound events and raw URL/referrer collection could violate the proposed payload contract. Live provider changes or deployment require separate authority; local SDK mocks do not prove delivery.

Rollback: disable Analytics configuration/collection and revert only this scope's additions, preserving unrelated WIP. No historical analytics deletion or data migration.

## Validation and acceptance

- Unit checks: no initialization/events before consent; decline/revoke; blocked storage/unsupported browser/missing config/emulator; safe URL/campaign/referrer handling; no PII/raw errors; overlapping async initialization and revocation; duplicate navigation/retry handling.
- Browser checks: SPA routes/back/forward, key mouse/keyboard controls, accept/decline/reopen/revoke, bilingual desktop/mobile consent, accessible focus/labels, blocked SDK and unchanged drafts/auth/progress behavior.
- Confirm success events only after actual successful operations; self-reported statuses retain their meaning; unconfigured runner never reports completion.
- Run npm run typecheck, focused Vitest tests, web build, and focused Playwright checks with existing runtime ownership preserved.
- Apply repository product-content skill/profile and fresh final-implementation-review after implementation; record evidence and limitations.
- Real Firebase/GA4 delivery requires authorized deployed-browser network and DebugView/Realtime readback. Until then: PROVIDER_NOT_VERIFIED and production NOT_READY.

## Current handoff

Completed: source discovery and concrete implementation proposal. Application changes: none. Tests/build/browser/provider checks: NOT_RUN for this proposal. Final implementation review: NOT_RUN (implementation pending). Memory candidates: None. Provider token usage and billed cost: Unavailable.

Approval requested for FIREBASE-ANALYTICS-V1 application scope above, including bilingual consent UI and sanitized acquisition tracking. Deployment and live provider changes remain separate.
