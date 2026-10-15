# Product content review — project history paging

Scope: `OwnProject` in Projects.tsx and shared `Pager` in Management.tsx. Learners browse their submission history while preserving an unfinished project form. Local web, Vietnamese/English; native HTML buttons, existing Studio components. Root review, 2026-10-10. Human-interface reference: repository write-product-content principles; Apple-platform expression is not used.

Verified behavior: current request identity includes project, cursor, reload and locale. Only a successful current read unlocks paging. Stale effect results are discarded. Draft selections remain independent of history reads. Existing authenticated callable is the source of truth. A held real emulator response reproduced enabled paging before the correction; the same rendered WebKit regression passed after correction. No invented history, pagination counts, or backend outcomes.

## Inventory and state coverage

| State | Content/control | Evidence and meaning |
| --- | --- | --- |
| Default/action | Trang trước / Previous page; Trang sau / Next page | Existing labels preserved; unavailable directions remain disabled. |
| Loading/pending | Đang tải… / Loading…; both paging buttons disabled; aria-busy | Existing ResourceState wording reused. Request completion, not elapsed time, unlocks controls. WebKit held-response trace and assertions. |
| Success | Existing submission and review entries | Next/Previous controls derive from completed cursor and navigation stack. Existing milestone assertion preserved. |
| Empty/not started | Existing start-project state | No history data invented; no change to null handling. |
| Error/recovery | Existing localized error and Thử lại / Retry | Failed history read leaves paging locked; Retry increments request identity and success unlocks it. No write replay. |
| Offline/stale/partial | Existing error/retry; prior history retained while pending | Old content is accompanied by loading status; paging cannot use a stale cursor. Offline write and lost-response cases remain in full suite. |
| Unauthorized/forbidden | Existing authenticated callable error | No permissions, grants or data boundary changes. |
| Confirmation/destructive | Not applicable to read-only paging | Existing draft discard protection unchanged. |

Data semantics: timestamps/status/review criteria and server cursor remain unchanged. Missing history is not represented as zero or a successful read. No metric, currency, aggregation or privacy change. Other Pager callers omit the new optional prop and retain previous behavior.

## Human Interface principles

| Principle | Status | In-context evidence |
| --- | --- | --- |
| Purpose | PASSED | Paging stays focused on submission history; no added instructions or secondary actions. |
| Agency | PASSED | Unsaved milestone selection remains checked after Next/Previous; temporary native disabled state prevents overlapping reads. |
| Responsibility | PASSED | Loading status is announced; failed read uses existing error/retry instead of suggesting completion. |
| Familiarity | PASSED | Native buttons, existing paging labels and shared loading component. |
| Flexibility | PASSED | Existing VI/EN labels and keyboard-operable controls; no mouse-only replacement. |
| Simplicity | PASSED | One request-bound pending flag; no new dialog or redundant text. |
| Craft | PASSED | Both directions disable together and only current success unlocks them; request cleanup rejects stale responses. |
| Delight | PASSED | Draft preserved during paging, preventing re-entry; compact existing layout and no distracting animation. |

Platform fit: PASSED for web semantics and reused Studio design. Loading uses role=status, controls use native disabled and aria-busy. Alert/retry remains an error-only interruption. Onboarding, permissions, accounts, destructive confirmation, and RTL are outside this delta. No new vocabulary or permission prompt. Existing labels are concise and localized. Full suite verifies VI/EN, light/dark, mobile layout, keyboard and axe; that result is recorded separately in current checks, not assumed here. Real Safari/device testing, OS text scaling and VoiceOver speech/captions/rotor remain NOT_VERIFIED or NOT_RUN as recorded in completion report. Automated axe does not establish screen-reader acceptance.

Gate dimensions: meaning/behavior, audience/context, natural tone, concision, actions/states, data/privacy, terminology, target-platform fit and eight principles PASSED on source plus rendered held-response regression. Accessibility/localization regression depends on final30 evidence. No changed strings; reused pairs are inventoried above. Residual risk: retained old history during pending is intentional, accompanied by loading status and disabled paging. VoiceOver acceptance remains unverified.

Product Language Gate: **PASSED** after final30/30 and independent eight-principle review; decision in studio-phase2-timeout-final-review.json.
