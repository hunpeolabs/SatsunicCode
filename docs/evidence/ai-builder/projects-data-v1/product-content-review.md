# Product Content Review

## Scope
Public Projects/labs lists and shared catalog retry. Audience: learners opening projects or recovering a failed read. Web React19; Vietnamese/English, 1280px/320px. Native buttons/headings/status; Apple platform conformity not applicable. Reviewer: Codex, 2026-10-13.

## Context and evidence
Verified: bounded Firestore query and publication parser unchanged. Four live provider SDK reads denied; local shared service500. Positive data is explicitly synthetic in dedicated Firestore18084, not production data. Browser plugin absent; regular Playwright used per frontend-testing-debugging skill. Screenshots and browser-results.json are current. Actual public row count unknown, never shown as zero after error.

## Inventory
| State | VI | EN | Meaning |
|---|---|---|---|
| Initial pending | Đang tải danh sách… | Loading list… | Server read in flight |
| Retry pending | Đang tải… | Loading… | Existing Retry button disabled during request |
| Project empty | Chưa có dự án được đăng. | No projects published yet. | Successful zero-result query only |
| Lab empty | Chưa có bài thực hành được đăng. | No labs published yet. | Successful zero-result query only |
| Denied | Danh sách hiện chưa truy cập được. | This list is currently unavailable. | Server denies read; no false connectivity promise |
| Other failure | Chưa tải được danh sách. | Could not load this list. | Preserved generic failure |
| Recovery | Thử lại | Retry | Reissue failed initial page or failed next page |

## States and semantics
Default/success: validated publications and original locale links. Pending: stays present, no disappearing embedded category. Empty: server success only; invalid/unknown/denied never empty. Partial/invalid: original invalid warning preserved; pagination error retains old rows. Offline/timeout: bounded12s rejection with retry. Authorization: truthful unavailability; no login promise, no weaker permission. Destructive/confirmation not applicable. No metric/currency/timezone or changed persistent data. Production availability remains unverified/blocked.

## Principles
| Principle | Status | Current evidence |
|---|---|---|
| Purpose | PASSED | Specific project/lab states render with existing headings |
| Agency | PASSED | Keyboard Retry -> actual Firestore result; separate feed controls |
| Responsibility | PASSED | Permission error does not become empty; fixture proof labeled |
| Familiarity | PASSED | Native web controls and short VI/EN terms |
| Flexibility | PASSED | 3 browser engines,2 locales,2 widths;12 scoped axe scans clean |
| Simplicity | PASSED | Single status and retry, no technical code in visible message |
| Craft | PASSED |33 browser tests plus4 final screenshot cases; no overflow |
| Delight | PASSED | Existing rows retained across failed next-page retry |

Rendered review: recovered-en-1280-chromium.png, empty-vi-320.png, recovered-vi-320-chromium.png. Existing card spacing/theme preserved. Browser tests check actual rows, href locales, keyboard activation, fresh/empty/error/recovery/stale-locale paths. New strings have no punctuation concatenation or hidden permanence. Screen reader live announcement delivery not manually tested; role=status retained and axe checked. Gate PASSED for scoped content; overall real-data recovery BLOCKED.
