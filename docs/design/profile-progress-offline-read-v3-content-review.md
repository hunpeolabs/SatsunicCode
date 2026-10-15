# Product Content Review — Profile/My Progress offline v3

## Scope

- Surface: web Account Saved/Submissions, with retained Profile/My Progress and account navigation.
- Files: Account.tsx two-line server-read delta and progress.spec.ts two real-SDK cases plus settled-animation assertions. No displayed string was changed.
- Audience/job: learners checking their own saved problems and stored submissions; distinguish unavailable data from a confirmed empty list.
- EN/VI; web browser conventions, semantic HTML and current Feedcode design. Apple-derived principles are a human-centered reference checked in the skill on 2026-08-20; no native Apple HIG conformance or Apple asset/expression claim.
- Reviewer: root, 2026-10-13. Independent final decision is recorded separately.

## Context And Evidence

Verified: getDocsFromServer rejects a server-unconfirmed query; existing role=alert instructs connection check and native reload. Actual localhost Firestore transport is aborted, then restored; native document reload returns the seeded owner record in all three engines. A new owner receives a server-confirmed empty list and zero loaded count, without the preceding owner's row. These are real Firebase SDK/demo data flows; stored-row fixtures without verdict display No graded result.

Assumption: an online owner query returning no records means no matching stored records at the query snapshot; it does not establish lifetime activity or future absence. Unknowns: cloud learner persistence/App Check, physical-device frame rates and native screen-reader acceptance remain unverified. Historical human-mediated Google Auth proof concerns the older hosted release, not this new learner candidate.

## Content Inventory

The companion JSON inventories all eight affected existing states and both locales. Current/proposed wording is identical. Account.tsx lines82/223–374 bind the displayed meaning to query/state behavior.

| State/location | Current and retained content | User job/behavior evidence |
| --- | --- | --- |
| Loading | Loading… / Đang tải… | Wait for authoritative query, not an early empty state. |
| Offline/error | Your data could not be loaded. Check your connection and reload the page. / Chưa tải được dữ liệu. Kiểm tra kết nối và thử tải lại trang. | Existing inline alert; actual native reload recovery, no error-state Refresh control promised. |
| Confirmed empty saved | You have no saved problems yet. / Bạn chưa lưu bài nào. | Actual fresh owner's confirmed query, not unknown/offline. |
| Confirmed empty submissions | You have no stored submissions yet. / Bạn chưa có bài nộp được lưu. | Stored-record absence, not a graded/solved claim. |
| Loaded count | {N} items loaded / {N} mục đã tải | Number of confirmed loaded rows, not a total or solved count. Existing English plural wording retained. |
| Next-page error | The next page could not be loaded. Retry to keep your current items. / Chưa tải được trang tiếp theo. Thử lại để giữ các mục đang xem. | Existing append catch preserves rows/cursor and Load more; source reviewed, existing pagination remains tested. |
| Ready controls | Refresh list / Load more; Làm mới danh sách / Tải thêm | Existing ready-state actions only. |
| Ungraded stored row | No graded result / Chưa có kết quả chấm | Fixture has no verdict; no execution/ACCEPTED certification. |

## State Coverage And Data Semantics

Default/action, loading, confirmed empty, success, error/recovery, offline/stale and partial are applicable and covered by the inventory/source and current63 matrix. Guest/unauthorized states retain the centered sign-in card, Google action and default-closed learner boundary; backend/API/Rules proof is retained only with matching source hashes. No new destructive action/confirmation applies. Existing native reload consequences for unsaved profile edits are disclosed by the unchanged capacity warning and covered in the current matrix.

Source of truth: current owner's server query; UID/generation fences and identity-keyed remount are preserved. Fifty loaded rows plus a51st lookahead, ordering, cursor and filter-on-loaded-items semantics are unchanged. Offline/unknown cannot become zero. Previously confirmed rows remain available on append failure, with explicit page error. No metric unit, timezone, schema, grade, public visibility or privacy boundary changes.

## Mandatory Human Interface Principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Offline alert replaces false empty/zero; both lists recover real records. |
| Agency | PASSED | Existing reload instruction works; ready controls, keyboard, focus and history remain usable. No fictional error-state retry button. |
| Responsibility | PASSED | Unknown differs from zero; no solved/grade inflation; own-user fences/private noindex retained. |
| Familiarity | PASSED | Existing web links, labels, native reload, inline alert and official Google mark. |
| Flexibility | PASSED | EN/VI light/dark390px offline/ready cases; current63 includes narrow/wide/tablet/200%text, keyboard and reduced motion. |
| Simplicity | PASSED | No new wording/control; concise existing connection/reload message and centered guest card. |
| Craft | PASSED | Full axe checks after actual150ms finite entrance and opacity1 assertion; no exemption, disabled motion or threshold reduction. Current captures inspected. |
| Delight | PASSED | Stable shared tabs, lightweight150ms fade, interruption/history and reduced-motion behavior retained; no added modal/interruption. |

## Platform Fit And Pattern Checks

Target is web: semantic navigation/labels/status/alert, keyboard focus, native history/reload and responsive layouts. Existing Feedcode tokens and official Google image are preserved; no Apple-only composition, terminology or control is imported. Writing/labels, feedback, account/privacy, onboarding and inclusion/localization patterns pass in current context. No new consequential/destructive prompt or permissions request. EN/VI supported; RTL is not a supported locale. Native screen reader/physical device verification is NOT_VERIFIED, not an automated pass claim.

## Gate Results

| Dimension | Status | Evidence |
| --- | --- | --- |
| Human Interface principles | PASSED | All eight above, actual source and current rendered flows. |
| Target-platform fit | PASSED | Web semantics/navigation and existing design system. |
| Meaning matches behavior | PASSED | Real-SDK offline, reload, fresh-owner empty; no unknown→zero. |
| Audience/business context | PASSED | Private learner lists; stored rows distinct from graded outcomes. |
| Natural, respectful tone | PASSED | Existing calm EN/VI message, no blame or invented cause. |
| Concise without meaning loss | PASSED | No extra text; actionable connection/reload instruction. |
| Actions/state coverage | PASSED | States/controls mapped above; error Refresh not invented. |
| Data semantics/privacy | PASSED | Confirmed loaded rows, owner fences, unchanged private boundary. |
| Accessibility | PASSED | Current63 keyboard/axe/focus; new offline/ready checks in all three engines. |
| Localization/text expansion | PASSED | EN/VI/light/dark/mobile and current200% captures/assertions. |
| Terminology consistency | PASSED | Existing Saved/Submissions/loaded/graded terms preserved. |
| In-context verification | PASSED | Current guest EN/light and saved VI/dark offline captures inspected, plus current matrix/captures. |

## Verification And Decision

Current focused6/6 PASS51.584s and full63/63 PASS266.245s; one worker, retries0/skips0/flaky0. New offline4 captures are final WebKit outputs after all engines; regression26 outputs have explicit provenance. Root inspected current centered guest Google card and VI/dark saved offline surface at390px. Automation verifies roles/labels/keyboard; no native assistive-technology certification.

The earlier60/63 matrix is preserved: three ready-state axe captures occurred during the150ms ancestor fade. The fixture now waits actual animation.finished and asserts opacity1 before unchanged axe. No application CSS or contrast threshold was changed. Static light token contrast is about5.54:1; the current settled screen passes axe.

Product Language Gate: PASSED within this local scope. Independent final review and production readiness are separate gates. Production remains NOT_READY; no deployment/activation/live learner write.
