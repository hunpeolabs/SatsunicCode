# Product Content Review — compatible project work identity

Decision: PASSED for the approved work-panel delta. This is a web component review, not whole-site WCAG or production certification. Serial author review, 2026-10-13.

## Scope and context

Returning learners open the correct published project, keep their existing work and retry a failed read. Surfaces: ProjectWorkPanel, LongProjectWork and OwnProject. Target: VI/EN web, desktop1280px and mobile320px. Existing Feedcode semantic headings, native buttons, checkboxes, status/alert regions and studio-panel styles are reused. No map redesign, new marketing copy or translated author content. Apple-derived principles are a human-centered reference; no current Apple HIG compliance or Apple-only UI claim.

Verified source: getOwnProjectWork uses server-authenticated UID. Work/attempts pin versionKey. Only exact functions/not-found means absent; transport/permission/identity errors never imply first use. Matching legacy work remains in place, with progress/history preserved. New canonical keys only separate valid long IDs. Hashing is identity encoding, not authorization. No automatic work creation, copying, merging or deletion.

## Inventory

All new state surfaces reuse existing strings. Displayed data now agrees with selected full publication/version.

| State | VI | EN | Meaning/evidence |
| --- | --- | --- | --- |
| Heading | Bài làm của bạn | Your work | Current authenticated account only; stale UID E2E |
| Pending | Đang tải bài làm… | Loading your work… | Bounded canonical/legacy lookup; delayed-response E2E |
| Read failure | Chưa tải được dữ liệu. Thử lại. | Data could not be loaded. Try again. | Actual generic read mapping; mismatched refresh E2E |
| Recovery | Thử lại | Retry | Read again, no write; keyboard Enter verified |
| Permission | Bạn không có quyền thực hiện việc này. | You do not have access to this action. | Permission error preserved, no private work disclosed |
| Signed out | Đăng nhập để tiếp tục. | Sign in to continue. | Existing SDK error mapping; backend authenticated/anonymous checks |
| Environment | Studio chưa được mở trên môi trường này. | Studio is not activated in this environment. | Existing not-configured mapping; source reviewed |
| Genuine absence | Bắt đầu dự án | Start project | Existing explicit begin action only after verified absence |
| Progress/history | Existing milestone, save, submission and outcome labels | Existing translations unchanged | Real local save/reload/history; legacy remains the same record |

## State coverage

| State | Result | Evidence |
| --- | --- | --- |
| Default/action | PASSED | Correct selected project after begin/save/reload in three engines |
| Pending/disabled | PASSED | Real own-work response delayed; stale publication/account results ignored |
| Empty | PASSED | Genuine not-found offers Start; no write is inferred from an error |
| Success | PASSED | Stored revision/version and milestone values read back from private DB |
| Error/recovery | PASSED | Wrong canonical/refresh version blocks actions, Retry restores verified data |
| Offline/partial | PASSED | Legacy offline/lost-response retains exact intent and one committed revision |
| Unauthorized | PASSED | Local authenticated/anonymous/ownership/Rules checks; permission UI fixture |
| Confirmation | PASSED | Canceled language change retains unsaved milestone and stored old value, three engines |
| Destructive | NOT_APPLICABLE | No destructive action or migration added |

## Data meaning and privacy

Null from authoritative not-found, failed read and mismatched identity remain distinct. The old record is reused only on exact full versionKey/id match. Previously verified detail can remain internally for dirty-state comparison while its actions are hidden on mismatch. Milestones are self-reported; reviewed outcomes remain separate. Existing locale-aware submission timestamps are unchanged. EN UI may display an authored VI publication, explicitly marked VI; author content is not silently translated. No money/metric aggregation changed. No production documents were read or written.

## Eight principles

| Principle | Result | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Distinct valid61char A/B open/save/reload separate own records |
| Agency | PASSED | Explicit Start/Retry, keyboard retry and canceled language change keep user control |
| Responsibility | PASSED | No silent migration/merge/delete; server UID boundary and honest missing/error handling |
| Familiarity | PASSED | Existing work terminology, native controls and same studio surface |
| Flexibility | PASSED | VI desktop, EN320px, three engines, native keyboard Enter and language cancellation |
| Simplicity | PASSED | Short existing loading/error messages; no new explanatory card or map clutter |
| Craft | PASSED | Full version/id check, async cleanup, truthful read copy, retained history/draft, no mobile overflow |
| Delight | PASSED | Existing work continues without manual recovery or duplicate creation |

## Platform and pattern checks

Cross-platform web conventions retained. Visible Retry/Start labels agree with accessible names. Dynamic errors use role=alert; pending uses role=status; errors do not simultaneously announce loading. No modal, new motion, auto reload or unfamiliar gesture added. Changed work controls use names checked by semantic locators. The existing global language control has accessible name Đổi ngôn ngữ while displaying EN; the test now selects that actual name. Whole-site label-in-name/voice-input compliance is outside this delta and is not claimed.

| Pattern | Result | Rationale |
| --- | --- | --- |
| Labels/actions | PASSED | Existing concrete work/retry language matches actual result |
| Feedback/interruption | PASSED | Local status/error only; no unrelated warning or focus stealing |
| Consequential choices | PASSED | Existing cancel protects unsaved state; no destructive choice introduced |
| Help/onboarding | NOT_APPLICABLE | No new tutorial or onboarding |
| Accounts/privacy | PASSED | UID+publication keyed lifecycle, no stale previous-owner display |
| Inclusion/localization | PASSED | VI/EN, narrow/wide native web controls, authored-locale meaning retained |

## Gate results and limits

Human Interface principles, target-platform fit, meaning/behavior, natural respectful tone, brevity, actions/states, data semantics/privacy, changed-control keyboard/roles, localization/wrapping and current in-context verification: PASSED in the reviewed scope. Product business context verified in source and actual private UI→callable→DB flows. RTL is not an enabled target locale. Physical devices, real VoiceOver/NVDA, native200%zoom, full light-theme matrix and whole-site AA certification: NOT_RUN; no such claim. No new CSS, font or color changes were made.

Evidence: ui-summary.json (33unique latest passes, no automatic retry), identity-cycle1/2/3-results.json, legacy-cycle1-results.json; screenshots/project-identity-legacy-en-320.png and screenshots/project-identity-canonical-error-vi.png visually inspected. Vitecycle2/3 logs show no relevant client runtime error in the actual-callable identity flows. A React key warning in the older legacy-history fixture came from fake rows lacking id; real callable attempts store id. It is disclosed, not counted as clean whole-site console proof.

No required owner decision remains for this local delta. Full release, live auth/AppCheck/callables, restore and provider index/query readiness remain separate and NOT_VERIFIED/NOT_READY.
