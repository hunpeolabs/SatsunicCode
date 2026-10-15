# Product Content Review — FEEDCODE-NAV-001 v1

Scope: actual existing Feedcode public SiteHeader, responsive menu and settings. Approved human delta: expanded control shows only X, with an accessible close name. Date2026-10-12. Reviewer: primary implementation agent, fresh source/browser review; no separate human or agent reviewer claimed.

Audience/job: people finding learning/community/account destinations on smaller screens. Target: web, Vietnamese/English, mint dark/light Feedcode system. Reference: verified HunpeoLabs single-column disclosure; this does not import Apple-only expression. Business outcome: reachable destinations and settings without a crowded header. No new feature, availability, account, privacy or provider promise.

## Context and evidence

Observed: published config/fallback ordering and AI Builder custom-label mapping remain; existing seven fallback destinations keep their hrefs. Existing theme/locale handlers persist preferences; no new storage key. Actual browser matrix320/390/768/1100/1101/1280/1440 exercises closed/open and VI/EN themes. Keyboard, history/route, resize, guest and isolated demo account control are tested in `tests/e2e/mobile-navigation.spec.ts`; browser results and screenshots are recorded alongside the completion report. Custom-config/fallback tests intercept the config module in an isolated test browser, not the live datastore. Browser accessibility-tree evidence and header axe scans are bounded automated checks, not a real screen-reader or complete WCAG audit.

Safe assumptions: Menu is an established web term in both supported locales; settings display the current value rather than the next state. Current route uses retained NavLink semantics. No new data definition or consequential business ambiguity is introduced.

## Content inventory

| Location/state | Current → implemented | User job and behavior evidence |
| --- | --- | --- |
| Closed trigger | ☰ with open-only accessible label → visible Menu; Menu — mở điều hướng / Menu — open navigation | Opens the disclosure; aria-controls and expanded=false |
| Expanded trigger | Same icon/open label → thin X only; Đóng menu điều hướng / Close navigation menu accessible name | Closes; aria-expanded=true; no visible Đóng/Close, verified text is empty |
| Navigation landmark | Điều hướng di động / Mobile navigation retained | Seven actual destinations remain navigation links, no menu/dialog role |
| Language setting caption/value | Top EN/VI → Ngôn ngữ / Language, Tiếng Việt / English | Current locale shown; existing toggle retained |
| Language accessible name | Đổi ngôn ngữ / Change language → Đổi ngôn ngữ, hiện tại Tiếng Việt / Change language, currently English on mobile | Includes actual action and current value; desktop label retained |
| Appearance caption/value | Top☀/☾ → Giao diện / Theme, Tối/Sáng or Dark/Light | Current appearance shown; same theme handler and saved preference |
| Appearance accessible name | Đổi giao diện sáng/tối / Toggle light/dark theme → corresponding full message ending hiện tại Tối/Sáng or currently Dark/Light | Complete localized message; value follows actual bool, not a speculative action outcome |
| Brand/account | Existing Feedcode home name and account identity retained | Narrow account name visually hidden, accessible name remains; no identity/auth changes |
| Destination labels | Existing Lộ trình/Roadmaps, Luyện tập/Practice, AI Builder, Phỏng vấn/Interviews, Đánh giá công ty/Company Reviews, Thu nhập/Salaries, Tiến độ/My Progress retained | Current hrefs/config, long labels/custom Projects name verified in isolated fixture |

## State coverage and data semantics

Default/action: Menu/close states, navigation, current selection and settings exercised. Hover/focus: native buttons/links and existing focus ring retained. Closed content is aria-hidden/inert immediately; CSS reveal/exit has no authority over keyboard availability. Escape restores trigger focus; outside focus/pointer, route/history and desktop resize close safely. Account and navigation disclosures dismiss each other using the existing account control action; sign-out/auth semantics unchanged.

Loading/pending/disabled, empty/zero, success, error/recovery, offline/stale/partial, unauthorized/forbidden and destructive confirmation: no new message or data mapping; existing page/provider/access states remain authoritative. Navigation links do not assert destination readiness or grant access. Pure local disclosure/settings behavior does not require a new async status message. No metrics, currency, units, dates, aggregation or freshness values are added. Locale/theme state comes from existing handlers; no private data or preferences migration. RTL is not a supported locale in this scoped VI/EN change.

## Eight Human Interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | One-column destinations and readable control support finding an existing page |
| Agency | PASSED | X/Escape/outside/route/resize dismissal; no modal lock or focus trap; settings remain changeable |
| Responsibility | PASSED | No forced sign-in, consent/provider/access change or unsupported promise; current values shown accurately |
| Familiarity | PASSED | Verified HunpeoLabs disclosure pattern, semantic web navigation and button labels |
| Flexibility | PASSED within tested scope |320–1440,VI/EN,dark/light,keyboard,short viewport and doubled navigation fonts; reduced motion tested |
| Simplicity | PASSED | Existing destinations without new descriptions/CTA; settings move into disclosure on small screens |
| Craft | PASSED within tested scope | Accurate current/expanded/hidden states, preserved labels/config, wrapping, account popover bounds and reachable settings; assistant overlap reproduced and fixed |
| Delight | PASSED within tested scope | Thin reversible control feedback; no animation wait for navigation, no new library or decorative sequence |

## Platform fit and pattern checks

Web disclosure semantics pass; Feedcode remains authoritative for brand/tokens. Apple HIG compliance is NOT_APPLICABLE: this is a web implementation, applying human-centered principles only. Writing/controls, feedback, privacy/account boundary and accessibility/localization patterns pass in the executed scope. Alerts, onboarding, destructive decisions and permission requests are NOT_APPLICABLE because none is added. Browser hidden/focus state is tested; real assistive-technology sessions, native200% browser zoom and physical mobile hardware remain NOT_RUN. Doubled font fixture is explicitly synthetic text scaling, not proof of native zoom.

## Gate results

| Dimension | Status | Evidence/rationale |
| --- | --- | --- |
| Eight principles / web fit | PASSED within scope | Individual evidence above; no platform-expression substitution |
| Meaning and terminology | PASSED | Actual destinations, locale/theme state and existing account actions |
| Audience/business context | PASSED | Navigation job; no invented research or feature claim |
| Natural respectful tone / brevity | PASSED | Short familiar labels, X-only visible close per owner; no filler or instructions |
| Actions/states/recovery | PASSED | Actual keyboard, dismissal, routing/resize and reduced-motion tests |
| Data/privacy | PASSED | Existing handlers/namespaces/auth; no new sensitive value or dataflow |
| Accessibility | PASSED within tested scope | Header axe, meaningful names, inert/aria state and keyboard/account checks; not a full conformance claim |
| Localization/text expansion | PASSED within tested scope | VI/EN wrapping and doubled nav/settings fonts; custom long-label fixture |
| In-context verification | PASSED | Actual existing application screenshots and CUA observation, not only proxy/string files |

Decision: **Product Language Gate PASSED for this scoped implementation**. Final affected reruns passed: one Chromium layout case and five WebKit layout/keyboard/account cases. Geometry is measured after the existing reveal ends. Safari-style link traversal uses Option-Tab on macOS, following [Apple's keyboard guidance](https://support.apple.com/en-gb/guide/safari/cpsh003/mac). Host Keyboard Navigation preference was read as0 and not changed; WebKit account keyboard activation is verified after explicit focus, while native button Tab traversal under this disabled host preference is not certified. Chromium/Firefox test normal Tab order, and all engines verify Escape, accessible states and activation. See `rerun-chromium.json`, `rerun-webkit.json` and the test platform annotation. The historical plan-stage review remains an unimplemented proxy record. Production deployment/domain and whole-site/profile/backend readiness are outside this gate. No Apple-specific, full-WCAG, native-device performance or provider acceptance claim.
