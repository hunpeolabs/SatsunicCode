# Product Content Review — FIREBASE-ANALYTICS-V1

## Scope

Surface: AnalyticsConsent; consent preference entry below footer / code workspace. Audience: Vietnamese/English public learners deciding on optional analytics. Business goal: aggregate usage/source insight without collecting private content. Platform: responsive web, native buttons/region/status semantics, existing Feedcode typography and light/dark tokens. Apple principles are a human-centered reference only; no Apple-platform HIG compliance claimed. Reviewer: implementing agent, 2026-10-12 America/Chicago.

## Context and evidence

Verified: SDK loads only for configured production + consent; storage failure retains page-memory preference until reload; revocation/private navigation disables collection; no pre-consent click replay. Provider and real geographical reports remain NOT_VERIFIED. No collection-success message is shown. Browser fixture substitutes the provider adapter only, exercising the actual state machine and UI; it is not a deployed/provider acceptance check.

Assumption: the existing web brand and button styling remain authoritative. Unknown: live GA4 enhanced-measurement configuration. Activation is gated pending provider review.

## Complete changed-string inventory

No existing product strings were changed outside the new component. Inline `text(vi,en)` follows the existing localization API.

| Location | Vietnamese | English | User job |
| --- | --- | --- | --- |
| AnalyticsConsent | Quyền riêng tư | Privacy | Consent choice/state |
| AnalyticsConsent | Tùy chọn phân tích | Analytics preferences | Consent choice/state |
| AnalyticsConsent | Cho phép phân tích sử dụng? | Allow usage analytics? | Consent choice/state |
| AnalyticsConsent | Feedcode dùng cookie Google Analytics để hiểu lượt truy cập, thao tác và nguồn truy cập, gồm vị trí gần đúng. Không gửi mã bạn viết, nội dung chat hay thông tin hồ sơ. Bạn có thể đổi lựa chọn tại đây bất cứ lúc nào. | Feedcode uses Google Analytics cookies to understand visits, actions and traffic sources, including approximate location. Your code, chat and profile contents are excluded. You can change your choice here anytime. | Consent choice/state |
| AnalyticsConsent | Hiện đang cho phép. | Currently allowed. | Consent choice/state |
| AnalyticsConsent | Hiện đang tắt. | Currently off. | Consent choice/state |
| AnalyticsConsent | Phân tích đang tắt cho đến khi bạn đồng ý. | Analytics stays off until you allow it. | Consent choice/state |
| AnalyticsConsent | Tắt phân tích | Turn off analytics | Consent choice/state |
| AnalyticsConsent | Cho phép phân tích | Allow analytics | Consent choice/state |
| AnalyticsConsent | Đóng | Close | Consent choice/state |
| AnalyticsConsent | Lựa chọn chỉ áp dụng đến khi tải lại trang vì trình duyệt không lưu được. | Your choice applies until you reload because browser storage is unavailable. | Storage limitation |

## State coverage

| State | Result | Evidence |
| --- | --- | --- |
| Default / unknown consent | PASSED | Explains analytics is off; real panel/browser test |
| Allowed / denied / reopen | PASSED | Current-choice status; equal allow/off controls; persistence test |
| Storage failure / recovery | PASSED | role=status explains until reload; blocked-storage/offline browser test |
| Loading / SDK failure | NOT_APPLICABLE | Choice is synchronous and optional; no blocking dependency or SDK-success promise |
| Empty / zero / stale data | NOT_APPLICABLE | No metrics or data table displayed |
| Unauthorized | NOT_APPLICABLE | Consent requires no account or permission; private route collection is suppressed |
| Destructive / deletion | NOT_APPLICABLE | Reversible future-collection preference; no deletion promise |
| Hover/focus/keyboard | PASSED | Native controls, preference Enter activation, focus returns after close/choice |

## Data semantics

Consent preference is the source of truth, not proof of provider delivery. Location is described as approximate. Text identifies Google Analytics cookies and excludes code/chat/profile contents; it does not claim no browser identifiers are used. The settings entry can reverse future collection; no historical deletion or cookie removal is promised. No numerical unit/timezone/zero semantics apply.

## Mandatory Human Interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | One optional decision; purpose and data categories explained |
| Agency | PASSED | Equal allow/off controls, reopen, close and keyboard access; default off |
| Responsibility | PASSED | Google/cookies/location disclosed; code/chat/profile exclusion; no false provider-success message |
| Familiarity | PASSED | Native web buttons, section heading and privacy region; existing brand tokens |
| Flexibility | PASSED | EN/VI, 390px dark mobile / 1440px light desktop, expanded body text, wrapping and scrolling |
| Simplicity | PASSED | Short heading, one explanation, current state, direct choices; no blocking modal |
| Craft | PASSED | Labels align with accessible names; storage-failure announcement; close restores focus; axe no violations in scoped surface |
| Delight | PASSED | Optional unobtrusive choice, reversible and calm; no pressure, animation or repeated confirmations |

## Platform fit and pattern checks

Responsive browser experience; no Apple-only controls, assets or terminology. Existing `--surface`, `--ink`, `--line` tokens, fonts and buttons retained. Design read: quiet compact consent card with equally weighted actions. Layout variance 1/10 (small addition); motion 0/10; density 4/10. No new imagery. Writing/labels, consequential privacy choice, restrained feedback, contextual help, inclusion/accessibility/localization: PASSED within the executed EN/VI scope. RTL: NOT_APPLICABLE to the supported locales. No current Apple compliance claim.

## Gate results

| Dimension | Status | Evidence |
| --- | --- | --- |
| Principles / platform fit | PASSED | Mapping above and source + screenshots |
| Meaning / business context / terminology | PASSED | Consent and activation gates match copy; no invented success or location precision |
| Natural tone / brevity | PASSED | Reviewed rendered EN/VI flow; direct verbs, no blame or filler |
| States / privacy / data semantics | PASSED | Actual accept/deny/reopen/offline/storage/private-route tests |
| Accessibility | PASSED | Scoped axe result, native semantic roles, Enter activation and focus assertions; full manual screen-reader testing NOT_RUN |
| Localization / expansion | PASSED | EN mobile 200% body-text expansion; VI desktop; no horizontal page overflow in tested mobile state |
| In-context verification | PASSED | Current screenshots and Playwright JSON |

## Verification evidence

`firebase-analytics-v1-browser.json`: six Chromium tests passed. `firebase-analytics-v1-mobile.png`: 390x844 dark EN expanded body text. `firebase-analytics-v1-desktop-vi.png`: 1440x1000 light VI. Both images visually inspected. The current automated fixture contains no production SDK calls. Tablet, other browser engines, full browser zoom and manual assistive technology speech were not run; no universal accessibility/browser claim is made.

## Decision

Product Language Gate: PASSED for the approved local web scope. Fixed: close-focus return, explicit cookie explanation and accurate storage-failure duration. Residual: live GA settings and delivery require verification before activation. No further owner decision is required for these local edits.
