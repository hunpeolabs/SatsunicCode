# FEEDCODE-NAV-001 v1 — responsive public navigation

Date: 2026-10-12. Status: APPROVED / IMPLEMENTING. Human approved FEEDCODE-NAV-001 v1 with one explicit delta: when expanded, show only the X, without visible Đóng/Close text. Accessible close label remains. Approval is recorded in `feedcode-mobile-nav-v1-approval.md`. The existing brand approval remains separate.

Request: make navigation on small screens behave and appear like HunpeoLabs, within the existing Feedcode website. Reviewable proxy: `docs/design/feedcode-mobile-nav-v1.html`, served through the existing Vite runtime at `/@fs/Users/hunpeo97/Desktop/Workspace/Coder/SatsunicCode/docs/design/feedcode-mobile-nav-v1.html`. It overlays proposed navigation on previously captured real Feedcode homepage screenshots; it is not an implemented application or a separate replacement website.

## Intelligence brief and current evidence

- Gate: DEGRADED. CodeGraph and CocoIndex health pass; both index metadata are stale. Current and indexed commit `d72dfb0605416752da8590206e33a932a673e9c0`; dirty worktree has concurrent unrelated changes. CodeGraph queried SiteHeader/SiteChrome/AccountMenu/App first, CocoIndex queried responsive mobile navigation second. Critical source and tests checked directly. Missing current index freshness limits impact confidence, not bounded work.
- Current stack: React 19.3.0, React Router 7.18.4, TypeScript and existing CSS/Vite; no new dependency needed. `.ai/context/repository-map.md` and build-test commands contain placeholders, so conclusions come from source and package files.
- `Shell → SiteHeader → Brand / AccountMenu`, using `usePublicSiteConfig().navigation` or the existing fallback four primary destinations. Current mobile menu adds companies, salaries, progress; it is a two-column disclosure within the floating header, below 960 px. The icon is a text hamburger; the accessible name still says open when expanded. It lacks outside/Escape/programmatic-route and breakpoint close handling.
- Source reference: `/Users/hunpeo97/Desktop/Workspace/Coder/HunpeoLabs/components/site-header.tsx:23` and `styles/globals.css:2886–2974`. Live `https://hunpeolabs.com/` observed at 390 px: Menu/Close, two thin strokes becoming a cross, full-width panel under the header, single-column links with thin separators. Reference CSS uses opacity and a small translate, no backdrop or scroll lock. Feedcode retains its own brand and destinations.
- Current `tests/e2e/shared-layout.spec.ts` covers public chrome, Studio exclusion, and practice-workspace exclusion. New disclosure behavior needs focused keyboard/route/breakpoint coverage.
- Data stores, APIs, schemas, migrations, auth and permissions: no change. Navigation configuration remains authoritative; no route list hard-coding in place of dynamic config. No new data reads or provider calls.
- Coordination: Profile/Progress owns App route transitions and account behavior, DSA owns workspace and public reader behavior. Notified Profile that this delta owns only public SiteHeader/mobile nav CSS. Shared runtime5173 remains owned by Profile; no restart/reset/reseed. HunpeoLabs repository is a read-only reference. During analysis AI Builder owner applied its approved `/projects` label mapping, changing SiteChrome: preserve that mapping, its custom-label exception and footer; the proxy now displays AI Builder. No navigation behavior was changed by this task.

Current baseline SHA256 (re-read before an approved edit):

| File | SHA256 |
| --- | --- |
| `apps/web/src/components/SiteChrome.tsx` | `0ebdd9b70f8db9d2779338472d804b1eb0b385a94422ca1a54514df1b59d9b85` |
| `apps/web/src/styles.css` | `415585b506859bb733a9ea9688cebac860e7b2823a67d287160bd3b2dfdcdf85` |
| `apps/web/src/App.tsx` (excluded) | `48939614521cf875aa352c02b8b2f4ae869d5b225dc415763fb56e2fffce2b72` |

## Proposed interaction and visual contract

Design read: a quiet, full-width mobile header with a slender Menu/Close control and clearly separated destination rows, using the existing Feedcode mint and dark/light tokens. Primary inspiration is the verified HunpeoLabs navigation. Layout variance2/10, motion intensity2/10, density4/10: familiar disclosure, short feedback, seven visible destinations without descriptions or extra decoration.

1. Use the compact layout at widths ≤1100 px so tablet and long Vietnamese labels switch before the desktop row becomes cramped. Confirm the threshold against measured labels and a signed-in avatar during implementation; any change beyond this responsive public-header scope requires a delta.
2. At these widths, change the floating header to a full-width top bar with a fine bottom border, 72 px baseline height and 16–20 px inner gutters. Preserve the existing desktop header and its compact-scroll behavior above the breakpoint. Keep content top clearance from the current shell; do not edit App or route transitions. Include safe-area inset and max-height calculations so menu targets remain reachable in short/landscape viewports.
3. Keep Feedcode logo left; Menu/Close and the existing account control right. Move language/theme controls into the bottom of the mobile disclosure. Preserve desktop controls. On narrow widths present the account avatar only, retaining the account-name text in an accessible visually-hidden span via scoped CSS and its existing identity/authorization logic. Place the avatar at the far right so its existing right-aligned popover stays within the viewport. AccountMenu source remains excluded.
4. Single-column destination rows, minimum56 px height, thin separators, current-route indication via NavLink semantics, wrapping for long labels. Preserve dynamic primary-link ordering, all seven existing destinations, localization and actual hrefs. No forced sign-in, new CTA or new feature claims.
5. Closed trigger shows `Menu`; expanded trigger shows only the thin cross, per human approval delta. Accessible name changes from opening to closing in VI/EN. Keep `aria-expanded` and `aria-controls` accurate. The panel is a navigation disclosure, not a modal: no focus trap, dimming backdrop, body scroll lock or dialog role. Closed content must be absent from keyboard and accessibility navigation.
6. Keep focus on the trigger when opened; Tab reaches the account control and then the links in document/visual order. Escape closes and restores trigger focus. Pointer outside closes without stealing the destination focus. Route changes, link activation, moving to desktop, or activating the account control close the disclosure. Don’t restore focus to a hidden mobile trigger after a desktop resize or steal focus on a route change. Preserve the existing AccountMenu keyboard behavior and account auth/Studio checks.
7. Mobile panel height is bounded by the visible viewport; scroll its content if required. Freeze compact-header movement while open. Close can interrupt/reverse opening; navigation never waits for animation. Use CSS opacity/translate transitions,180 ms `cubic-bezier(.22,1,.36,1)`, at most8 px movement; no stagger, layout-height animation, new rAF loop or dependency. Reduced motion removes transitions. No performance/frame-rate claim from a visual preview.
8. Settings show current language (`Tiếng Việt` / `English`) and appearance (`Tối`/`Sáng`, `Dark`/`Light`), with accessible names including the actual toggle and current value. Reuse the existing handlers and stored-preference semantics. Do not introduce new storage keys.

## File and function implementation plan, after approval

| Path | Exact scope |
| --- | --- |
| `apps/web/src/components/SiteChrome.tsx` | `SiteHeader` only: disclosure markup, refs, state/lifecycle cleanup, route/breakpoint/outside/Escape closure, thin-line trigger and responsive settings presentation. Keep SiteFooter and AccountMenu internals untouched. |
| `apps/web/src/styles.css` | Public header/mobile disclosure selectors only, including compact viewport account presentation; update conflicting existing rules instead of accumulating another unbounded override block. Preserve palette, branding, page-transition, GoogleAction, workspace and Studio selectors. |
| `tests/e2e/mobile-navigation.spec.ts` (new) | Focused layout, route/href, disclosure accessibility, interruption, viewport, language/theme and guest/signed-in fixture regressions. No live OAuth or production accounts. |
| `docs/plans/feedcode-mobile-nav-v1*`, `docs/design/feedcode-mobile-nav-v1.html`, `docs/evidence/feedcode-mobile-nav-v1/**` | Approval receipt, proxy/actual screenshots, inventories, review cycles and completion evidence. |

Exclude App.tsx, AccountMenu.tsx, auth/backend/data/contracts, provider activation, CSS outside the header, routing semantics, production DNS/deployment, commits/pushes, dependencies, runtime resets and new standalone website/server.

## Impact, risks and trade-offs

MEDIUM UI/lifecycle risk: a shared public header affects all public/account pages, with overflow and focus regressions possible. Source and existing tests exclude Studio and practice workspaces; retain that boundary. Moving settings adds one menu-open step on mobile, gaining a readable header at320 px. The panel temporarily covers page content, matching the reference; no backdrop means background remains usable and can dismiss the menu. A desktop breakpoint change affects tablet presentation only, not route behavior. Fixed layout offsets and account popovers require verification, particularly with text zoom and landscape height.

No API compatibility, persistence, migration, billing, or security policy change. New event listeners/media-query subscriptions must clean up on close/unmount; avoid timeout completion races. Rollback only approved SiteHeader and header-specific CSS/test hunks, preserving prior Feedcode branding and unrelated concurrent edits; no blanket git restore or extra backup tree.

Alternative considered: only switch the grid to one column. This would leave the crowded header, ambiguous hamburger, and incomplete close/recovery behavior. Long-term extraction into a reusable navigation primitive is unnecessary for this scoped change.

## Acceptance and validation

- AC1(35%): HunpeoLabs-style full-width mobile disclosure, slender control, one-column rows and existing Feedcode colors; real application screenshots at320/390/768/1100 and desktop1101/1280/1440, VI/EN and light/dark.
- AC2(25%): All existing configured and fallback destinations/hrefs, active-route semantics, current preferences and guest/account access remain intact. No shared chrome on Studio/workspace; account popover stays visible.
- AC3(25%): Keyboard/Tab/Escape, outside close, route/history, rapid toggles, breakpoint resize, short/landscape scrolling, unmount cleanup and reduced-motion work; no hidden tabbable links, trap or focus stealing.
- AC4(15%): Relevant web typecheck/build/unit and scoped cross-browser navigation tests pass, product-content and motion reviews use current actual-app evidence, final implementation review loop passes with hashes bound to reviewed files.

Select universal, TypeScript, frontend HTML/CSS, web-app, accessibility, visual-design, product-content, animation-motion, concurrency and memory profiles. Reuse existing browser/emulator fixture ownership; coordinate signed-in fixture use first. Run scoped Chromium, Firefox and WebKit browser checks and axe; inspect console and animation reversal at normal speed/reduced motion. No physical-device performance, full-site readiness, live OAuth or deployment claim without separate evidence.

Plan-stage evidence cannot satisfy implementation acceptance. Novel behavior tests, actual application Product Language Gate and final implementation review remain NOT_RUN pending approval. Token usage and actual cost: Unavailable. Memory candidates: None.

Approval requested for FEEDCODE-NAV-001 v1 and the exact scoped files above. Repository policy `.ai/workflows/plan-existing-system-change.md:19` says “Stop and request developer-team approval”; its final paragraph says “Do not implement until explicit approval evidence exists.” No application edit has been made for this delta.
