# Product Content Review — design proxy only

## Scope

- Surface: Feedcode loading design preview and proposed shared loader; actual app strings unchanged.
- Files: `docs/design/feedcode-loading-v1.html`, `docs/plans/feedcode-loading-v1.md`.
- Audience: people learning/programming and staff using Studio; primary task is to understand a wait and keep control of their work.
- Outcome: review one loading language for the existing web product.
- Locale/platform: VI/EN, responsive web, semantic native buttons/checkbox, progress/status roles; Apple human-centered principles are a quality reference, not a claim of Apple-platform HIG compliance.
- Reviewer/date: primary agent, 2026-10-14; source and rendered proxy evidence.

## Context and evidence

Verified: current Shell/nested Suspense, published reader, Studio ResourceState,
Run/Submit pending/unknown and editor textarea recovery exist in inspected source.
The preview embeds the actual local app; its controls simulate status without
calling save, Run/Submit or provider APIs. Current application integration is
NOT_RUN. Future full coverage remains conditional on current owner handoffs.

Assumption: a quiet top bar for required page work and inline bars for local
work give the requested consistent loading design without changing task semantics.
No new percent, ETA, durable-success or timeout promise. Unknown progress stays
indeterminate. The preview's deliberate timer-based examples are labeled simulation.

## Complete content inventory

The following25 VI/EN keys are generated from the current proxy into
`content-inventory.json`; original text stays in the prototype source.

| Key         | Vietnamese                                                                                                              | English                                                                                                             | Job/state                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| title       | Một nhịp tải, xuyên suốt.                                                                                               | One loading rhythm. Everywhere.                                                                                     | Preview control or context label |
| note        | Mô phỏng trên website hiện có. Thanh trên cùng cho tải trang; thanh trong khu vực thao tác cho dữ liệu, lưu và chạy mã. | Preview on the existing website. The top bar is for page loads; inline bars are for data, saves and code execution. | Preview control or context label |
| route       | Tải trang                                                                                                               | Page load                                                                                                           | Preview control or context label |
| fast        | Tải nhanh                                                                                                               | Fast load                                                                                                           | Preview control or context label |
| long        | Chờ lâu                                                                                                                 | Long wait                                                                                                           | Preview control or context label |
| overlap     | Tải nối tiếp                                                                                                            | Two loads                                                                                                           | Preview control or context label |
| finish      | Hoàn tất                                                                                                                | Finish                                                                                                              | Preview control or context label |
| fail        | Lỗi                                                                                                                     | Error                                                                                                               | Preview control or context label |
| reduced     | Giảm chuyển động                                                                                                        | Reduced motion                                                                                                      | Preview control or context label |
| idle        | Chọn trạng thái để xem thanh trên cùng.                                                                                 | Choose a state to preview the top bar.                                                                              | Pending/terminal simulation only |
| loading     | Đang tải trang…                                                                                                         | Loading page…                                                                                                       | Pending/terminal simulation only |
| waiting     | Vẫn đang tải trang…                                                                                                     | Still loading the page…                                                                                             | Pending/terminal simulation only |
| done        | Mô phỏng tải đã kết thúc.                                                                                               | Load simulation finished.                                                                                           | Pending/terminal simulation only |
| quick       | Tải nhanh: thanh không nháy.                                                                                            | Fast load: the bar does not flash.                                                                                  | Pending/terminal simulation only |
| error       | Mô phỏng lỗi: thanh dừng, thông báo lỗi nằm tại nơi phát sinh.                                                          | Error simulation: the bar stops; the error stays where it occurred.                                                 | Pending/terminal simulation only |
| titleLight  | Nội dung                                                                                                                | Content                                                                                                             | Preview control or context label |
| copyLight   | Đang tải nội dung…                                                                                                      | Loading content…                                                                                                    | Pending/terminal simulation only |
| copy        | Đã gửi yêu cầu. Đang chờ kết quả.                                                                                       | Request sent. Waiting for the result.                                                                               | Pending/terminal simulation only |
| collapse    | Thu gọn bản xem trước                                                                                                   | Collapse preview                                                                                                    | Preview control or context label |
| restore     | Xem thiết kế loading                                                                                                    | Preview loading design                                                                                              | Preview control or context label |
| locale      | Xem bản tiếng Anh                                                                                                       | View Vietnamese version                                                                                             | Preview control or context label |
| controls    | Mô phỏng trạng thái tải                                                                                                 | Simulate loading states                                                                                             | Preview control or context label |
| darkSample  | Mẫu tải trong khu vực thao tác, nền tối                                                                                 | Inline loading sample, dark theme                                                                                   | Preview control or context label |
| lightSample | Mẫu tải dữ liệu, nền sáng                                                                                               | Data loading sample, light theme                                                                                    | Preview control or context label |
| frame       | Website Feedcode hiện có                                                                                                | Existing Feedcode website                                                                                           | Preview control or context label |

Additional static strings: `Feedcode / Design preview` identifies the artifact;
`Run / Submit` retains existing programming action names; `EN`/`VI` identify the
locale switch and have complete localized accessible names. `×` has localized
Collapse preview naming; `↗` is decorative/aria-hidden. Document title
`Feedcode — duyệt loading bar` names the review tab; not a product-state claim.
Existing iframe content, brand/navigation and account/control strings are
unchanged and outside the proxy localization switch.

## State coverage

| State                         | Applicable/result             | Content/evidence                                                                                              |
| ----------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Default, hover, focus, action | PASSED proxy                  | Native controls,44px targets, focus ring; keyboard Enter opens and restores focus                             |
| Loading/pending               | PASSED proxy                  | Named progress role; loading/loading content/pending Run message; no valued percentage                        |
| Fast load                     | PASSED proxy                  | 70ms simulation ends hidden;160ms reveal suppression source verified, no frame-timing measurement             |
| Success                       | PASSED proxy                  | Says simulation finished; no save/accepted-result claim                                                       |
| Error/recovery                | PASSED proxy                  | Error simulation clears indicator; actual app errors/retry stay authoritative                                 |
| Offline/stale/unknown/partial | NOT_APPLICABLE rendered proxy | No real request/data; plan preserves existing messages and unknown reconciliation, actual integration NOT_RUN |
| Empty/no-result/zero          | NOT_APPLICABLE                | No displayed dataset changed; local empty-state contract retained                                             |
| Unauthorized/forbidden        | NOT_APPLICABLE                | No access decision or auth action changed                                                                     |
| Confirmation/destructive      | NOT_APPLICABLE                | No destructive action, confirmation or persistence                                                            |

## Data semantics

This indicator means unresolved work, not measured progress. No percent/unit,
range, elapsed-time metric, freshness, aggregation or ETA is shown. No source
IDs, account data, provider payload or durable outcome is captured by the proxy.
`Request sent. Waiting for the result.` is copied from the verified execution
pending state and explicitly shown as a sample. Error/unknown never becomes success.

## Mandatory Human Interface principles

| Principle      | Status | Current proxy evidence                                                                                  |
| -------------- | ------ | ------------------------------------------------------------------------------------------------------- |
| Purpose        | PASSED | Status stays near work; proposed page bar is3px and task controls remain visible                        |
| Agency         | PASSED | Native controls, Finish/Error/collapse, keyboard reopen, no input-blocking overlay from the bar         |
| Responsibility | PASSED | Preview labeled simulation, no fake percent/ETA or execution/save promise                               |
| Familiarity    | PASSED | Web progress/status patterns and existing Run/Submit terminology                                        |
| Flexibility    | PASSED | VI/EN,390px and320px, tablet768px,200% proxy text, static reduced-motion control                        |
| Simplicity     | PASSED | One shared top/inline visual, existing contextual messages carry meaning                                |
| Craft          | PASSED | Complete25-key locale inventory, dark/light token matching, focus restoration and visible error example |
| Delight        | PASSED | Quiet feedback without waiting solely to finish an animation; long waits become static                  |

## Platform fit and pattern checks

Responsive web conventions and Feedcode tokens are authoritative. No Apple-only
control, asset, composition or copy is introduced. Labels/feedback/keyboard/native
checkboxes pass for the proxy. Alerts, onboarding, permission and privacy choices
are NOT_APPLICABLE because they remain unchanged. Inclusion/localization passes
within the exercised proxy, not as complete WCAG or assistive-technology certification.

## Gate results

| Dimension                              | Status       | Evidence                                                                              |
| -------------------------------------- | ------------ | ------------------------------------------------------------------------------------- |
| All eight principles                   | PASSED       | Individual mapping above                                                              |
| Target-platform fit                    | PASSED       | Web semantics and current Feedcode design                                             |
| Meaning, audience and business context | PASSED       | Simulation labels + actual pending source; no unsupported product promise             |
| Natural respectful tone and brevity    | PASSED       | Complete VI/EN states, no blame, filler or fabricated success                         |
| Actions/state coverage                 | PASSED       | Applicable proxy states exercised; other actual states explicitly outside proxy       |
| Data/privacy                           | PASSED       | Indeterminate semantics; no write/interception/storage added                          |
| Accessibility                          | PASSED proxy | AX progress/status names, reduced-motion control, keyboard focus, nonblocking top bar |
| Localization/text expansion            | PASSED proxy | VI/EN,390px/320px,200% text with vertical scrolling and no horizontal overflow        |
| Terminology                            | PASSED       | Run/Submit and current Loading content copy preserved                                 |
| In-context verification                | PASSED proxy | Actual local app iframe + saved desktop/mobile/text200 screenshots                    |

Verification:12 bounded observations in `checks.json`. Native IAB AX evidence
and keyboard Enter are exercised. A real screen reader, physical hardware,
OS reduced-motion emulation, Firefox/WebKit integration and every application
loading branch remain NOT_RUN. Do not use this review as their certificate.

## Decision

Product Language Gate: PASSED for the disclosed design proxy. Application
implementation gate: NOT_RUN, requiring approval and current in-context checks
when integrated. Remaining owner decision: approve FEEDCODE-LOADING-001v1.
