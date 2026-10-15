# Product Content Review — Studio QA follow-up

Date: 2026-10-10. Scope: approved phase2 corrective QA, responsive Vietnamese/English web. Audience: content staff and learners. Task: retain edits during recovery and make the outcome of a confirmed save clear. Existing brand, native browser controls, shared form and recovery components remain authoritative. Apple platform contract: not applicable; web conventions apply. Baseline inventory/review is `studio-phase2-content-inventory.csv` and `studio-phase2-product-content-review.md`; the following table inventories every new displayed string in this correction.

| Location | State | Vietnamese | English | Meaning and source |
| --- | --- | --- | --- | --- |
| components/useUnsaved.ts | Dirty form, before language change | Phần đang sửa chưa được lưu. Đổi ngôn ngữ? | Your edits have not been saved. Change language? | Cancel stops the locale event; accept permits locale change and possible form unmount. One confirmation covers the page, including a selected upload file/rights or pending upload even when other inputs are clean. |
| StudioEditor.tsx | Mutation confirmed, subsequent detail read failed | Thay đổi đã được lưu nhưng chưa tải lại được. Xem bản mới để tiếp tục. | Changes were saved, but the view could not refresh. Compare latest to continue. | Server mutation has returned successfully. Compare latest reads current detail; new writes remain disabled until reconciliation. |

No new metric, permission, promise, field, data unit or status was introduced. Existing labels used for recovery are “Kiểm tra lại”, “Xem bản mới”, “Dùng bản đã lưu” and their existing English pairs. Input locking changes behavior without changing labels. Saved/Unsaved labels compare against acknowledged canonical input after a confirmed save; further edits become unsaved again even before the current detail is reloaded. Confirmed persistence and unknown outcomes remain distinct. Self-marked learner progress does not become reviewed attainment.

| State | Coverage and current evidence |
| --- | --- |
| Default/action | Shared controls and named actions preserved; mobile test traverses all 13 destinations. |
| Loading/pending/disabled | Upload reads lock before reading bytes; upload/submission interlock; import source/file/steps and learner checkboxes lock for pending or uncertain requests. |
| Empty/no result/zero | Existing ResourceState/empty copy retained; no new empty or numeric state. |
| Success | Success is shown after callable acknowledgement; failed detail refresh does not offer a mutation replay. |
| Error/recovery | Existing retry reuses exact pending payload and callback. Editor compare resolves stale detail. |
| Offline/stale/partial | Local E2E aborts before a write and after a real server commit; Firestore revision, receipt and audit readback distinguish outcomes. |
| Unauthorized/forbidden | Existing capability/member/owner checks and private rules unchanged; integration and rules rerun. |
| Confirmation/destructive | Language Cancel retains locale and draft on original slug route; Confirm explicitly allows leaving the draft. No destructive operation added. |

| Principle | Result | In-context evidence |
| --- | --- | --- |
| Purpose | PASSED | Messages directly explain unsaved edits or saved-but-unrefreshed content. |
| Agency | PASSED | Cancel preserves draft; explicit consent permits locale change; compare provides a deliberate recovery choice. |
| Responsibility | PASSED | No false success for unknown results; no additional grant or exposure; receipts verified against emulator DB. |
| Familiarity | PASSED | Existing native confirmation, buttons, fieldsets, stepper and shared retry components. |
| Flexibility | PASSED | 360/390 mobile and 1280 desktop navigation; VI/EN and light/dark axe matrix; keyboard Tab/Shift+Tab. |
| Simplicity | PASSED | One page-level language prompt; short state-specific wording and direct recovery action. |
| Craft | PASSED | One pending intent, disabled conflicting controls, single durable mutation on retry, semantic table headings and current in-context axe checks. |
| Delight | PASSED | Edits are protected before locale unmount and retained across history pagination; no filler or blame. |

Platform fit, behavior agreement, audience/context, natural tone, brevity, terminology, state coverage, data privacy and localization: PASSED within the executed scope. Existing concise VI/EN terms are reused. Feedback and consequential choices are explicit; no onboarding or account permission text changed. Native dialog labels follow browser/platform locale. No Apple-only assets or interaction conventions introduced. RTL is not a supported locale in this task.

Verification: `tests/e2e/studio-hardening.spec.ts`, named current Playwright cases and their report in `studio-phase2-qa-completion.md`; actual CUA mobile screenshot `/private/tmp/studio-qa-mobile-nav.jpg`; Playwright mobile screenshot `/private/tmp/studio-qa-mobile-playwright.png`; confirmed-save recovery screenshot `/private/tmp/studio-qa-editor-recovery.png`. Current results: 13/13 Studio E2E and 2/2 regression E2E passed, including canonical Saved/Unsaved state and editor uncertain-response field locking. Automated axe covers WCAG A/AA tags for 2.0/2.1 with no rule exclusions. It does not establish full accessibility compliance. VoiceOver/NVDA, every browser, OS text scaling and every data-dependent form combination are NOT_RUN. Browser CDP stalled on a native confirmation; user-authorized isolated Playwright provides dialog and network evidence instead.

Decision: **PASSED** in fresh independent cycle5, including all eight principles and current in-context evidence. Source-bound decision: `studio-phase2-qa-final-review.json`. No owner decision required for the current corrections. Production readiness remains separate.
