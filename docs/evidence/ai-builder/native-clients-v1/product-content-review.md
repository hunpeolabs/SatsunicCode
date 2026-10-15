# Product content review · Final native lab corrections

Surface: downloaded skill/workshop instructions and the standalone Mini Helpdesk capstone. Feedcode's roadmap, navigation, phases, old projects and lesson layout are unchanged. Audience: people learning safe agent-assisted development. Platform: modern web browsers and local CLI, Vietnamese/English; no Apple-platform HIG compliance claim.

Inventory: the two identical skill bodies now allow simple file-reading commands while prohibiting edits, tests and application execution. Workshop README adds two paragraphs explaining hook trust and non-blocking hook failures. Capstone adds four paired keys: `savedRefreshFailed`, `refresh`, `checkingSession`, `sessionChanged`; a persistent refresh button; one safe API error label; and six short README paragraphs explaining observed recovery/account/backup semantics. Static file text is supplemented by actual native skill reads and rendered browser states, never accepted alone.

Behavior: POST commit and receipt confirmation are durable outcomes; list refresh is a separate read. Account identity comes from the server session; the page-owner header only rejects stale intent. Draft/request remain associated with their original account on mismatch. Startup is busy until session discovery ends, bounded by eight seconds. A timeout is unknown, not a failed commit. Backup metadata comes from the produced file. Current Node22 readback, 55 isolated browser passes and 6 legacy browser passes bind the corrected states.

| Principle | Current evidence | Status |
| --- | --- | --- |
| Purpose | Saved outcome and refresh recovery have separate, concrete wording | PASSED |
| Agency | Refresh action and original-account sign-in keep recovery under the learner's control | PASSED |
| Responsibility | Synthetic credentials, paid-client allowance, trust, timeout/unknown and non-production limits are explicit | PASSED |
| Familiarity | Existing ticket/account vocabulary and native CLI file-reading tools are retained | PASSED |
| Flexibility | VI/EN, desktop/mobile and three engines; native-client permissions remain separate | PASSED |
| Simplicity | Four short labels/messages in the capstone; no new roadmap explanation panels | PASSED |
| Craft | Actual browser default/error/recovery/account states, axe checks and native skill reads; current proof in regression-isolated-final.json and legacy-final.json | PASSED |
| Delight | Recovery preserves work and prevents an unintended account write; no forced interruption or decoration | PASSED |

States: default action, busy/disabled, saved with refresh failure, unknown submission, session mismatch, same-account recovery, empty list and stale evidence. Initial page locale is Vietnamese; English is selected after initialization, so an English initial-loading presentation is not claimed. The new API label is safe English fallback data; the app maps its code to localized copy. No metric is turned into a zero or a completion claim from missing data.

Evidence so far: a01-final-review.json, core-node22.json, regression-after.json (36 passes), current screenshots for VI/EN at 320/390/1280 across three engines, receipt-before.log, archive-final.json, regression-isolated-final.json, legacy-final.json, served-download.json. The earlier shared-server batch had three failures and is retained as failed. Two premature test readbacks were corrected by waiting for the actual POST response; a real Firefox429-after-commit bug was independently reproduced and repaired. Final isolated per-case DB/clock tests pass without changing quota/rate limits. Native assistive-technology and learner comprehension studies are NOT_RUN. Product Language Gate: **PASSED for the changed downloaded/standalone lab surfaces**. This does not certify native assistive technology, learner comprehension or whole-product release.

Platform/state fit: existing web form labels, visible button names, role=status and keyboard controls are retained. Refresh failures preserve a confirmed saved outcome; transient429/5xx preserves unknown identity, whereas LAB_QUOTA remains a known rejection. English initial-loading is dormant because the page starts in Vietnamese and language selection waits for initialization; no English initial-loading rendering is claimed. No Apple-only patterns or visual expression are imported.
