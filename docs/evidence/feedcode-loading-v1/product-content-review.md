# Product Content Review — container design v1.1

## Scope and context

Surface: loading proxy on existing Feedcode web UI, page and real TrackSwitcher
parent `.path-picker`. Audience: learners, programmers and Studio staff waiting
for work. Goal: understand loading in the affected container while keeping other
work readable. Application strings/behavior are unchanged. Locale VI/EN; native
web controls/status, Feedcode tokens. Apple human-centered principles are a web
quality reference, not Apple-platform HIG compliance.

Verified: current Homepage/TrackSwitcher structure, Shell/nested Suspense,
Feedcode tokens and existing4px blur. Proxy overlays manipulate only its review
iframe; no request interception, save/Run/provider operation or preference write.
Assumption: page waits use viewport center; component waits use the exact parent.
Unknown: app integration and blocking/nonblocking classification at each real
async call site. Explicitly outside this proxy; plan requires approval/verification.

## Complete current content inventory

All11 keys extracted from the current prototype; static `Page`, `Component` and
`EN`/`VI` name review scope/locale. These review controls will not ship as product UI.

| Key         | Vietnamese                                | English                                                |
| ----------- | ----------------------------------------- | ------------------------------------------------------ |
| title       | Feedcode — loading theo container         | Feedcode — container loading preview                   |
| loading     | Đang tải…                                 | Loading…                                               |
| preview     | Mẫu loading                               | Loading preview                                        |
| stop        | Dừng                                      | Stop                                                   |
| stopLabel   | Dừng mô phỏng                             | Stop preview                                           |
| reduced     | Giảm chuyển động                          | Reduced motion                                         |
| locale      | Xem bản tiếng Anh                         | View Vietnamese version                                |
| frame       | Website Feedcode hiện có                  | Existing Feedcode website                              |
| controls    | Mô phỏng loading                          | Loading preview controls                               |
| waiting     | Chờ giao diện hiện có để xem mẫu loading. | Waiting for the existing interface to preview loading. |
| unavailable | Chưa có component mẫu trên trang này.     | The preview component is not present on this page.     |

## State coverage and meaning

| State                             | Result / rationale                                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Default/action/hover/focus        | PASSED proxy: native44px controls, focus outline, stop through Enter                                                   |
| Page/component pending            | PASSED proxy: short Loading status, no percent/ETA/result claim, sharp label over affected background                  |
| Long/reduced/background           | PASSED source/browser: long/reduced static verified; background source-reviewed, no measured background/device claim   |
| Stop/completion                   | PASSED proxy: stop removes blur/inert/busy/overlay; never describes a durable save or execution outcome                |
| Missing preview target            | PASSED source: component-not-present wording; no false whole-page fallback                                             |
| Real error/retry/offline/unknown  | NOT_APPLICABLE rendered simulation: actual flows unchanged; plan requires blur cleared for real terminal/unknown/error |
| Empty/zero/permission/destructive | NOT_APPLICABLE: no data, admission, confirmation or destructive action changed                                         |

Displayed meaning is simulated waiting only. Progress is indeterminate, no numeric
units/period/metric/freshness. Privacy: no ID/payload/account/draft capture. Loading
status is outside inert/busy content; scoped language is attached to the loader
without changing the iframe app language. No color/motion-only status.

## Mandatory Human Interface principles

| Principle      | Result | Current proxy evidence                                                                               |
| -------------- | ------ | ---------------------------------------------------------------------------------------------------- |
| Purpose        | PASSED | Affected region alone communicates waiting; current content retained                                 |
| Agency         | PASSED | Stop always available; component leaves other content clear; restoration through keyboard verified   |
| Responsibility | PASSED | Labeled preview, no fake percentage/save/success/provider claim                                      |
| Familiarity    | PASSED | Existing Feedcode surface, thin border/mint, Loading status and native web controls                  |
| Flexibility    | PASSED | VI/EN, dark/light,320px/390px,768px, loader-text200%, static reduced-motion mode                     |
| Simplicity     | PASSED | One126px capsule, one2px track and one short status, no additional dialog or page-edge bar           |
| Craft          | PASSED | Exact zero center deltas, sharp loader, scoped4px blur, busy/inert restoration, duplicate prevention |
| Delight        | PASSED | Other page content stays readable; motion bounded, no delay solely for animation                     |

## Platform/pattern/gate results

Web fit, meaning/behavior, audience context, natural tone, concise wording,
applicable states, data/privacy, native keyboard/AX semantics, localization,
terminology and in-context evidence: PASSED for the disclosed proxy. Permission,
alerts, onboarding, irreversible actions and product SEO: NOT_APPLICABLE here.

Evidence:9 observations in checks.json; current dark desktop/page/mobile images
and light IAB visual observation. Expanded26px EN loader inside284px parent was
155.55px wide and centered with no horizontal overflow. Keyboard Enter Stop
restored exact blur/inert/busy state. Status/labels exposed in native AX; no real
screen-reader or full WCAG compliance claim. OS media rule source-reviewed;
interactive Reduced motion button is the observed static implementation.

Decision: Product Language Gate PASSED, DESIGN_PROXY_ONLY. Real app UI states,
assistive technology and provider/integration are NOT_RUN and need a fresh review
once integrated. Remaining owner decision: approve revised implementation scope.
