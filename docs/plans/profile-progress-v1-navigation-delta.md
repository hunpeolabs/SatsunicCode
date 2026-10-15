# SATSCODE-PROFILE-PROGRESS-v1 — navigation and sign-in delta

Status: PLAN_READY / AWAITING_DELTA_APPROVAL. Date: 2026-10-12.

## Requested result

Human request: account tabs should switch consistently with light, smooth transitions; center the signed-out surface; use an attractive Google button with the real logo; remove unnecessary explanatory text. Original end-to-end persistence work remains active.

Reviewable prototype: `docs/design/profile-progress-v1-navigation.html`. This is a standalone design demonstration, with no authentication, persistence, or measured application performance claim.

## Evidence and cause

- Repository Intelligence Gate: DEGRADED after concurrent worktree edits. Both tools healthy, metadata stale. CodeGraph queried Shell / GoogleAction / SiteHeader / LearnerNav, then CocoIndex queried lazy-route / Suspense / transition behavior; important conclusions verified in current source.
- Actual signed-out local UI, viewport 655 px: Progress account tabs y=233.64, Profile y=202.20, a 31.44 px shift. Progress has an extra introduction above tabs, Profile does not. Saved/submissions/settings also use a different width container.
- Browser-observed first navigation Progress → Profile temporarily replaces the whole page/tab area with Loading. Source: `main key={location.pathname}` remounts Suspense on each route. This defeats stable-boundary continuity; lazy pages load at different speeds.
- Current CSS animates the entire page (including tabs) for 180 ms, opacity .65 → 1 plus translateY(4px). Workspace routes already use a separate fade. These are source observations, not a performance trace or proof of frame rate.
- GoogleAction uses a text-only button, calls the existing requestGoogle/One Tap flow or an environment-unavailable toast. No logo. Its shared callers include roadmap, company/community, Studio and account surfaces.
- Stack verified: React 19.3.0 / React Router 7.18.4 / existing CSS motion. No new dependency needed.
- Branding owner handed off App route-transition hunk and the existing page-transition CSS hunk; brand tokens/logo styles remain frozen. DSA owner retains editor/workspace files. No runtime restart/reseed needed.

## Concrete design

1. Keep one consistent heading region and account tab strip across Profile, Progress, Saved, Submissions and Settings. Same container width, baseline, padding and mobile horizontal overflow behavior; active tab remains readable. Remove the introductory paragraph above the Progress tabs.
2. Keep the shell and Suspense boundary mounted. Key the resolved content by route, not `main`. Give the account family a persistent LearnerLayout with header/nav outside its content transition. Preserve the current router, auth, noindex cleanup, unsaved guard and workspace lifecycle.
3. Fade only newly resolved account content, 140–160 ms with a gentle ease, no translate/scale/blur or delayed exit. Existing common page motion uses the same light fade where appropriate. Navigation and input proceed immediately. Reduced-motion disables motion; interrupted/repeated navigation does not queue animations. Do not add View Transitions or an animation library.
4. Use a centered sign-in area with a compact bordered card, max-width 480 px, generous balanced whitespace and a stable reserved content region. On narrow screens keep 20–24 px insets and allow text wrapping. No decorative illustration or extra CTA.
5. Copy: **Save your progress** / **Lưu tiến độ của bạn**; one line **Sign in to sync your learning.** / **Đăng nhập để đồng bộ việc học.** For Profile/Saved/Submissions use a short relevant title and one explanation. Keep privacy/error meaning when material. Button remains **Continue with Google** / **Tiếp tục với Google**.
6. Use the current official multicolor Google G, preserve its aspect/colors, a 20 px icon, proper spacing, white/official dark button color, thin border, 44–48 px touch target and visible keyboard focus. The downloaded official asset in the prototype comes from [Google Identity branding guidelines](https://developers.google.com/identity/branding-guidelines). No imitation letter G or recolored logo. Keep the current GoogleAction handler/readiness toast unchanged; no new SDK, scope, popup policy, auth credential, redirect or paid call.

## File-by-file implementation

| Path | Change and preserved behavior |
| --- | --- |
| `apps/web/src/App.tsx` | Stable main/Suspense; persistent account layout route group and content entry boundary. Preserve all routes, workspace state ownership, existing private robots cleanup, branding and Studio behavior. |
| `apps/web/src/features/learner/LearnerLayout.tsx` (new) | Shared heading/tab region and keyed account content; no account data reads or auth decisions. |
| `apps/web/src/features/learner/LearnerSignIn.tsx` (new) | Centered private-area signed-out card; localized concise copy; uses existing GoogleAction. |
| `apps/web/src/features/{Account,Progress}.tsx` | Compose common layout and guest card; preserve settings, pagination, session readiness and signed-in components/UID fences. |
| `apps/web/src/features/learner/{LearnerNav.tsx,learner.css}` | Stable nav layout, fade, guest card, responsive/focus/reduced-motion styles. |
| `apps/web/src/components/GoogleAction.tsx` | Visual logo/button class only; retain click handler, children/accessibility names, caller className and environment-unavailable toast. |
| `apps/web/src/styles.css` | Only page-transition / Google button selectors; preserve Feedcode palette and other shared WIP. |
| `apps/web/public/brand/google-g.png` (new) | Official Google Identity asset with source attribution; no generated/recolored logo. |
| `tests/e2e/{profile,progress,page-transition,shared-layout}.spec.ts` | Relevant account-tab alignment, signed-out copy/logo, cold/warm and rapid navigation, keyboard, reduced-motion, history and workspace draft continuity checks. |
| `docs/plans/profile-progress-v1*`, `docs/design/profile-progress-v1*`, `docs/evidence/profile-progress-v1*` | Approval, copy/state inventory, visual/trace evidence, independent review and completion report. |

## Risk and verification

MEDIUM UI/lifecycle risk; HIGH existing private-account integrity remains protected. Stable layout must not retain previous user's data, replace draft guards, or preserve obsolete editors between different problems. Key the intended content boundary and verify account switching plus workspace navigation.

Run typecheck/unit/build, scoped profile/progress and shared navigation regressions on Chromium/Firefox/WebKit. Verify VI/EN, light/dark, 390/768/1280/1440 and 200% text. Measure tab positions before/after; check lazy loading, rapid repeated tabs, history back, reduced-motion, focus, unavailable sign-in and rejected login. Collect a short browser trace for slow/cold route navigation and distinguish trace measurements from visual impressions. Physical-device smoothness remains NOT_RUN unless tested.

The previous browser E2E rerun command was denied execution permission. Its new run is NOT_RUN; do not bypass that denial. Request restored execution permission for the local demo-only browser verification when the approved implementation is ready.

Apply product-content, animation-motion, web-app, frontend HTML/CSS, TypeScript, concurrency and privacy profiles. Final independent review → approved fixes → verification → re-review is mandatory. No production readiness or universal smoothness claim from CSS/source inspection.

## Trade-offs and rollback

A stable shell plus short content fade reduces visual discontinuity while maintaining immediate interaction. It does not eliminate slow data/provider responses. A persistent account layout needs more careful lifecycle tests than changing a duration. Considered only shortening the current animation; rejected as insufficient because it leaves the remounted boundary and 31 px tab shift.

Rollback the layout/motion presentation to the prior UI; retain all private data, auth/One Tap behavior, Rules, callables and progress semantics. No backend/schema/runner/Studio feature expansion, dependency, deployment, commit or push is included.

Approval requested: the exact delta above, including the shared App route lifecycle, GoogleAction visual treatment and focused common CSS. The original v1 approval remains valid for its separate implementation scope.
