# FEEDCODE-LOADING-001 · v1.1 · Design report

2026-10-14. Design review ready. Application integration NOT_RUN;
production NOT_READY. Current user direction is centered page/parent loading
with scoped blurred background and the existing Feedcode style.

## Acceptance/progress

| Design criterion                                   | Weight | Status/evidence                                                           |
| -------------------------------------------------- | ------ | ------------------------------------------------------------------------- |
| Current-source scope and impact                    | 25%    | PASSED bounded source + revised plan; intelligence DEGRADED               |
| Existing-site page/component prototype             | 40%    | PASSED measured zero center deltas, sharp126px capsule and scoped4px blur |
| Responsive, language and native-input verification | 20%    | PASSED9 bounded observations, VI/EN,320/390/768/desktop, loader text200%  |
| Current product/motion/final review                | 15%    | PASSED DESIGN_ONLY cycle2, current artifact hashes                        |

Design criteria4/4. Remaining: explicit approval of revised app scope, current
owner/state predicates, actual integration, app checks and fresh implementation
review. These observations are not a whole-project or provider acceptance suite.

## Quality gates

| Gate                                   | Result                                                                                                                  |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Intelligence                           | DEGRADED, stale healthy indexes; CodeGraph → CocoIndex → current bounded source. No unsupported complete-coverage claim |
| Syntax/static/diff/format              | PASSED inline JS parsed; Prettier; scoped diff check                                                                    |
| App compilation/unit/integration/build | NOT_RUN, no app integration approved/edited                                                                             |
| Architecture/API/config/data           | PASSED scoped design boundary; no production request wrapper, auth/persistence/provider/config/dependency change        |
| Selected profiles                      | PASSED universal, HTML/CSS, TypeScript/JavaScript, web, visual, product-content, animation, concurrency, memory         |
| Product Language Gate                  | PASSED explicit proxy;11 localized keys,8 principles, current AX/keyboard/geometry evidence                             |
| Visual/motion review                   | PASSED bounded design review below; full-device/FPS/CLS/GPU performance NOT_RUN                                         |
| Product SEO/migration                  | NOT_APPLICABLE; design artifact noindex/nofollow, no product metadata/data migration                                    |
| Fresh final review                     | PASSED DESIGN_ONLY cycle2. Application/production certification NOT_RUN                                                 |

## Animation review

Direction: current Feedcode, motion2/10, layout1/10, density1/10. Purpose is
waiting feedback in the affected region, not navigation/marketing decoration.
A2px mint segment transforms within64px track over1300ms. No animation delay
before actual completion, no fake percent, blur is static4px and never animated.
After5s, reduced-motion preference/control, or backgrounding, motion becomes
static. Actual background/device behavior and measured filter cost NOT_RUN.

Prototype switching/stop restores blur, inert and busy state. It preserves
original child attributes, separates loading status from busy/inert content,
clears timer and disconnects observer on pagehide/iframe reload. Parent removal
ends the component simulation. Production design uses explicit React regions,
not this DOM-based preview technique. SSR/StrictMode/real asynchronous errors,
concurrent resource lifecycles and rollback remain implementation checks.

Keyboard Enter stops and restores content; the loader itself never receives
focus. No gesture, modal/focus trap, broad will-change, new font or animation
library. Motion uses transform only; filter is a potential paint/GPU cost that
must be measured on real devices during integration. No60fps, low-cost or Safari
blur certification is claimed.

## Review cycles and corrections

Cycle1 CHANGES_REQUESTED, scoped source review:

1. Low: toggling reduced mode after the5s static switch could resume the sweep.
   Fixed with persistent long-wait state. Browser verified static animation
   remains none after reduced mode on/off while long waiting.
2. Low: busy state enclosed the loading status and the component loader language
   followed the unchanged iframe language. Fixed: busy/inert only on affected
   content, status as sibling, and explicit localized loader lang. Browser
   verified parentBusy=null, childBusy=true, EN copy/lang and exact stop cleanup.

Cycle2 PASSED DESIGN_ONLY: fresh complete source/design/copy/state/security/
compatibility review after fixes;9 bounded browser observations and current
images. No independent subagent or human approval is asserted. No known issue
remained in executed proxy checks; real integration remains unverified.

## Evidence / limitations / handoff

- Revised plan: `docs/plans/feedcode-loading-v1.md` v1.1.
- Current proxy: `docs/design/feedcode-loading-v1.html`.
- `checks.json`, `product-content-review.md`, generated `content-inventory.json`,
  `source-snapshot.json`, `final-review.json` bind current scope.
- Images: `output/playwright/feedcode-loading-v1-1/component-dark.png`,
  `page-dark.png`, `component-mobile.png`. Desktop1440x1000/mobile390x844.
  IAB additionally observed320/768 and loader-only text200%; no full-app zoom claim.
- Historical rejected v1 is explicitly superseded in `v1-history/`.
- IAB engine not introspected. Screenshots used installed Playwright Chromium;
  actual Firefox/WebKit/app states, screen reader and device blur cost NOT_RUN.
- Owned local Vite session18334 on127.0.0.1:5173 kept for review; no emulator
  restart/reset/seed. Temporary IAB viewport reset; existing preview tab kept.
- Worktree dirty/concurrent at commit recorded in snapshot; app source untouched
  by this task, peer edits preserved. No deploy/push/save/Run/provider action
  dispatched by the prototype controls.
- `ai-agent-kit` runtime ledger CLI unavailable on PATH: this is the rendered
  evidence report, not a fabricated ledger receipt. Token usage Unavailable;
  exact billed/API-equivalent cost Unavailable.
- Memory candidates: None. No memory write.

Next decision: approve the concrete revised integration scope; app changes have
not started under the repository existing-system approval gate.
