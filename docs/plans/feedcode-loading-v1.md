# FEEDCODE-LOADING-001 · v1.1 · Container loading

Date: 2026-10-14. Status: IMPLEMENTED v1.1; scoped local final review PASSED.

Human direction: “Nah làm.đơn giản theo style của feedcode hiện theo container
tùy nếu là page thì để giữa page và blur phía sau còn nếu là theo component
trong page thì nên để giữa component cha và blur phía sau component đó”.

This supersedes the edge-of-page bar and inline tracks from v1. The new direction
is one compact centered loader, scoped to the actual loading container.
The preceding rejected plan/review is retained under
`docs/evidence/feedcode-loading-v1/v1-history/`, not used as current evidence.

## Design contract

- Use the current Feedcode theme tokens, typography and thin borders. One126px
  loading capsule,12px radius,13px label,64px by2px indeterminate mint track.
- Page loading: center in the visible page, blur only its background4px.
- Component loading: center in its parent container, blur only its content4px.
  Other page content remains clear and available.
- Keep the loader sharp; place it beside the blurred content, never inside the
  element being filtered. No fake percentage, ETA, green success or new dialog.
- Preserve content/layout and drafts. Do not turn unknown/error into loading.
  Show the current error/retry immediately when real pending ends.
- For a genuinely blocking read, prevent interacting with unavailable content;
  keep navigation/recovery outside the affected container. Do not blur or inert
  editable code, Cancel, draft controls or other independent work during a
  background refresh, save ACK wait, streaming or Run/Submit polling.
- Reduced motion is a static track; normal motion1300ms. Stop sweeping after5s
  and in hidden tabs. No blur animation, animation-only delay or new dependency.
- If no prior page content exists during cold startup, do not invent a screenshot
  or read private data for the background. Show the same centered status on the
  actual page surface, without claiming meaningful content blur.

Primary reference: current `styles.css` Feedcode tokens; native web feedback
conventions. Layout variance1/10, motion intensity2/10, density1/10.

## Current source / impact

Intelligence DEGRADED: healthy stale CodeGraph and CocoIndex. CodeGraph first
verified Homepage/TrackSwitcher and Shell/Suspense; CocoIndex then located the
existing4px blur in Assistant styles. Current HEAD
`6af34c133f01e566d25f0cd0142cc2e4c3eea3df`. Bounded source confirmation, no
complete repository/provider impact claim. No index rebuild during concurrent WIP.

Observed: React19.3/Router7.18/Vite8.3/Firebase. Shell uses descendant Routes,
React.lazy and Suspense; useNavigation alone does not cover its load state.
LearnerLayout and Projects have nested Suspense. Loading, unavailable, missing,
invalid, unknown execution and retries already have distinct source states.

## File/function integration scope after approval

| Scope                        | Files / existing owners                                                                                                                        | Smallest proposed change                                                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared visual                | New `components/LoadingRegion.tsx`, `loading.css`                                                                                              | Explicit region/overlay and content children; page/component variants, inherited tokens, localized status; no DOM scanning in production                  |
| App startup/route            | `index.html`, `main.tsx`, `App.tsx` Shell Suspense                                                                                             | Same centered startup/fallback surface. Preserve router/keys/auth/analytics and errorElement; no global request interception                              |
| Nested learner/Builder pages | `features/learner/LearnerLayout.tsx`, `features/Projects.tsx`                                                                                  | Loading fallback inside current container; retain navigation mount, boundaries/retry and project identity                                                 |
| Published readers            | `studio/PublicContent.tsx` PublicationReader/PublishedCatalogLinks; `workspace/PublishedDsaReader.tsx`, `AuthoredDsaWorkspace.tsx`             | Required reader wait is page/reader scope; list wait component scope. Preserve current states and15s DSA timeout                                          |
| Studio/resources             | `studio/Studio.tsx`, `studio/components/Management.tsx`, direct StudioEditor/Catalog/Library/Overview waits; Profile/ProgressDashboard callers | Region chosen explicitly at the parent. Shared ResourceState must not silently overlay the wrong ancestor                                                 |
| Public lists/detail          | Companies, CompanyDetail, Salaries, CommunityContributions                                                                                     | Component-specific parent; keep existing content/error/paging and unrelated page usable                                                                   |
| Editor preparation           | RecoverableCodeEditor, PublishedChallengeWorkspace                                                                                             | Loading center only in the editor loader area; writable fallback textarea remains available and unblurred                                                 |
| Foreground commands          | Management useCommand, AssetUpload, community useAction, learner ProfileForm, DsaExecutionPanel, Assistant                                     | Loader in status/result region only. Keep save/reconcile/Cancel/code/draft semantics; do not cover whole editor/form/page during provider/background work |

Do not silently expand scope or touch persistence/API/auth/config/dependency,
backend/provider, Rules, deployment or compatibility keys. Implementation starts
with exact current file/hunk ownership and explicit state predicates; related
peer source may have changed since design. Medium risk for integration because
incorrect region/inert choices could obstruct recovery or editing.

## Reviewable prototype

`docs/design/feedcode-loading-v1.html` embeds the actual existing local website.
Page mode blurs the iframe surface; Component mode overlays only Homepage's
`.path-picker`, the real parent of TrackSwitcher. It reuses rendered theme tokens
and restores scoped inert/blur/status state on stop/switch/unmount. These DOM
preview additions exist only in the review iframe, not application source.
Production implementation will use explicit React region ownership instead.

The compact bottom toolbar is for reviewing/switching simulations only and will
not be shipped into product UI. VI/EN and reduced-motion controls affect only
this preview. Existing app language/theme preferences are retained.

## Acceptance / validation

1. Page loader centers in viewport; component loader centers exactly in its
   parent and stays bounded. Only the selected region blurs; loader stays sharp.
2. Current Feedcode dark/light tokens and short existing loading text are used.
3. Stop/switch/repeated actions restore content, inert and busy state; no duplicates.
4. VI/EN, narrow390/320, tablet768 and desktop; reduced motion; keyboard review
   controls and accessible status checked in the disclosed proxy.
5. After integration approval: meaningful region/lifecycle tests, slow/cold and
   failed chunk/data cases, editing/Cancel/unknown execution recovery, three-engine
   browser checks, typecheck/build and fresh product/motion/final review.

Application integration is complete with current evidence under
`docs/evidence/feedcode-loading-v1/implementation/`. Real assistive technology,
physical-device blur performance, provider and deployment remain NOT_RUN by
this loading task; production readiness remains NOT_READY.
Rollback affects only the loading presentation wrappers/CSS and restores prior
markup; no data/provider rollback. No deployment is included in this plan.

## Approval evidence and execution details

The human approved v1.1 in task 01a132d9-b654-7342-9496-4cd3947f0987:
“Apporved but đang tải phải hiện thị theo ngôn ngưz hiện tại user đang. Họn không phải hard code”.
Approval applies to this integration scope, with live selected-locale feedback.

Shared loading messages use existing VI/EN Text and LanguageProvider on each
render; changing language while pending does not restart the operation or timer.
Startup reads the same existing locale preference, defaulting to English on
missing/blocked storage. Its tiny classic script stays separate from the app
bundle; a unit assertion keeps its two caption translations aligned. Helpers loading-messages.ts, locale-preference.ts and
public/loading-bootstrap.js support this requirement. The i18n.tsx initializer reuses
the helper without changing preference keys or the before-change event.

LoadingRegion clones an explicitly selected DOM container and appends a sharp
sibling overlay; nested loaders are suppressed. No production DOM scanning or
blanket inert behavior. Page overlay is portaled to body; component overlay is
bounded to its owned read/result container. Initial LoadingState surfaces have
no fabricated previous content. Preserve error priority, stale request guards,
timeouts, identity, read/write calls and all existing enabled/disabled rules.

Exact presentation-only consumers include the planned scopes above plus
existing Account reads, learner StateNotice/read lists, community Forms/helper
pending status, workspace SubmissionHistory/CloudDraftControls and legacy
Practice/ReferenceProblem editor fallbacks. These are the same project-wide
pending states already covered by the approved reader/editor/command scope.
Only pending markup and necessary loading imports/wrappers change.

React Router retains the previous page during a suspended transition. App's
explicit lazy route imports therefore register their pending pathname in
components/route-loading.ts; useSyncExternalStore also subscribes to router
location to hide cancelled-navigation feedback immediately. This covers the
already-approved route pending state without replacing navigation, changing
route keys, intercepting requests, or restarting imports on locale changes.

Focused tests own tests/e2e/loading-region.spec.ts, its fixtures/loading-region
files and tests/unit/loading-region.test.ts. Browser configuration/output is
task-local, no shared configuration or emulator changes. Local build/typecheck,
VI/EN live switching, storage fallback, scoped blur, retained code/Cancel/error,
three engines, responsive and reduced-motion checks precede fresh reviews.

Intelligence remains DEGRADED (healthy stale indexes, source verified). The
approval validator requires READY despite the repository workflow allowing
DEGRADED. Record that tool limitation rather than reporting a false READY.
