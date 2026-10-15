# FEEDCODE-LOADING-001 · design completion

2026-10-14. Design ready for human review; application integration NOT_RUN.

The proxy embeds the existing local Feedcode app. It demonstrates a3px page
bar,4px contextual loading, dark/light mint, fast/overlap/error/finish/long-wait
states, VI/EN and reduced motion. The plan maps startup, Shell, nested learner
and AI Builder, published content, Studio, editor, foreground commands,
Run/Submit and Assistant. It does not assert implemented full-project coverage.

## Acceptance criteria and remaining work

| Criterion                                                     | Weight within design stage | Status/evidence                                                 |
| ------------------------------------------------------------- | -------------------------- | --------------------------------------------------------------- |
| Verify current loading architecture and impact                | 25%                        | PASSED bounded source snapshot + plan; intelligence DEGRADED    |
| Produce reviewable existing-site design                       | 35%                        | PASSED interactive proxy and desktop/mobile/text200 screenshots |
| Define terminal, reduced, overlap and accessibility semantics | 20%                        | PASSED design contract and product/motion review                |
| Verify representative rendered proxy states                   | 20%                        | PASSED12 bounded observations; not an application test suite    |

Design-stage acceptance4/4. Actual integration0 implemented: awaits explicit
approval of the new loading scope, then exact current owner/file handoffs,
lifecycle tests, app regression, typecheck/build and a fresh final review.
Production readiness NOT_READY. No deploy, push, sign-in, save, execution or
provider action was performed as part of the prototype controls.

## Quality gates

| Gate                         | Status and scope                                                                                                                       |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Repository intelligence      | DEGRADED: stale healthy indexes; CodeGraph then CocoIndex then bounded source reads                                                    |
| Syntax/static analysis       | PASSED: extracted inline script parsed by Node vm.Script; Prettier and scoped diff check                                               |
| Unit/integration/app build   | NOT_RUN: no approved application integration; proxy observations are separately scoped                                                 |
| Architecture/API/persistence | PASSED design review: explicit observation of existing state, no intercept/write/provider change; actual integration NOT_RUN           |
| Language/platform profiles   | PASSED selected: universal, TypeScript/JavaScript, frontend HTML/CSS, web app, visual, product-content, animation, concurrency, memory |
| SEO/crawler policy           | NOT_APPLICABLE product: no public product metadata/SEO change; proxy has noindex,nofollow                                              |
| Security/data/migration      | PASSED scoped read-only proxy review; database migration NOT_APPLICABLE                                                                |
| Product Language Gate        | PASSED disclosed proxy, complete inventory and eight principles; full app NOT_RUN                                                      |
| Visual/motion                | PASSED scoped rendered/source review below; measured performance NOT_RUN                                                               |
| Fresh final review           | PASSED DESIGN_ONLY cycle2, bound to current design/plan hashes; application review NOT_RUN                                             |

## Animation review

Mode: direction for product, review for design proxy. Audience is learning,
programming and Studio use. Feedback purpose is to explain unresolved work;
motion intensity2/10. Timings proposed:160ms reveal,1500ms sweep,120ms fade.
Animation never delays actual completion. Sweep transforms a32% segment; no
layout animation, blanket transition or permanent will-change. A CSS gradient
and opacity are used; no dependency. Actual compositor/frame-rate/CLS and
resource-cost measurements are NOT_RUN; no smoothness/performance claim.

Reduced motion replaces movement with a static segment. Checkbox emulation
was browser-observed; OS media rule is source-verified, not runtime-emulated.
After5s the proxy becomes static; samples also stop sweeping. Hidden pages
pause visual motion. Each simulation gets a unique pending token; releases are
idempotent, timer handles are cleared, and stale callbacks cannot release new
work. Leave/return cleared stale progress in browser observation. The rendered
theme observer disconnects on leave and rebinds on pageshow; no iframe preference
is changed. New product/provider lifecycle and StrictMode are NOT_RUN.

Inputs: pointer and native keyboard Enter; bar has pointer-events:none and
never takes focus. Collapse/restoration keeps the preview usable. No gesture,
drag, spring or rAF is introduced. Persistent decorative motion is bounded5s.

## Review cycles, findings and fixes

Cycle1 CHANGES_REQUESTED for prototype details:

1. Medium: bright dark-mode mint on a saved light iframe did not match current
   theme. Fixed: read-only observation of rendered body theme, use#08765d for
   light top bar. Browser computed color/height/pointer properties verified.
2. Low: illustrative inline bars originally swept indefinitely. Fixed: static
   after5s, reduced-motion/static presentation and pagehide cleanup.
3. Low: source review found a stale active bar on cached leave/return because
   timers were cleared without clearing visual/semantic state. Fixed: stop on
   pagehide, rebind theme on pageshow. Browser leave/history-back verified hidden.
4. Low: initial proxy lacked a way to verify200% small-width text treatment.
   Fixed: doubled proxy typography, two-column controls and wrapping; current
   320px EN proxy is scrollable vertically with no horizontal overflow.

Cycle2 PASSED DESIGN_ONLY: re-reviewed full current proxy/plan, source state,
contextual copy, themes, cleanup and authority boundary after corrections. No
known issue remained within these executed checks. Independent human review and
actual loader integration remain pending. No subagent was spawned or used.

## Evidence and limitations

- `checks.json`:12 bounded observations, with evidence classes and NOT_RUN work.
- `product-content-review.md` + generated `content-inventory.json`:25 VI/EN keys.
- `source-snapshot.json`: current commit and design/source context hashes.
- `output/playwright/feedcode-loading-v1/desktop-dark.png` (1440x1000),
  `mobile-vi.png` and `mobile-text200.png` (390x844). Tablet768 and320 were
  observed through IAB; no separate saved tablet/320 screenshot is claimed.
- Headless screenshots required a successful sandbox escalation after macOS
  MachPort refusal. Playwright wrapper's persistent-session code path did not
  run (registry/cache/session problems). No automated script pass is claimed;
  IAB observations and the installed screenshot CLI are the recorded evidence.
- Existing iframe favicon.ico404 is outside scope. No proxy JS error observed.
- Worktree remains dirty/concurrent at HEAD recorded in source-snapshot.json;
  no peer edit was reset, cleaned or overwritten.
- Runtime: owned Vite session54916 on127.0.0.1:5173, kept for user review.
  No emulator was started/restarted/reset/seeded by this task. Preview tab kept;
  temporary IAB viewport reset before handoff.
- Runtime ledger CLI `ai-agent-kit` unavailable on PATH; report rendered here
  from executed evidence. Provider token usage Unavailable; exact/API-equivalent
  cost Unavailable. No token or monetary estimate invented.
- Memory candidates: None. No memory write.

Next human decision: approve the current design and scoped frontend integration
plan. Repository rule requires explicit new-scope approval before app edits.
