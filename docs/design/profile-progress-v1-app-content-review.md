# Profile / Progress — product-content review

Date: 2026-10-13. Reviewer: root implementation review; independent final engineering review is recorded separately. Scope: private Profile, Progress, saved/submission account pages, learner status controls, navigation/sign-in delta and their existing workspace/catalog/roadmap integrations. Audience: learners returning to practice and explicitly recording their learning. Outcome: private, understandable continuity with short guest copy. Local web application only.

## Context and inventory

Verified against source: authenticated UID derives ownership; self-reported state never creates Accepted/VERIFIED results; profile learning name does not change sign-in identity; real collection membership supplies counts; server time supplies milestones. The user approved v1 and the navigation delta; approval references are in docs/plans/profile-progress-v1-navigation-approval.md. No production or provider proof is inferred.

The inventory `profile-progress-v1-app-content-inventory.json` contains 228 localized text() call sites, the VI/EN recovery-error dictionary and fixed terms, with source hashes. It includes unchanged surrounding catalog labels for context; that inclusion is not a claim of ownership. File/line entries retain literal/template text. Intl formats dates in the selected locale/timezone; Google, NeetCode 150, Blind 75, UTC and IANA are stable names. No grading claim is invented.

Assumption: existing VI/EN are the supported locales. Unknowns: physical screen-reader/device behavior, live Google OAuth/provider configuration, production indexes/readback and retention policy. Those are not part of this local UI acceptance and remain NOT_RUN/NOT_READY for release. Apple-platform guidance is NOT_APPLICABLE: this uses web semantics; the eight principles are a human-centered review framework.

| Location/state | Earlier issue | Current copy/behavior | User job / evidence |
| --- | --- | --- | --- |
| Progress guest | Long account explanation, wide left-aligned card | “Save your progress” / “Lưu tiến độ của bạn”; one sentence; Continue with Google | Understand sign-in purpose; centered actual app screenshots and guest matrix |
| Profile guest | Repeated account introduction | “Your profile” / “Hồ sơ của bạn”; Sign in to view and edit your profile | Manage private learning profile; cold navigation test |
| Saved guest | Repeated private-state explanation | “Open your saved problems” / “Mở bài đã lưu”; one sign-in hint | Return to saved problems; shared account navigation |
| Submissions guest | Repeated account explanation | “View your submissions” / “Xem bài đã nộp”; one sign-in hint | Read actual submitted work; no fabricated outcomes |
| Profile form | Unsaved and uncertain close had ambiguous implications | Discard unsaved changes vs save-unconfirmed confirmation; Close for uncertainty | Decide with accurate server uncertainty; profile cancellation/retry/close tests |
| Practice/topic states | Stale revision could be re-enabled before recovery read | Load latest stays available; select stays locked until accepted fresh data | Recover without futile repeated conflict; held/failing-read tests |
| Counts/calendar | Risk of implying graded completion or known empty history | Practiced · Self-reported; learning days; unknown/unrecorded distinguished | Interpret each metric honestly; domain/API/rendered tests |
| Stale/partial lists | Missing data could look like true zero or full coverage | Retained data plus stale/partial warning; loaded-page scope and section retry | Continue safely and recover; partial and pagination tests |

## State coverage

| State | Applicable | Current behavior | Evidence |
| --- | --- | --- | --- |
| Default/action | Yes | Real resume/review route, optional goal, private profile and explicit collection | Workspace→Profile→Progress journey; actual app screenshots |
| Loading/pending/disabled | Yes | Session restoring; section feedback; synchronous duplicate-command lock; frozen pending input; no tab-strip replacement | Cold delayed module, held profile/status recovery and lost-ack tests |
| Empty/no result/true zero | Yes | No matches offers filter change; empty review/saved/history states; unknown is not zero | Filters, new account, calendar/list and saved tests |
| Success | Yes | Profile saved / Changes saved follows server acknowledgement | Profile save/second session and progress lifecycle |
| Error/recovery | Yes | Same logical ID retry for uncertain command; terminal conflict uses Load latest; failed recovery keeps stale Save disabled | Profile/status conflict, held/failing read and replay tests |
| Offline/stale/partial | Yes | Retain usable records, stale warning, independent calendar/activity availability/retry | Injected partial and failed reads, refresh recovery |
| Unauthorized/forbidden | Yes | Guest sign-in, session readiness failure, safe errors, UID remount and late-response fences | Direct account replacement/delayed logout tests plus Rules/API abuse |
| Confirmation/consequential choice | Yes | Native dialog Cancel/Escape and dirty-route guard; uncertain save truthfully reconciles after reload | Profile dirty/history/Escape/focus/unconfirmed-close tests |
| Destructive/RTL | No | No delete or destructive operation; no RTL locale added | Scope/source |

## Data semantics

PRACTICED is self-report, distinct from Accepted/VERIFIED, Studio versioned progress and topic REVIEWED. Real collections contain 450 / 150 / 75 reference problems, counted once per selected collection. The original peak-requests exercise remains outside those collection denominators. Goal is optional days/week, not hours or submissions. A learning day requires a first newly reached non-NOT_STARTED state; repeated toggles, opens, profile edits, bookmarks and drafts do not inflate days. Server-generated immutable milestones retain their original timezone/day. Weeks start Monday; streak ends today/yesterday; best streak belongs to the current timezone period. A zone change opens a new period and keeps earlier history in activity. The 84-day view labels dates before recorded history/period as unrecorded. Failed day/events are unavailable, not zero. Fetched time and loaded-page coverage make freshness/bounds visible. User names/bios render as text, and owner-only data is not indexed publicly.

## Mandatory Human Interface principles

| Principle | Status | In-context evidence |
| --- | --- | --- |
| Purpose | PASSED | Resume/review/progress each lead to an actual action; guest explains private synchronization once |
| Agency | PASSED | Native Cancel/Escape, dirty confirmation, input-preserving conflict reload and uncertain close; collection/filters remain learner choices |
| Responsibility | PASSED | Explicit self-report, unknown, privacy and grading boundaries; ACK-only success; no stale revision resubmit after failed recovery |
| Familiarity | PASSED | Native web labels/selects/details/dialog, existing account destinations; recognized official multicolor Google G |
| Flexibility | PASSED | VI/EN, light/dark, 390/768/1280/1440, keyboard and 200% text-only scaling proxy; calendar list alternative |
| Simplicity | PASSED | One short title, one sentence, one Google action in centered card; topic details disclosure and bounded rows |
| Craft | PASSED | Stable shared navigation DOM/baseline; consistent 150 ms opacity-only fade; aligned card/button; decoded asset and no overflow |
| Delight | PASSED | Resume/draft continuity, retained useful partial data and quiet cancellable content changes; reduced motion removes animation |

## Platform fit and patterns

Target: browser, React and existing Feedcode tokens. Native dialog/labels, keyboard focus, aria-current tabs, polite status/errors, horizontally scrollable narrow tab strip, reduced motion and textual calendar alternative support web usage. The official Google asset is unmodified, displayed at 20px with a 46px outlined white action and Roboto/Arial fallback. This does not claim a Google-provided rendered button or Google Sans. Existing authentication handler/readiness/error path is preserved. No Apple-only expression, component dependency or motion library introduced.

| Pattern | Applicable | Result / evidence |
| --- | --- | --- |
| Writing/labels/controls | Yes | Short guest copy; explicit optional goal and state labels; inventory plus rendered matrix |
| Feedback/interruption | Yes | Inline section recovery; server-confirmed success; no blocking decorative animation |
| Alerts/consequential choices | Yes | Dirty/uncertain confirmations differ; fields/Save remain disabled while unresolved |
| Onboarding/context help | Yes | One guest sentence; timezone explanation only where consequence matters |
| Permission/privacy/accounts | Yes | Account menu retains authentication identity; private learning overrides and UID fences |
| Inclusion/accessibility/localization | Yes | VI/EN rendered axe/keyboard/text scaling; physical assistive testing NOT_RUN; RTL NOT_APPLICABLE |

## Gate results and evidence

The final browser report is `docs/evidence/profile-progress-v1-browser-results.json`; associated log and three navigation metrics/traces are in the same evidence directory. Tests cover 15 scenarios per Chromium, Firefox and WebKit, with no retries. Screenshots `profile-progress-v1-app-navigation-{desktop,mobile}.png` are manual inspection of the actual app (1280×900 and390×844, Vietnamese/light), not the historical prototype. Guest/light/dark/VI/EN/text200 and signed-in profile/progress screenshots are produced by the browser tests. The text200 check doubles computed text font sizes while leaving icons/viewport unchanged; it is a text-expansion proxy, not an OS/browser accessibility-setting test.

| Dimension | Status | Evidence |
| --- | --- | --- |
| Eight principles / platform fit | PASSED | Matrix above, actual app inspection and current source |
| Meaning / audience / natural respectful tone / brevity | PASSED | Inventory, short guest copy, truthful recovery and tested API/domain meanings |
| Actions / full applicable state coverage | PASSED | Default/empty/loading/error/partial/success/confirmation matrix |
| Privacy / data / terminology | PASSED | Strict contracts, owner Rules, immutable receipts/events; counts separated from grading |
| Accessibility / localization / text expansion | PASSED | Keyboard/focus/axe/VI/EN/theme/width/text200 checks; physical AT NOT_RUN |
| Current in-context verification | PASSED | Browser JSON/log/metrics/screenshots matched to final source manifest |

Product Language Gate: **PASSED**. This replaces the earlier blocked checkpoint; 45/45 current browser tests passed with zero retries; independent final engineering review remains a separate required gate. Residual release risks: provider OAuth, physical-device/AT testing and cloud operations remain unverified. No user decision is needed to finish the approved local scope.

Cycle4 visual correction: at390px/200% text the floating Ask launcher overlapped the Google target despite earlier overflow/visibility checks. Learner-only button width now reserves equal side clearance (24px edge +56px launcher +8px focus gap); enlarged text wraps and normal390px layout is unchanged. The current text200 VI/light screenshot is independently inspected with both targets/focus ring clear; a new bounding-box overlap assertion covers VI/EN and both themes. Fresh full-matrix verification passed45/45 with0retries/flakes/skips across all3engines, including the new no-overlap assertion.


Current dependency qualification (2026-10-13): the completed 45-case matrix used useLocalDraft SHA256 `42d5baf7bc5a05dbfb46b526ffe6f6c9dc095fb0e7f1302776a`. DSA subsequently released SHA256 `759a5e6b9b0b28ed346c992c59efcdf5ab5f67a8701c22434479833ecff5606d`: absent/malformed reload now persists the starter through the normal CAS path before claiming Saved, retains error/Undo when writes fail, and preserves account/language namespaces. No user-facing string or learner source changed. Owner executed current typecheck, 116 units, isolated web build and focused cross-tab storage recovery; root inspected the copied logs and exact reload hunk. Root then reran the actual account/workspace Python+JavaScript draft/count/Studio-separation journey in all three engines: **3/3 passed, 27.1s, no retries/flakes/skips**. Separate `profile-progress-v1-draft-regression-results.json` and log bind this dependency qualification; the earlier 45-case evidence is retained without being relabeled as a full run on the new hook.
