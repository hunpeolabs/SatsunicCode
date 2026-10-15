# Bound Studio product content review

Scope: new bound Studio entry/publishing surface, EN/VI internal editors and independent reviewer/publishers on the web. Existing Feedcode dark/mint styling and native HTML controls retained. Apple platform contract: not applicable; repository human interface principles are the quality reference. Review date: 2026-10-14.

Verified source and inventory: `current-frontend-source-hashes.json`, `product-content-inventory.json` (33 paired static strings plus the DSA navigation label and listed dynamic fields). Actual App/Studio renders and real SDK calls in isolated demo fixtures are recorded in the three `studio-publishing-results-{chromium,firefox,webkit}.json` reports: 15/15. Google/AppCheck production authentication is NOT_RUN. The expiry screenshot uses explicitly labeled response injection for visual state; it is not backend grant-expiration qualification.

## Meaning and state coverage

| State | Content/data meaning and evidence |
| --- | --- |
| Default/read only | Manifest import explains exact revision and own account. Existing bound ID links open readonly bound detail without legacy body/arrays; desktop bound-entry screenshots and actual content/review/overview clicks. |
| Loading/disabled | Checking describes asynchronous import/read; import/select actions disabled while busy. Start requires source-pinned preflight, matching actor, confirmation, active/unexpired access and no unresolved command. Pause remains available during a foreground batch. Actual SDK batch and source state transitions. |
| Missing/invalid input | Missing manifest means readonly. Invalid replacement clears prior admission; malformed file shows verification error, removes mutation controls. Actual replacement-file and mobile negative case. |
| Acknowledged/staged/public | Progress counts acknowledged commands, not published pairs. First locale STAGED has public reader ABSENT. PROMOTED is followed by full pointer/pair/immutable version/alias verification. Source checks and actual SDK twoactor result. |
| Unknown/recovery | Lost response retains UUID and exact public-metadata command; expanded command details make retry reviewable. Warning says replay may execute if earlier send never arrived. Save and publication ACK loss/reload/exact retry tests; `unknown-command-recovery.png`. |
| Partial/readback failure | Acknowledged command with failed public read shows a separate warning, keeps ACK durable and does not offer a replacement UUID. `publish-ack-readback-pending.png`, injected403 then successful full readback. |
| Unauthorized/expired | Unmatched actor cannot start; expired access disables controls. `manifest-actor-mismatch.png`, `expired-grant-rendered-state.png`, zero mutation POSTs. Actual SDK wrong-role denial is separately verified. |
| Confirmation/pause/resume | Author confirms save/submit package; reviewer confirms reviewed package and approval/publication with independent account. Explicit foreground start/resume and pause after current command; no role switch or approval in background. |
| Destructive | No delete, financial correction or content rollback flow added. Initial publication only. |

Dynamic title/locale/revision/rights/outcome come from a strictly parsed, hash-pinned manifest or verified bound detail. Preview artifact is source-registered and hash-verified. Preview follows Studio locale with explicit switch guidance when it differs from record locale. Rights are the already human-approved declaration; source provenance is not displayed as learner copy. Baseline readTime is an ISO UTC timestamp, explicitly a snapshot rather than current receipt proof. Latest callable timing is a client observed acknowledgment through durable journal completion, in ms and seconds; captured HTTP timing has its own boundary and is not Run/Submit/provider latency. Null pointer means publication not verified, not an invented zero count.

## Human interface principles

| Principle | Result | Current contextual evidence |
| --- | --- | --- |
| Purpose | PASSED | Import/review/publish task stated beside controls; bound detail/title/rights/outcome visible in actual desktop and native VI mobile views. |
| Agency | PASSED | Explicit role confirmation, start/resume/pause and reviewable exact unresolved command; no automatic mutation on reload. |
| Responsibility | PASSED | Source pin never replaced by checkbox; ambiguity retained, grant/actor boundaries explained, ACK and public-read failure separated. |
| Familiarity | PASSED | Existing Studio navigation, file picker/select/checkbox/buttons and Feedcode terminology retained; native browser file-control language remains browser-owned. |
| Flexibility | PASSED | Existing content/review/overview/direct ID entries, EN/VI locale switch, manual status check, reload recovery and 390px root-font200% rendering. |
| Simplicity | PASSED | Separate bound surface avoids impossible legacy fields; readonly default and one foreground role batch with one write at a time. |
| Craft | PASSED | Three engines, current screenshots visually inspected, native artifact examples/signature rendered, keyboard focus, no horizontal overflow and scoped Axe zero violations. |
| Delight | PASSED | Progress and precise recoverability remove guesswork without celebratory or misleading publication claims; no additional motion or intrusive prompts. |

Platform fit PASSED for the scoped web surface. No Apple-only expression, new animation or dependency added. Accessibility evidence covers the new Studio canvas, not unrelated legacy error-state contrast. Screenshots are under each engine directory. Full release remains conditional on genuine production sessions, current backend grants/AppCheck, candidate/provider qualification and production readback.
