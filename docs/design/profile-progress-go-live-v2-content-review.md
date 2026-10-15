# Product content review — Profile / My Progress v2 batch A

Status: **PASSED for approved learner delta on current private57/57, pending independent review**. Date: 2026-10-13 America/Chicago. Sole implementation writer: root; independent engineering review recorded separately.

## Scope and context

Surface: private learner loading/error/recovery notices and profile save rejection. Audience: VI/EN learners trying to view or preserve their learning progress. Goal: explain unavailable access honestly, preserve work and offer Retry only when recovery can succeed. Changed files: learner `api.ts` and `StateNotice.tsx`; inventory JSON binds both source hashes and every changed message/action condition. No route, metric, optional profile field, layout, icon, Google sign-in or animation redesign.

Verified behavior: production defaults closed; an exact server-only enable flag and valid at-most5 UID pilot list are needed, alongside non-anonymous verified Auth and App Check. The UI receives a typed activation reason, not raw configuration or UID values. The shared read budget admits60 requests/UTC minute/UID across three reads; the mutation limit and receipt replay remain separate. These are technical admission limits, not a monetary cap. All source guards/configuration are local implementation only; no production activation took place.

Assumption: ordinary learners do not need internal flag/key/pilot terminology. No support contact, enablement date or automatic recovery exists, so none is promised. Unknown: real deployed terminal/error states, production App Check and all cloud acceptance remain unverified. Earlier real Google success is separate from this local UI evidence.

Target: web/React/native HTML, established Feedcode styling, semantic role=alert/status, native buttons and focus/navigation. Apple-derived principles are a human-centered reference; no Apple-only control, visual expression or wording is copied. References checked: repository `apple-human-interface-principles.md` and `surface-patterns.md` during implementation; Apple-platform component certification is NOT_APPLICABLE.

## Inventory and state matrix

| Location/state | Previous | Current | Meaning / behavior |
| --- | --- | --- | --- |
| api.ts terminal activation, VI | Generic unknown/recovery message | Hồ sơ và tiến độ chưa khả dụng cho tài khoản này. | Fresh typed definitive admission rejection; no earlier unknown result, data or success inferred |
| api.ts terminal activation, EN | Generic unknown/recovery message | Profile and progress are not available for this account. | Same meaning; no internal configuration details |
| api.ts request limit, VI | Có nhiều yêu cầu đang chờ. Chờ một phút rồi thử lại. | Có quá nhiều yêu cầu. Chờ một phút rồi thử lại. | A request limit, not an invented queue |
| api.ts request limit, EN | There are too many updates. Wait a minute and retry. | There are too many requests. Wait a minute and retry. | Covers reads as well as writes |
| StateNotice terminal | Retry could be offered | Existing Retry hidden only for typed activation rejection | Repeating the same request cannot grant access |
| Prior unknown ACK → admission denial | Existing uncertainty message | Preserved | A later admission rejection cannot establish whether an earlier command committed; original ID/Close/reconciliation retained |
| StateNotice transient/unknown | Existing Retry | Preserved | Retry can load accepted current data after a transient failure |
| Local pending capacity, VI/EN | Misleading one-minute wait | Dedicated copy with copy-edits/native-reload guidance (inventory) |50 unresolved IDs never time-expire; no eviction, futile Retry hidden, existing original-command reconciliation can free slots |

| State | Applicable content / rationale | Verification |
| --- | --- | --- |
| Default/action | Existing profile/status controls and labels unchanged | Full learner regression |
| Loading/pending/disabled | Existing Syncing and locks retained; no premature success | Held/failed recovery regression |
| Empty/no result/zero | Unavailable response never becomes an empty successful dashboard or zero count | Terminal read UI + existing partial/empty matrix |
| Success | Existing durable ACK-only confirmation unchanged | Real emulator profile/status save and second-session readback |
| Error/recovery | Typed terminal message has no futile Retry; transient notice retains Retry | New terminal/transient browser case; ID preservation units |
| Offline/stale/partial | Existing useful data/coverage retained, no false freshness | Existing learner adverse-state regression |
| Unauthorized/forbidden | Actor-derived own access only; no pilot list/UID/key in messages | Guard units, Rules/integration and terminal UI |
| Confirmation/destructive | No new destructive action or confirmation | NOT_APPLICABLE to delta; original uncertain-close test retained |

Data semantics: learner profile/status/day/goal/history/Studio distinctions are unchanged. Reads and rejected activation attempts do not create a learning day. The read-rate counter is server-only, one fixed document, and not displayed as learning activity. Unknown/failed data stays unavailable; rate-limit Retry does not claim a save. No internal HttpsError message is shown directly.

## Mandatory Human Interface principles

Historical cycle2 terminal-state checks passed54/54, but independent review correctly blocked Agency/Responsibility/Craft for an unmodeled local-capacity state. Fresh private57/57 after PPV2-F02/F03 now covers the previously missing capacity state, original command reconciliation, canceled and accepted native reload, then actual durable save in all three engines.

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | A single sentence explains why learner content cannot currently be used; no unrelated prose |
| Agency | PASSED | Inputs retained after rejection; transient Retry retained; no deceptive permanent Retry or forced sign-in |
| Responsibility | PASSED | No fake success/data/queue, no enablement promise, no disclosure of pilot IDs/configuration |
| Familiarity | PASSED | Existing Profile/Progress and Retry terms; native web controls, same UI design system |
| Flexibility | PASSED | VI/EN, light/dark,390/1280, keyboard and axe; no text-only meaning dependent on color |
| Simplicity | PASSED | One terminal message with no redundant or unworkable action; complete localized strings |
| Craft | PASSED | Exact error-code/reason classification, request ID/replay tests, complete state transitions and real rendered evidence |
| Delight | PASSED | Quiet recovery and preserved work; receipt replay keeps edits and original command; existing short transition/reduced-motion tests pass without adding interruptions |

## Platform and pattern checks

Writing/controls, feedback/error recovery, permissions/privacy, data semantics and accessibility/localization apply. Forms/confirmation are regression-only: the delta changes the error classification, not field flow or destructive meaning. Onboarding, destructive actions, settings changes, legal/privacy consent and notifications are NOT_APPLICABLE to this delta. Existing browser focus, alert announcements, route chrome, reduced motion and noindex are regression requirements.

No new visual tokens/assets/dependencies or motion are introduced. Existing web spacing/wrapping and the150ms reduced-motion-aware child transition are retained. Do not claim native screen-reader certification, physical-device frame rate, or cloud/provider validation from axe/headless tests.

## Evidence and gate

Current verified evidence: `../evidence/profile-progress-go-live-v2-browser-results.json`, four terminal VI/EN/light/dark PNGs, focused-case log, unit command-ID classification,9 real callable integration cases on both shared and isolated runtimes and current/isolated Rules evidence. The terminal HTTP failures are deliberately injected through the real Firebase client SDK for UI qualification; they are not live production-policy proof. Successful persistence/reload and the existing matrix use actual local emulator services.

Gate: PASSED current private57/57, no skipped/flaky/retried cases. Private endpoint-only adapters reverse exactly to original tests; original source unchanged and bound. Root inspected current VI/dark capacity/mobile capture (retained input, wrapped warning) and EN/light centered guest/Google-logo capture; earlier context captures remain separately attributed: Root inspected current VI/light and EN/dark terminal mobile captures and the final guest EN/dark capture; desktop/mobile, VI/EN, light/dark,200percent text, focus/keyboard, reduced motion, axe and recovery assertions pass in all three engines. Current terminal/read/save cases use the final api.ts/StateNotice.tsx hashes in the inventory. See current v2 browser JSON/log, terminal PNGs and v2 guest/text/navigation captures. Output provenance records20 original v1 files restored byte-for-byte; historical v1 images are not relabeled as current. No overflow/axe violation was found within these executed checks, and transient/unknown recovery passed. Production remains NOT_READY independently of this local content pass. Live request behavior, physical-device frame rate and native screen-reader testing are NOT_VERIFIED.

PPV2-F02 current recovery contract: keep edits until the user deliberately leaves; instruct copying edits before native browser reload. Existing beforeunload cancel keeps the form; accepted reload discards only local UI memory and reads authoritative stored data. No new app reload button/ProfileForm edit, timer, automatic retry or private-input browser storage. Server minute quotas retain their original temporary retry semantics. Final focused28/28 includes50/51st/time/no-eviction/same-ID and admission-CAS failures; full private57/57 includes actual capacity/native-reload recovery in Chromium/Firefox/WebKit. PrivateAPI9/9 and sharedAPI9/9 passed. No production/provider inference.

Scope limitation: this gate qualifies changed learner notices and error classification. Existing Account Saved/Submissions getDocs offline-cache/empty-state behavior is a disclosed preexisting out-of-batch limitation, preserved for independent triage; this content pass does not certify that behavior. Shared8080 browser transport remains failed and untouched. Headless navigation had0 observed layout shifts in all engines, stable tab position and median162.6/62.8/64.0ms including test overhead (Chromium4xCPU); no physical-device smoothness claim. CAS storage failure/exhaustion maps to existing unavailable text and transient Retry; malformed counter stays closed, never success or zero.
