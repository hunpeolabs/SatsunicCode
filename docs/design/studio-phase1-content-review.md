# Product Content Review — Studio phase 1

## Scope

Audience: staff writing, reviewing and publishing lessons, coding problems and roadmaps; learners reading published material. VI/EN responsive web. Source: apps/web/src/studio/*, App route/error surfaces, AccountMenu entry and shared domain validation. Inventory: studio-phase1-content-inventory.json, conservative literal superset with file hashes/lines; technical IDs and source literals are included for traceability but are not displayed copy. Static brand, step numbers, type/status mapping, dates, chart values and interpolated version labels also reviewed in context. Review date 2026-10-10. Web conventions apply; Apple HIG human-centered principles used as a quality reference, no Apple platform control or expression copied.

## Facts, assumptions, unknowns

Verified: save/review/publish/restore persist through Firebase callables; preview/public use one ContentView; readonly catalog preserves attribution; author cannot self-review/publish; charts are scoped database projections. Synthetic local data only. Assumption: staff know their assigned track slug; hint gives examples. Production attestation/deployment not verified. No usability study or screen-reader session was performed; accessibility evidence is DOM names/roles, native controls, keyboard, focus and visible feedback, not a certification.

## Content inventory and behavior

All new copy is recorded in the literal inventory. The table below groups its purpose and state; it does not replace the full inventory.

| Location | State/content | User job | Behavior evidence |
| --- | --- | --- | --- |
| Shell | Tổng quan, Nội dung, Thư viện hiện có, Duyệt & xuất bản, Nhật ký; login/retry/home | Choose work and recover access | Authorized sidebar; anonymous gate; auth-failed SSR tests |
| Library | Bài học/Đề lập trình/Roadmap, search title/type/pages | Find or create content | 20-row server pages; prefix hint; no result and pending states |
| Catalog | Read-only/source labels, original title/source link | Inspect current source without mistaking it for authored material | 453 metadata records; mobile EN source rows and no-match browser state |
| Details | Tên nội dung, Đường dẫn, Hướng học, Ngôn ngữ nội dung, Mục tiêu học tập, Nguồn & quyền sử dụng | Set stable identity and purpose | Actual roadmap form; identity locked after publish |
| Content | Nội dung, paragraph hint | Write readable material | Shared text renderer; saved content/public equality |
| Challenge structure | Ví dụ, Ràng buộc, Mã khởi đầu; input/output/explanation/language | Make a usable problem statement | Real challenge browser publication; no execution promise |
| Roadmap structure | Tên bước học, Mục tiêu của bước, Cần học trước, Bước tùy chọn, linked content | Build ordered learning steps | Two-node actual roadmap with prerequisite, persisted/public |
| Validation | Nhập tên nội dung; source/outcome/body/structure errors | Correct the specific field | Next blocked on missing details; inline errors; focus moved to title |
| Save/recovery | Đã lưu, Chưa lưu thay đổi, uncertain retry, stale comparison | Understand durable state and preserve edits | Server readback, receipt/revision integration, dirty Back cancelled in browser |
| Review | Gửi duyệt, Lý do yêu cầu sửa, Duyệt nội dung, Xuất bản | Make separate review decisions | Separate author/reviewer/publisher UI and integration |
| History | Xem bản này, Tạo nháp phục hồi, older versions, public link | Reuse a previous published version safely | Actual restore revision 5→6 draft; immutable public revision 5 remains |
| Overview | scoped totals, publication/day UTC, status labels, flow, updated time | Understand workload and publication activity | Actual DB chart and data table; >500 unknown integration |
| Reader | learning outcome, examples, steps, related links, source disclosure | Read the exact approved material | Same renderer preview/public; immutable dependency URLs |
| Route failure | Reload/Home | Recover without exposing a stack trace | Error element source and build |

## State coverage

| State | Result and evidence |
| --- | --- |
| Default/actions | PASSED: short nouns for destinations, verbs for actions; actual three content flows |
| Pending/disabled | PASSED: loading status, duplicate-action disabled, dirty status; browser + source |
| Empty/no result/zero | PASSED: catalog no-match browser; unpublished history; chart zero distinct from partial unavailable |
| Success | PASSED: only after callable/readback; actual save/submit/approve/publish/restore |
| Error/recovery | PASSED: mapped calm messages, retry/home, field focus; unit/integration and browser validation |
| Offline/stale/partial | PASSED within source/integration evidence: exact-request retry, edits retained, stale compare, unknown aggregates; network loss not manually injected |
| Forbidden | PASSED: no private resource details; grant enforcement and private SDK rules tests; signed-out mobile gate |
| Confirmation | PASSED: leaving unsaved edits asks whether to leave; Cancel preserves title. Restore is recoverable and labeled as creating a draft; no permanent deletion action exists |

## Data semantics

Source of truth: Firestore transactions. Totals scoped to current grant; no analytics/user-count claims. Draft/review/approved are exclusive editorial states; published overlaps when a live revision exists. Chart counts publication versions per UTC day over 7/30 days, table exposes exact values. Audit/history dates use vi-VN/en-US local formatting. Limits disclose unavailable data instead of zero. Source catalog not counted as authored content. Public preview labels and URLs use pinned versions; unpublished title changes do not rename a public picker entry. Private identity/grants/audit actor IDs are not in public snapshots.

## Human Interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Sidebar and five steps map directly to writing/review/publication tasks; chart answers workload/activity |
| Agency | PASSED | Draft save, free step navigation, explicit review/publish, Back cancellation and version restore; browser verified |
| Responsibility | PASSED | Source/right fields, honest self-practice status, separate permissions, scoped unknown totals; integration and rules |
| Familiarity | PASSED | Web buttons, labels, select/listbox, tables, details disclosure; familiar concise VI/EN verbs |
| Flexibility | PASSED | Mobile390 and desktop1280, keyboard Tab/Enter, VI/EN, light/dark, draft/step freedom and safe recovery |
| Simplicity | PASSED | Separate challenge structure tabs and five editor steps; no backend terminology in product forms |
| Craft | PASSED | Actual narrow/wide screenshots, inline label/error/focus association, selected/public titles consistent; removed inherited header gap |
| Delight | PASSED | Feedback confirms durable work, preview matches public, chart can expand to exact data; no decorative interruption |

## Platform fit and pattern checks

Cross-platform web: persistent labels, standard focus/keyboard controls, semantic nav/heading/table/list, role status/alert, SVG accessible name plus data table. Light surfaces/blue/navy match current SatsunicCode. No Apple-only patterns/assets. RTL is NOT_APPLICABLE to supported VI/EN. Destructive delete/financial consent is NOT_APPLICABLE. Onboarding is contextual field hints and read-only source explanation. No permissions are requested beyond current application sign-in. No animation added.

Writing/control labels, feedback, alerts, contextual help, privacy, inclusion/localization: PASSED within documented evidence. Natural wording reviewed across complete flows, including failure messages. No generic greeting, inflated promise, AI/process jargon or invented execution capability. Dynamic fields and source titles intentionally preserve authored language when UI language changes.

## Verification and decision

Rendered: actual app at127.0.0.1:5173; desktop1280×720 VI light/dark; mobile390×844 VI dark/EN dark, keyboard focus visible, no document horizontal overflow at390. Screenshots studio-phase1-overview.png, studio-phase1-overview-full.png, studio-phase1-mobile-dark.png. Tablet-specific screenshot NOT_RUN: viewport capability did not alter existing tab as requested; mobile and desktop are verified. Real lesson/challenge/roadmap flows covered. Automated:60 unit,18 callable integration,2 rules. Screen reader, axe and full Playwright suite NOT_RUN; do not infer certification. No production data/provider verification.

Gate dimensions — principles, platform fit, behavior meaning, audience/context, tone, brevity, states, data/privacy, accessibility under executed checks, localization/expansion under mobile layout, terminology, current in-context verification: PASSED. Product Language Gate: PASSED for approved local phase1 scope. Residual limitations above remain visible in completion report; no owner business fact was invented.
