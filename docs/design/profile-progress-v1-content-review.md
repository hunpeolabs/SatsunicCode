# Product Content Review — Profile & My Progress V1 design

## Scope

- Surface: standalone private Profile/Progress prototype; application implementation awaits plan approval.
- References: `profile-progress-v1.html`, `profile-progress-v1-content-inventory.json`, `../plans/profile-progress-v1.md`.
- Audience/task: a learner editing their private learning context, resuming practice and interpreting personal progress.
- Business outcome: a durable, understandable learning journey, without conflating self-report and assessed outcomes.
- Target: web, VI prototype. VI/EN application is planned. Native HTML buttons, dialog, forms, details and table; keyboard and touch inputs.
- Apple-specific HIG compliance: NOT_APPLICABLE; this is a web interface using the eight human-centered principles, not Apple expression.
- Reviewer: primary agent, 2026-10-12; self-review, not independent production assurance.

## Context and evidence

Verified in current source: editable learner profile and historical activity are absent; topic self-report and versioned Studio progress exist separately; code grading is unavailable. The entire prototype is synthetic, page-session-only and has a prominent non-persistence disclosure. No real identity/email, code, public sharing or provider request is used.

Assumptions awaiting approval: private-by-default profile, optional active-day weekly goal, explicit self-report at problem level, deterministic recommendations, additive history from feature activation onward.

Unknowns: production permissions/configuration/retention, full implementation data paths, real cross-device and provider outcomes. No current-platform accessibility or English implementation claim.

## Content inventory

Machine inventory: 254 static/accessible/dynamic string occurrences, bound to prototype SHA-256. This covers the VI prototype, not unimplemented application strings. Dynamic learner values use textContent; sample names/counts are explicitly illustrative.

| Location | State | Current application | Proposed design | User job | Evidence |
| --- | --- | --- | --- | --- | --- |
| Profile | default/edit | Google name/photo/email only | Hồ sơ riêng tư; Chỉnh sửa hồ sơ; name/bio/role/timezone/weekly goal | Control private learning context | Browser Profile + native edit dialog |
| Progress heading | default | Large community Hero | Tiến độ học; compact learner navigation | Locate next task | Desktop/mobile screenshots |
| Resume | default/first use | Latest path or fixed fallback | Tiếp tục với Two Sum; real-title resume; first-use recovery specified | Open a useful destination | Prototype button explicitly says real navigation is pending implementation |
| Metrics | default | No historical/item summaries | Bài tự ghi nhận đã luyện; Bài cần ôn; Đã học trong tuần | Interpret counts correctly | Synthetic-data banner; no Accepted claim |
| Collections/topics | default/filter empty | Topic-level states | Per-set denominator and per-item self-report status | Record and find practice | Search empty exercised; no server save claimed |
| Calendar | default/partial | No history | Nhịp học của bạn; timezone; list alternative | Understand consistency | Calendar + text representation; partial state hides calendar |
| Goal | optional/edit | None | Mục tiêu tuần; unset or 1–7 days | Choose a realistic target | Native dialog; no notification or reminder implied |
| Grading | unavailable | Runner not configured | Chấm code chưa khả dụng; distinguish self-report from Accepted | Avoid false achievement | Source capabilities + rendered prototype |
| Prototype save | success | No new profile command | Đã cập nhật bản xem thử. Chưa lưu vào tài khoản | Understand page-session-only effect | Form applied synthetic name; dialog closes/focus returns |
| Data load | pending/error/offline/partial | Existing errors, no unified state model | Specific section-level state and supported recovery | Know what failed and what remains | Seven state selector values exercised |

## State coverage

| State | Applicable | Content/behavior | Evidence |
| --- | --- | --- | --- |
| Default/action | yes | Named primary resume; Profile/Progress destinations | Rendered desktop/mobile |
| Loading/pending/disabled | yes | Loading hides populated panels | Prototype state exercised; real pending writes NOT_RUN |
| Empty/no result/true zero | yes | New learner distinguished from filtered empty and unavailable history | New-learner and nonmatching search exercised |
| Success | yes | Explicit preview-only confirmation | Synthetic name update observed |
| Error/recovery | yes | Progress load failure, retry | Error message observed; real server recovery NOT_RUN |
| Offline/stale/partial | yes | Offline disclosure; missing calendar is unavailable, not zero | States observed; partial calendar hidden |
| Unauthorized/forbidden | yes | Sign-in boundary without revealing other resources | Guest state observed; owner isolation implementation NOT_RUN |
| Confirmation/destructive | limited | Native cancel/Escape; no irreversible action | Escape returned focus to edit-profile |

## Data semantics

- Self-practiced count is illustrative; grading remains unavailable. Practice, content viewed, reviewed-project evidence and mastery are separate concepts.
- Denominators 150/75/450 verified from repository catalog; active demo is NeetCode 150. Switching to another collection hides incompatible difficulty/topic details rather than reusing its counts.
- Sample week is 12–18/10/2026, Monday-start America/Chicago. Only 12/10 in sample recent history belongs to this week: weekly progress is 1/4; current streak of three days includes 10–12/10. Calendar is schematic, not a count source.
- Current prototype shows 12 weeks (84 cells). Dashed unrecorded history is distinct from recorded empty cells; application needs actual day labels/tooltips and a complete accessible list.
- All sample profile data is private in intention but has no backend persistence/access control in the HTML. Application must enforce ownership independently.
- Editing a preview value does not recompute sample totals/history. The preview confirmation discloses that metrics remain illustrative. Real profile/progress consistency is an implementation acceptance criterion.

## Mandatory Human Interface principles

| Principle | Status | Current evidence or limitation |
| --- | --- | --- |
| Purpose | PASSED | Resume leads; Profile edits and Progress details serve separate learner jobs |
| Agency | PASSED | Native cancel/Escape, editable optional goal and reversible preview status; no forced share/sign-in |
| Responsibility | PASSED | Synthetic banner, no persistence claim, private scope and unavailable grading are explicit |
| Familiarity | PASSED | Existing Satsunic brand/tokens; native web inputs/dialog/details/table |
| Flexibility | NOT_RUN | 390/768/1280 layouts exercised; full EN, 1440, 200% text, assistive technology and cross-browser checks remain |
| Simplicity | PASSED | Compact hierarchy, one resume action, topic detail disclosure and concise state messages |
| Craft | NOT_RUN | VI visual/state/label checks performed; complete implementation/localization/automated accessibility still absent |
| Delight | PASSED | Useful resume/review and calm copy without competition, shame or decorative motion |

## Platform fit and pattern checks

Web-native conventions and original Satsunic shapes/tokens are used; no Apple-only widgets or reference-site assets/copy/CSS. Platform fit passes for the demonstrated prototype.

| Pattern | Applicable | Result | Evidence |
| --- | --- | --- | --- |
| Writing/labels/controls | yes | PASSED for VI prototype | Accessible tree and form labels |
| Feedback/interruption | yes | PASSED for demonstrated preview | Specific page-session-only feedback; no surprise navigation |
| Alerts/consequential choice | limited | PASSED for preview | No production/destructive action; native cancel |
| Onboarding/help | yes | PASSED for preview | New learner/sign-in states; no fake activity |
| Permission/privacy/accounts | yes | NOT_RUN for implementation | Private copy is present; actual server model pending |
| Inclusion/accessibility/localization | yes | NOT_RUN | Keyboard/focus and narrow layouts checked; full matrix absent |

## Gate results

| Dimension | Status | Evidence/limitation |
| --- | --- | --- |
| Human Interface principles | NOT_RUN | Flexibility/Craft incomplete for required application matrix |
| Target-platform fit | PASSED | Web/native controls, source-aligned brand |
| Meaning matches demonstrated behavior | PASSED | Preview-only save, synthetic totals, no grading claim |
| Audience/business context | PASSED | Private learner journey from current requirements/source |
| Natural respectful tone | PASSED | VI labels/state messages reviewed in context |
| Concise without meaning loss | PASSED | Source/availability qualifiers retained where material |
| Actions/state coverage | NOT_RUN | Prototype states covered; actual request/conflict/retry paths pending |
| Data semantics/privacy | NOT_RUN | Definitions documented; server invariants and retention not implemented |
| Accessibility | NOT_RUN | Native labels/Escape/focus and list alternative checked; axe/screen reader not run |
| Localization/text expansion | NOT_RUN | VI only; EN/200% pending |
| Terminology consistency | PASSED | Self-report, reviewed and graded terms remain distinct |
| In-context verification | PASSED for prototype only | Actual browser/screenshots at 390/768/default 1280 |

## Verification evidence

- Files: `../evidence/profile-progress-v1-{desktop,profile,edit,mobile,mobile-dark,profile-mobile,tablet,preview}.jpg`.
- Seven demo states, profile apply, nonmatching search and native Escape/focus return exercised.
- At 390px and 768px, measured document width equals viewport; no page-level horizontal overflow in exercised default/closed-dialog views.
- HTML IDs/label references passed; script syntax passed. No automated accessibility, screen-reader, real backend/network, EN, 200%, physical-device or cross-browser claim.

## Decision

Product Language Gate: BLOCKED for application handoff. The prototype is reviewable design evidence; it cannot pass the unimplemented end-to-end contract. Required owner decision: approve SATSCODE-PROFILE-PROGRESS-v1 before protected edits. Complete full content/state/locale/behavior validation during implementation.
