# Product Content Review — SATSCODE-RECAPTCHA-RISK-v1

Current checkpoint: 2026-10-12 America/Chicago, following the Feedcode style continuation and bounded S0 probe. The earlier87/108-pass checkpoints are historical; the current111-run regression passed after the final theme/focus changes. This replaces the earlier 59-entry/ten-state prototype review. Historical planning results and hashes remain in `../evidence/recaptcha-risk-v1-planning-review.json` and `recaptcha-risk-v1-candidate.json`; they do not certify the changed prototype.

## Scope and context

- Surface: standalone verification/recovery shell in `recaptcha-risk-v1.html`; **design proxy only**. No Google SDK, assessment, backend, storage, real risk detection or real receipt exists here.
- Audience/task: VI/EN learners sending a community contribution. Preserve edits and explain the next safe action.
- Business meaning: a review success means sent and awaiting moderation. Completing verification alone does not mean the contribution was sent.
- Platform: responsive web; native dialog inside a preview iframe. The outer toolbar is a reviewer control, not customer UI.
- Design authority: retain the originally approved navy/blue prototype. Concurrent Feedcode brand work is outside this hardening scope; real integration must reuse the final shared brand tokens rather than copy this isolated stylesheet.
- Reviewer: Codex root self-review; no independent reviewer, customer research or production acceptance claimed.
- References: approved plan/approval, 62-row inventory, scenario catalog, current three-engine report, four regenerated screenshots.

Verified prototype facts: the form remains mounted across modal/locale/theme changes; input values are assigned as text/value; cancel retains the next safe intent; unknown-result checking enters a distinct pending state; unchecked contribution acknowledgement disables new sending; checking an old unresolved result does not require a new acknowledgement. Review and salary awaiting-moderation meaning was traced in the existing system. The prototype's toolbar explicitly simulates all outcomes.

Assumptions: backend/provider states will be supplied by the approved future implementation. A selector marked success illustrates a committed receipt; it does not prove a commit. Draft retention covers the current page only, with no reload/cloud-save promise. The contribution-policy checkbox is separate from CAPTCHA.

Unknowns: supported Google overlay/focus/audio lifecycle; real assistive technology and native zoom; actual App Check/action coexistence; calibration, latency, abandonment and shared free allowance. These remain S0/implementation gates.

## Inventory and changed meaning

`recaptcha-risk-v1-content-inventory.json` contains **62 exact VI/EN pairs**. A source-derived flattening check compared every COPY leaf with the inventory: zero missing entries, duplicate keys or mismatches. Three new pairs cover result recovery:

| Location/state | Previous | Current VI / EN | User job and behavior evidence |
| --- | --- | --- | --- |
| Recovery state selector | No distinct pending result lookup | Đang kiểm tra kết quả gửi / Checking submission result | Reviewer can distinguish lookup from sending and success |
| Recovery heading/status | Checking result immediately produced success | Đang kiểm tra kết quả… / Checking result… | RP05: no success while checking |
| Recovery description | No pending lookup description | Đang kiểm tra nội dung đã được gửi hay chưa. / Checking whether your content was sent. | Unknown remains unknown until an explicit simulated receipt |
| Cancel/resubmit | Cancellation could turn risk into success | Existing verification/restriction copy now remains applicable | RP02–RP09: no bypass or invented acknowledgement |
| Contribution acknowledgement | Unchecked still allowed Send | Existing policy label; New Send disabled until checked; old-result lookup remains available | RP13/RP28/RP36: no manufactured acknowledgement; old-result lookup remains available |
| Disabled Send focus return | No focus target when unchecked | Existing checkbox receives focus | RP27: keyboard recovery remains available |

Unchanged labels, form samples, navigation, prototype notes, privacy links and all state labels remain in the complete JSON. Key messages: “Xác minh để gửi”, “Xác minh và gửi”, “Quay lại”, “Đóng xác minh”; separate verifying/sending status; state-specific expiry/error/offline/limit/unknown recovery; “Đã gửi đánh giá, đang chờ duyệt.” only in explicitly simulated success.

## State and data coverage

| State | Proxy status | Evidence/meaning |
| --- | --- | --- |
| Default/low risk | PASSED | RP01: no modal; outcome is illustrative only |
| Challenge | PASSED | RP02/RP12: purpose and primary action; no success at verify click |
| Pending/disabled | PASSED | Checking, verifying and recovering differ; primary hidden; Back available; RP19/RP22/RP26 |
| Success | PASSED | RP24: only explicit simulated success after unknown; awaiting moderation, not publication |
| Error/expiry | PASSED | RP10/RP11: retry verification, preserve draft; no false success |
| Offline/limited | PASSED | RP08/RP09: no immediate retry; cancel cannot erase restriction |
| Unknown/partial | PASSED | RP05–RP07: check same unresolved outcome; no new submission acknowledgement |
| Empty/true zero | NOT_APPLICABLE | No result list, risk metric or count introduced |
| Unauthorized/forbidden | NOT_APPLICABLE to proxy strings | Real authenticated flow is unimplemented here; RB25–RB27 remain NOT_RUN |
| Destructive/confirmation | NOT_APPLICABLE | Verification adds no destructive action or new consent |

Source of truth in the proxy is the reviewer-controlled selector. Future server assessment and durable receipt remain authoritative in the app. No risk score, currency, date, estimate or production record is displayed. Unavailable, unknown and failed are distinct; a missing response is not zero or success. No real token, credential, account data or contribution is sent to Google. Sample content is synthetic; Privacy/Terms open only when clicked.

## Human Interface principles

All statuses below concern the current **disclosed design proxy**, within the executed checks.

| Principle | Status | Current in-context evidence |
| --- | --- | --- |
| Purpose | PASSED | RP01/RP12: verification at sending, no low-risk modal |
| Agency | PASSED | RP02–RP09/RP14/RP27/RP32/RP36: X/Back/Escape, retained intent/draft, no passive reopen and usable focus return |
| Responsibility | PASSED | RP05/RP17/RP24: no bot accusation, fake receipt or undisclosed provider call; draft/page limitation visible |
| Familiarity | PASSED | Standard web labels/dialog and original approved prototype tokens; platform keyboard behavior respected |
| Flexibility | PASSED | RP14/RP18/RP20/RP25: three engines, responsive VI/EN light/dark, short landscape and reduced motion; real AT explicitly unverified |
| Simplicity | PASSED | RP01/RP19/RP31/RP33: no low-risk modal; pending removes redundant primary; one recovery click; no duplicate success alert |
| Craft | PASSED | 62 exact copy pairs, 11 rendered states, state-specific error headings; error/offline/limited/unknown/recovering distinguished |
| Delight | PASSED | RP04/RP16/RP23/RP28: preserve work and acknowledgement across repeated interruption; no forced restart or celebration |

## Platform fit and pattern checks

Responsive web is authoritative; Apple HIG is a human-centered reference, not an Apple-platform compliance claim. No Apple-only component or protected expression was copied. The WebKit keyboard test uses Option-Tab for clickable controls under the macOS default, verified against [Apple's Safari keyboard documentation](https://support.apple.com/guide/safari/cpsh003/mac) on 2026-10-12. Chromium/Firefox use Tab. This is a test-platform correction, not a custom focus-trap workaround.

| Pattern/dimension | Status within proxy | Evidence |
| --- | --- | --- |
| Labels, meaning, terminology and brevity | PASSED | Exact VI/EN inventory; three recovery strings match pending lookup; calm state-specific wording |
| Audience/business consequence | PASSED | Contribution acknowledgement and awaiting-moderation outcome retained |
| Feedback/interruptions/choices | PASSED | Low-risk silence, distinct pending states, Back/X/Escape, no false success |
| Privacy/accounts | PASSED | No provider call; honest prototype note; correct safe policy links; no permission expansion |
| Accessibility checked scope | PASSED | Focus assertions including recovery CTA, accessible close names, reduced motion; 27 scoped axe scans with zero violations |
| Localization/text expansion checked scope | PASSED | All 62 VI/EN pairs and 528 rendered layout combinations; typed markup stays literal |
| In-context review | PASSED | Four current regenerated images visually inspected; centered card, dim/blur, readable hierarchy and reachable controls |
| Onboarding/contextual help | NOT_APPLICABLE | No onboarding introduced |
| RTL | NOT_APPLICABLE | Only VI and EN are supported in this scope |
| Real AT/native zoom/Google puzzle | NOT_RUN | Requires real integration and manual platform testing; remains a production gate |

## Verification evidence

- Repeatable command: `./node_modules/.bin/node ./node_modules/@playwright/test/cli.js test --config tests/design/recaptcha-risk-v1.config.ts`.
- Current report: `../evidence/recaptcha-risk-v1-hardening-tests.json`; **111/111 passed**, no retries/skips/flaky tests. 37 unique tests × Chromium/Firefox/WebKit.
- Responsive: 4 widths × 2 locales × 2 themes × 11 states × 3 engines = **528 combinations**; 480×320 landscape separately. Native browser zoom/text-only enlargement is not inferred from responsive resizing.
- Axe: 9 modal states × 3 engines = **27 scans**, zero violations in the dialog scope. `color-contrast` remains incomplete in challenge/error/limited/unknown on all engines; this is not a complete contrast or WCAG pass. Earlier manual token-pair contrast checks are historical, not a newly executed audit.
- Visual evidence: `../../output/playwright/recaptcha-risk-v1/desktop-vi-light.png`, `mobile-vi-light.png`, `mobile-en-dark.png`, `error-vi-light.png`. All four regenerated in the current Chromium matrix and inspected.
- Input/focus: RP04/RP14/RP15/RP16/RP22/RP23/RP27/RP28/RP32/RP35/RP36. WebKit engine testing does not certify physical Safari/iOS, VoiceOver or NVDA.
- VoiceOver/NVDA, speech input, native 200% zoom, real Google visual/audio challenge, live privacy/branding acceptance: **NOT_RUN**.

## Decision

**Product Language Gate: PASSED for the explicitly disclosed standalone proxy and executed local scope. Implementation Product Language Gate: BLOCKED.** No claim of production accessibility, WCAG conformance, actual silent-pass rate or provider success.

Fixed in the preceding hardening loop: false success on cancellation/check-result; lost restrictions/pending intent; ignored acknowledgement; short-viewport overflow; lost focus after verify and on disabled Send; inconsistent reload state; WebKit test's unsupported Tab assumption. Real provider/backend acceptance cannot be replaced by these proxy checks. No new owner decision is required for further local artifact work; S0 and the existing USD5 ceiling remain binding before live integration.


## Additional UX hardening findings and verification

No new COPY values were introduced: five existing state labels now also act as accurate failure headings, and `checkResult` also labels the form's recovery action. The inventory explicitly records these usages.

| Changed location/state | Before | Current | Evidence and consequence |
| --- | --- | --- | --- |
| Offline/limit/error/expiry/unknown heading | Generic “Xác minh để gửi” / “Verify before sending” | Existing exact localized state label, such as “Mất kết nối” / “Offline” | RP30: explains the actual problem rather than implying a puzzle will fix network/quota |
| Returned unresolved submission CTA | “Gửi đánh giá” / “Send review”, followed by a second check-result click | “Kiểm tra kết quả” / “Check result”; one explicit click enters recovering | RP06/RP07/RP31/RP35: no new submit or fake success; fewer required clicks in this synthetic path |
| Lookup with acknowledgement unchecked | Recovery CTA disabled | Old-result lookup enabled; acknowledgement remains unchecked | RP36: a lookup is not a new contribution. New Send remains disabled; no auth/consent bypass is asserted |

The current pass includes passive typing/theme/locale changes after cancel (RP32), ordinary low-risk editing (RP33), and repeat activation during pending (RP34). These source-bound tests do not certify real Google late callbacks, latency, one-puzzle frequency or user satisfaction. Ten implementation experience gates in `../evidence/recaptcha-risk-v1-ux-review.md` remain binding.

Purpose: PASSED — correct state and action. Agency: PASSED — cancel stays dismissed, lookup available. Responsibility: PASSED — old result never becomes invented success. Familiarity: PASSED — state-specific web feedback, existing VI/EN terms. Flexibility: PASSED in executed proxy scope — localized/reduced-motion/keyboard/responsive checks; physical AT/native zoom still NOT_RUN. Simplicity: PASSED — removes one redundant recovery click. Craft: PASSED — exact usage inventory, failure headings and checkbox/recovery distinction. Delight: PASSED within proxy evidence — preserves edits and avoids unnecessary repeated acknowledgement; no subjective user-study claim.

## Current Feedcode style and bounded operator probe

Current customer design-proxy inventory remains62 exactVI/EN COPY pairs; brand changes fromSatsunicCode toFeedcode in both locales. Document metadata title is separately inventoried. Current source palette is --fc-* from apps/web/src/styles.css: light#08765d accent, dark#65e7c2 with#0c1517 primary foreground, radius14px and blur3px. Shared source styles/brand/shell were read, not edited. RP37 verifies both locales/themes, brand, background, radius, primary foreground, checkbox accent and heading focus. Fresh111/111 and four latest screenshot inspections bind this scope.

The internal S0 operator pages are separate from customer UI. Inventory/state contract: document titles identify S0/project; textarea labels identify test input; Prepare reserves a bounded test slot; Verify starts Google; AppCheck checks attestation; Back restores the form without a contribution; pending/error/expired messages retain draft; structured results expose only bounded developer diagnostics, never raw token/credential/payload. VI-only operator copy and raw diagnostic field names are intentional for this test surface, not localized shipping product content. Full real-provider locale/AT/device gates remain NOT_RUN.

Principles for this continuation: Purpose PASS within scope—distinguishes assessment/AppCheck from contribution receipt; Agency PASS within scope—explicit operator actions, retained draft, no background refresh; Responsibility PASS—27/40spent reservations, failed/unknown not refunded, no invented business success; Familiarity PASS—current Feedcode colors/native web controls; Flexibility PARTIAL for liveS0—desktop only, audio/AT/mobile/zoom still blocks full handoff; Simplicity PASS within proxy—no new ordinary-user step, technical Prepare belongs only to test harness; Craft PASS—dark mint/foreground contrast and focus/checkbox colors checked; Delight PASS within scope—no celebration/restart/lost edits. Full Product Language/Accessibility gate remains BLOCKED until the missing live experiences are checked.

Local content gate: PASSED for the37-case design proxy. LiveS0 operator evidence: PARTIAL. App shipping gate: BLOCKED. No satisfaction study,98%silent-pass or700ms p95 measurement is claimed. Original user preview tab was left intact after automatic review rejected reloading it because user draft could be lost; current rendered screenshots are presented separately.

Exact operator inventory supplement: content-inventory.json now records68 source-bound visible/announced strings plus17 diagnostic field definitions. The SCORE probe title/palette also follows current Feedcode; a separate static dark render was inspected without calling Google. Current source syntax and10 stubbed guard tests pass after the verifier-timeout/full-AppCheck-weight fixes. This extends inventory evidence, not live device/AT completeness.
