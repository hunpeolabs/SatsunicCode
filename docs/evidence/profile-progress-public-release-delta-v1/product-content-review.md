# Product Content Review — Profile/My Progress public delta

Decision: **PASSED for the scoped current local experience**. Production public-account acceptance remains **NOT_RUN/NOT_READY**. No UI string, component layout or animation code was changed by this delta.

## Scope and context

- Surface: guest sign-in card, private Profile form, My Progress, Saved/Submissions, learner availability/recovery notices and account tabs.
- Change: backend admission for exactly five callables; existing visible states become available to eligible Google accounts after authorized production activation.
- Audience/task: learners recording and restoring their own profile and self-reported learning progress. Public access does not publish private profiles.
- Platform/locales: browser web app, VI/EN, shipped Feedcode mint/light/dark design. Native buttons, links, dialog, keyboard focus, browser history and reduced motion retained. Apple-platform HIG compliance is not applicable; shared human-interface principles are used as a quality reference.
- Reviewer/date: Profile owner, 2026-10-14. Framework/tooling and source bindings are in checkpoint.json and the task-local final-source-check.json.
- Verified evidence: current app via native demo endpoint configuration, real Firebase Auth/callable SDK and isolated Firestore, current screenshots manually inspected, 51/51 browser cases across Chromium/Firefox/WebKit, plus 3/3 cold/rapid navigation cases. No production identity or attestation proxy is asserted.
- Assumption: public eligibility is Google + verified App Check as approved. Unknown: effective production revision/configuration, real Google/App Check journey, public A/B persistence and actual-device/assistive-speech behavior.

## Content inventory

Every item below is unchanged text whose state/meaning was rechecked. New or edited user-facing strings: **None**.

| Location | State/content | User job | Behavior and current evidence |
| --- | --- | --- | --- |
| LearnerSignIn | “Save your progress” / “Lưu tiến độ của bạn”; “Continue with Google” / “Tiếp tục với Google” | Understand the sign-in action without extra explanation | Centered guest card, shipped multicolor G asset, visible/focused 44px+ action; VI/EN/light/dark/mobile/text-scaling case passed in all engines. Local click reports unavailable demo sign-in; no fake Google success. |
| StateNotice / learnerError | “Profile and progress are not available for this account.” and VI equivalent | Understand terminal admission denial | Typed LEARNER_NOT_ENABLED hides futile learner Retry. Both locales/themes tested. Other service notices retain their independent meanings. |
| StateNotice | Syncing, transient service failure and Retry | Recognize loading/stale data and supported recovery | Transient/partial/offline tests retain available data, show unavailable sections and recover; failures never claim empty or zero success. |
| Profile / ProfileForm | Edit, Save, Cancel, Profile saved; learning name versus sign-in identity | Edit private learning fields and know when they persisted | ACK gates save success; server reload and second session confirm values; plain HTML-like bio stays inert; cancel/focus/native unsaved-input confirmation passed. |
| ProfileForm / learner API | Unconfirmed save, Retry profile save, Load latest/keep input | Reconcile uncertain writes and conflicts safely | Lost ACK keeps same logical request ID, including later admission denial. Edits remain; conflicting/failed-latest states stay locked appropriately. Focus-restoration barrier validates native-dialog completion. |
| Learner pending capacity | Copy edits, deliberate reload to check saved data | Recover without falsely promising automatic retry | Existing 50-ID bound has no minute reset; controls hide ineffective Retry and preserve IDs/input. Native reload confirmation and durable recovery passed. |
| Progress counters/calendar/history | Self-reported practiced/review; goal, timezone, activity history | Interpret actual personal learning records | Collection membership/denominator, deduped days/events, timezone period and pagination remain server/domain-defined. Self-report does not mint Accepted/verified grading. |
| Saved/Submissions | Loaded count, true empty, offline unavailable | Distinguish confirmed records from failed reads | Server-only reads never claim empty when offline; reload restores records. Practice titles remain descriptive text after existing navigation suppression; pagination and account-switch isolation assertions retained. |
| Account tabs | Profile, Progress, Saved problems, Submissions, Settings | Move between pages predictably | Same nav DOM/position, active link, focus and history preserved under cold/rapid transitions; 150ms animation and reduced-motion behavior tested. |

## State coverage and data semantics

| State | Status | Evidence/rationale |
| --- | --- | --- |
| Default/action/focus/selected | PASSED | Guest card/Google label, edit form, selected account tab and keyboard checks. |
| Loading/pending/disabled | PASSED | Capacity, lost-ACK, conflict and delayed response cases; server mutation ACK is required before saved feedback. |
| Empty/no results/true zero | PASSED | Empty own records versus filtered results versus unavailable reads are distinguished; current counts use real domain membership. |
| Success | PASSED | Durable server ACK + reload/second-session proof in local SDK tests, with no production claim. |
| Error/recovery | PASSED | Terminal denial, transient service recovery, same-ID receipt reconciliation and conflict/latest-read failures. |
| Offline/stale/partial | PASSED | Both Saved/Submissions offline tests and partial progress section recovery in all three engines. |
| Unauthorized/forbidden | PASSED | Owner isolation, signed-out/remounted views and typed unavailable notice; private existence/identity is not exposed by the changed gate. |
| Confirmation/destructive | PASSED | Native discard/uncertain-close/reload confirmations preserve actual consequences. Permanent deletion was not introduced. |

Source of truth is private owner-scoped server records and the validated domain catalog. Zero, null, unavailable, stale and unknown ACK remain distinct. Weekly goals are days/week; dates/streaks use the chosen IANA timezone/current history period. No price, financial amount, certification or trusted grading claim is added. Runtime public eligibility is separate from direct Firestore Rules semantics, which remain UID-owner checks.

## Mandatory human-interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Sign-in, profile edit and personal-progress actions have specific labels and match implemented persistence. |
| Agency | PASSED | Cancel/dirty confirmation, retained edits, same-ID reconciliation, explicit latest-load and browser back/forward work; no automatic private-input reload/eviction. |
| Responsibility | PASSED | Private profile/sign-in identity and self-report versus graded results remain distinct; denial/unknown/offline states never promise saved success. |
| Familiarity | PASSED | Standard web button/link/dialog/history semantics, consistent Profile/Progress terminology and recognizable G asset. |
| Flexibility | PASSED | VI/EN, light/dark, 390/768/1280/1440 widths, 200% text proxy, keyboard and reduced-motion cases passed. |
| Simplicity | PASSED | Compact guest heading/helper/action, concise terminal notice, no internal mode/config/UID terms surfaced to learners. |
| Craft | PASSED | Current rendered states, field labels, safe text, wrapping/overflow, focus restoration, offline/partial data and automated Axe assertions passed. |
| Delight | PASSED | Stable account tabs, preserved work and calm recovery save effort; motion disables when requested and does not carry essential meaning alone. |

## Platform/pattern and gate results

Web platform fit **PASSED**: native HTML controls/dialog and established product brand retained; no Apple-only controls/assets/trade dress introduced. Writing/labels, feedback, consequential choices, contextual sign-in/privacy, inclusion/localization/accessibility and data semantics all **PASSED within the executed local scope**. Onboarding rewrite, billing/account deletion, RTL locale support and new gestures are **NOT_APPLICABLE** to this change.

| Gate dimension | Status | Evidence |
| --- | --- | --- |
| Meaning/behavior, audience/context, natural tone and brevity | PASSED | Inventory above + inspected current guest, terminal VI-dark and saved private-profile captures. |
| Actions/states, data/privacy and terminology | PASSED | Current 51-case matrix, 9 SDK integration cases and 5 Rules cases; new actor scope keeps owner/schema/receipt/quota semantics. |
| Accessibility/localization/text expansion | PASSED | All applicable unchanged Axe assertions, keyboard/focus, both locales/themes, mobile overflow and 200% text checks passed. |
| In-context and eight-principle evidence | PASSED | Current rendered app and local captures, not string-file-only review. |

## Evidence and limitations

- Browser: browser-results.json (51/51, automatic retries0/skips0); navigation-results.json (3/3), local navigation metrics/traces. Captures under local/ are the latest engine's captures where names overlap; no separate per-engine image claim.
- Backend: integration-results.json (9/9) and rules-results.json (5/5). Unit production-branch objects are synthetic; emulator auth is password-based and App Check is intentionally bypassed by its existing policy.
- Manually viewed: local/profile-progress-v1-guest-en-light.png, local/profile-progress-go-live-v2-terminal-vi-dark.png, local/profile-progress-v1-app-profile.jpg.
- Earlier failed browser cycles and the isolated Firefox diagnosis are retained. No threshold, Axe rule, retry or security assertion was weakened. A transient Firefox driver context failure remains a tooling limitation; fresh full matrix passed after the form-ready synchronization change.
- Missing production SDK/auth/attestation/provider/cost evidence prevents production readiness. Physical devices, screen-reader speech and production-build frame-rate measurements are NOT_RUN; headless dev navigation timings include automation overhead and are not a no-lag guarantee.
- Separate full-product finding: the first incomplete fixture rendered unrelated Studio error Retry buttons with insufficient dark contrast. Normal existing read APIs fixed the fixture; error-state styling was not changed or filtered. UI/coordinator must address/verify that service-error state before whole-product go-live. Profile's static grading-unavailable copy also needs rechecking when real DSA grading becomes available.

No new product-content defect was found in the scoped fresh local checks. This content review does not approve production configuration or certify the complete product release.
