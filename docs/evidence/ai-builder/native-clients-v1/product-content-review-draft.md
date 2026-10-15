# Product content review · Native lab corrections

Surface: downloaded skill/workshop instructions and the standalone Mini Helpdesk capstone. Feedcode's roadmap, navigation, phases, old projects and lesson layout are unchanged. Audience: people learning safe agent-assisted development. Platform: modern web browsers and local CLI, Vietnamese/English; no Apple-platform HIG compliance claim.

Inventory: the two identical skill bodies now allow simple file-reading commands while prohibiting edits, tests and application execution. Workshop README adds two paragraphs explaining hook trust and non-blocking hook failures. Capstone adds four paired keys: `savedRefreshFailed`, `refresh`, `checkingSession`, `sessionChanged`; a persistent refresh button; one safe API error label; and four short README paragraphs explaining observed recovery/account/backup semantics. Static file text is supplemented by actual native skill reads and rendered browser states, never accepted alone.

Behavior: POST commit and receipt confirmation are durable outcomes; list refresh is a separate read. Account identity comes from the server session; the page-owner header only rejects stale intent. Draft/request remain associated with their original account on mismatch. Startup is busy until session discovery ends, bounded by eight seconds. A timeout is unknown, not a failed commit. Backup metadata comes from the produced file. Current test readback and screenshots are still being completed after the newest fixes.

| Principle | Current evidence | Status |
| --- | --- | --- |
| Purpose | Saved outcome and refresh recovery have separate, concrete wording | PASSED |
| Agency | Refresh action and original-account sign-in keep recovery under the learner's control | PASSED |
| Responsibility | Synthetic credentials, paid-client allowance, trust, timeout/unknown and non-production limits are explicit | PASSED |
| Familiarity | Existing ticket/account vocabulary and native CLI file-reading tools are retained | PASSED |
| Flexibility | VI/EN, desktop/mobile and three engines; native-client permissions remain separate | PENDING_FINAL_PROOF |
| Simplicity | Four short labels/messages in the capstone; no new roadmap explanation panels | PASSED |
| Craft | Actual browser default/error/recovery/account states, axe checks and native skill reads; latest proof pending | PENDING_FINAL_PROOF |
| Delight | Recovery preserves work and prevents an unintended account write; no forced interruption or decoration | PASSED |

States: default action, busy/disabled, saved with refresh failure, unknown submission, session mismatch, same-account recovery, empty list and stale evidence. Initial page locale is Vietnamese; English is selected after initialization, so an English initial-loading presentation is not claimed. The new API label is safe English fallback data; the app maps its code to localized copy. No metric is turned into a zero or a completion claim from missing data.

Evidence so far: a01-final-review.json, core-node22.json, regression-after.json (36 passes), rendered screenshots for VI 320 and EN 1280, receipt-before.log, capstone-node22.log. The later shared-server batch had three failures and is not represented as green; isolated per-case source/DB tests are pending. Native assistive-technology and learner comprehension studies are NOT_RUN. Product Language Gate: **BLOCKED pending current final in-context proof**, not a final approval.
