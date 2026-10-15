# Product Content Review — roadmap recovery

Scope: `Projects.tsx` local roadmap failure boundary. Audience: VI/EN learners opening `/projects`; goal: understand a load failure, reload safely or continue to existing projects. Cross-platform web, existing Feedcode chrome/styles. No Apple-specific interface or HIG-compliance claim. Reviewer: root author, 2026-10-13; actual rendered context, not string-only review.

## Inventory and state agreement

| Location/state            | VI                       | EN                        | Behavior / evidence                                                                |
| ------------------------- | ------------------------ | ------------------------- | ---------------------------------------------------------------------------------- |
| Roadmap failure heading   | Chưa tải được AI Builder | Could not load AI Builder | Failure is caught locally; no unsupported claim about cause                        |
| Recovery instruction      | Thử tải lại trang.       | Try reloading the page.   | Full page reload is implemented, not a fake retry                                  |
| Recovery button           | Tải lại trang            | Reload page               | Native button/accessibility name matches; URL/query and local preferences retained |
| Pending, unchanged        | Đang tải AI Builder…     | Loading AI Builder…       | Suspense only while loading                                                        |
| Legacy catalog, unchanged | Dự án & bài thực hành    | Projects & labs           | Remains visible alongside the failure; original work flows untouched               |

No success, assessed progress, stored submission, certificate, notification, undo or durable roadmap save is promised. Reload resets session-only roadmap checks as already disclosed by the feature. This route contains catalog links rather than an unsaved submission form. `ProjectDetail` and all subsequent work code remain byte-identical to the prechange tail.

## State coverage

- Default and pending: existing full roadmap regression remains valid; 46 passes/2 intentional clipboard skips on three engines.
- Failure/recovery: 12 current VI/EN ×320/1280×three-engine cases; failed module, readable fallback, legacy title/footer present, no page overflow, reload and map recovery, query retained. Four further compiled-artifact checks pass with external requests blocked.
- Empty/filter/clipboard failure/history/keyboard: existing roadmap checks exercised in the full regression, with documented local Firestore WebKit stream errors separate from legacy data proof.
- Destructive, financial, unauthorized, stale remote data, server-save success: not introduced by this copy change. Backend correctness reviewed separately, not inferred from the messages.

## Eight principles

| Principle      | Result | Current evidence                                                                               |
| -------------- | ------ | ---------------------------------------------------------------------------------------------- |
| Purpose        | PASSED | Failure and one useful next action; old projects still accessible                              |
| Agency         | PASSED | User chooses reload or existing links; no automatic repeated requests                          |
| Responsibility | PASSED | No fabricated cause, stored work or production promise; no new data access                     |
| Familiarity    | PASSED | Plain VI/EN, native button, existing layout and chrome                                         |
| Flexibility    | PASSED | 320/1280, both languages, Chromium/Firefox/WebKit; native semantic control                     |
| Simplicity     | PASSED | Three short strings shown only on error; normal clean map unchanged                            |
| Craft          | PASSED | Accessible role/name, heading hierarchy, wrapping and recovery verified; legacy code unchanged |
| Delight        | PASSED | Failure does not remove the rest of the useful page; calm wording without blame                |

Platform fit: PASSED within desktop/browser emulation evidence. Existing global colors, typography, focus styles and native button behavior retained. No new motion or dependency. Physical mobile, native zoom and real VoiceOver/NVDA NOT_RUN; no full accessibility-compliance claim.

Data semantics: no displayed metrics, dates, currencies or DB meaning changed. Error does not mean “no projects”; the public catalog separately retains its loading/empty/error behavior. Self-check remains session-only and distinct from server-reviewed project evidence.

Evidence: `browser-results.json`, `recovery-results.json`, `compiled-browser-results.json`, `preservation.json`, `screenshots/recovery-vi-320.png` (visually inspected) and other locale/width recovery screenshots. Test selection and intentional skips are in the review report.

Decision: Product Language Gate PASSED for this scoped recovery change. Full production release remains BLOCKED by unrelated outstanding integration/data-contract/provider/restore evidence; those cannot be fixed by copy.
