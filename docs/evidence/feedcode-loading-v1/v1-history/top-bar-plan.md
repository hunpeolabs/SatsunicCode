# FEEDCODE-LOADING-001 · v1 · Design and integration plan

Date: 2026-10-14. Status: DESIGN_REVIEW; application implementation NOT_RUN.
Human request: “Design thêm loading bar cho toàn bộ project này”. The previous
mobile navigation approval does not approve this new loading lifecycle scope.

## Outcome and design

A thin mint loading language across the existing Feedcode web application.
Page-level waits use one 3px bar fixed at the top of the viewport. Section data,
commands, editor preparation and Run/Submit use the same visual treatment as a
4px inline bar near their existing status. Navigation, code input and safe
recovery remain usable while work is pending.

Primary reference: the current Feedcode design tokens in `styles.css:3713–3750`.
Dark mint `#65e7c2` on `#0c1517`, light mint `#08765d` on `#f2f7f5`.
Thin borders, no new font, logo, overlay, dependency or whole-site layout.
Layout variance 1/10 (no layout shift); motion intensity 2/10 (quiet feedback);
information density 2/10 (existing statuses carry meaning).

Interactive proxy: `docs/design/feedcode-loading-v1.html`. It embeds the actual
current local app in an iframe, with an explicitly labeled design control panel.
Controls simulate loading; they do not run code, save data or intercept requests.
This is a review artifact, not another product website or an implemented bar.

## Repository intelligence and current facts

HEAD: `6af34c133f01e566d25f0cd0142cc2e4c3eea3df` at initial inspection.
Gate: DEGRADED (both indexes stale, health passed). CodeGraph queried first for
Shell/Suspense and then nested loading components; CocoIndex queried second for
loading semantics. Critical claims checked in bounded current source reads.
Full index refresh deferred due a large concurrently changing worktree; no
claim of exhaustive provider/backend coverage. Confidence: high for inspected
frontend paths, medium for proposed complete integration until current owner
handoffs and the remaining foreground states are rechecked.

Observed stack: React 19.3, React Router 7.18, Vite 8.3, TypeScript 7, Firebase.
`createBrowserRouter` contains one catch-all Shell with descendant `<Routes>`
and React.lazy. Router `useNavigation` alone will not describe these lazy/data
waits. Pending state must come from the existing boundaries and resource state.
Shell's `<Suspense>` spans public, learner, Studio/admin and code workspaces.
LearnerLayout and AI Builder have inner Suspense boundaries. No startup byte
progress exists in the inspected API/client flows; percentage/ETA is unknown.

Worktree is dirty with concurrent backend, release, learner and content work.
Design owns only the new loading plan, proxy and its evidence. No application
file, config, manifest, provider, persistence key or peer-owned hunk is edited.
Local runtime for design: existing web app, development mode, loopback port5173.
No emulator started/reset/seeded. No production write or deployment.

## State and motion contract

| State                     | Visual and meaning                                                            | Lifecycle                                                           |
| ------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Idle                      | No global bar; no announced progress                                          | No pending token                                                    |
| Fast load                 | Suppress bar if work ends before160ms                                         | Cancel reveal timer                                                 |
| Pending                   | 32% mint segment sweeps across a muted track in1500ms                         | Indeterminate; no aria-valuenow, percentage or ETA                  |
| Complete                  | Remove semantic pending immediately; opacity fades120ms                       | Never hold navigation/data completion for animation; no fill-to100% |
| Error/offline/unknown     | Clear only the matching loading token; preserve actual error/recovery message | No success claim, auto retry or changed timeout                     |
| Overlap/handoff           | Keep visible while any matching operation is pending                          | Unique tokens; idempotent release; no flicker between nested loads  |
| Long wait, >5s            | Static mint segment and the existing contextual status                        | No prolonged sweeping; no artificial completion                     |
| Reduced motion/background | Static segment; no transition or sweep                                        | Equivalent pending semantics, pause background motion               |
| Cancel/route/unmount      | Release the matching token and all owned timers                               | Do not cancel backend jobs or discard drafts                        |

Global bar: `pointer-events:none`, top0/left0/right0, z80 above header70,
below existing toast11000/native dialogs. It must not take focus or block a
dialog. Inline bars reserve only4px with contextual margin; no skeleton that
replaces accessible inputs. Operation-specific status remains source of truth.
If existing local `role=status` already announces loading, the bar is decorative;
where none exists, add one localized polite status without repeating announcements.
`aria-busy` applies to the actual loading region, not all app controls.

## Inspected coverage and candidate edits after approval

| Surface                                     | Verified pending source                                                                               | Proposed integration and preservation                                                                                                                                                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial app startup                         | `apps/web/index.html` empty root; `src/main.tsx` createRoot                                           | Small static boot indicator inside root, replaced by first React commit; shared page loader continues any unresolved wait. Accessible HTML status and native reload link if entry never loads; no inferred error/percent, no CSP/config change |
| Every route                                 | `App.tsx` Shell Suspense at152; learner key at156                                                     | Provider/bar outside Suspense; fallback registers page pending. Preserve learner/workspace remount keys, router and errorElement                                                                                                               |
| Learner tabs                                | `features/learner/LearnerLayout.tsx:23`                                                               | Same page-pending fallback; keep LearnerNav mounted                                                                                                                                                                                            |
| AI Builder                                  | `features/Projects.tsx:214` inner Suspense                                                            | Register page pending, retain BuilderBoundary/retry and existing library layout                                                                                                                                                                |
| Published content                           | `studio/PublicContent.tsx` PublicationReader; PublishedCatalogLinks                                   | Page wait for reader; inline for catalog/pagination. Preserve absent/invalid/unavailable distinctions                                                                                                                                          |
| Published DSA                               | `workspace/PublishedDsaReader.tsx:78`; `AuthoredDsaWorkspace.tsx:57`                                  | Page wait for required problem; clear after published/absent/error/15s timeout; never change admission or artifact verification                                                                                                                |
| Editor preparation                          | `RecoverableCodeEditor.tsx:53`; `PublishedChallengeWorkspace.tsx:120`                                 | Inline bar only; keep writable textarea, recovery copy and drafts                                                                                                                                                                              |
| Studio opening                              | `studio/Studio.tsx:157`                                                                               | Page wait from actual ready/capability predicate; preserve permission checks                                                                                                                                                                   |
| Studio/learner resources                    | `studio/components/Management.tsx` ResourceState and useResource; Profile/ProgressDashboard consumers | Inline shared loader, retain existing error-before-loading priority, retry, pagination and content                                                                                                                                             |
| Studio editor/catalog/library/overview      | Direct loading branches in StudioEditor, StudioCatalog, StudioLibrary, StudioOverview                 | Replace loading presentation only; never infer durable save/publish from a click                                                                                                                                                               |
| Public community/company/compensation reads | Existing Companies, CompanyDetail, Salaries, CommunityContributions loading branches                  | Inline foreground read/pagination; retain empty/error and local messages                                                                                                                                                                       |
| Foreground save/upload                      | Management useCommand; AssetUpload `reading                                                           |                                                                                                                                                                                                                                                | a.busy`; community useAction; learner ProfileForm controls | Inline visual from existing busy state; retain validation, disabled rules, idempotency, unknown-ACK handling and readback |
| Run/Submit                                  | `workspace/DsaExecutionPanel.tsx` view.status + view.busy                                             | Inline checking/pending only; `unknown` stops motion and shows existing reconcile action. Do not poll, retry or send an execution from the loader                                                                                              |
| Assistant                                   | Existing sending state, streamed response and verification                                            | Small inline indicator only if real pending; preserve draft, stream/cancel and verification. No global bar for analytics or background subscriptions                                                                                           |

Candidate new shared files: `apps/web/src/components/LoadingBar.tsx`,
`apps/web/src/hooks/usePageLoading.tsx`, scoped `apps/web/src/loading.css`.
Startup integration additionally scopes the loading placeholder in
`apps/web/index.html` and the render handoff in `apps/web/src/main.tsx`.
Imports/call sites limited to the table above and verified matching async
branches. Implementation must make an exact file/hunk list before edits; any
unlisted behavior/API/config/persistence change requires a delta plan.

Shared provider aggregates explicit pending tokens. No global fetch/XHR/Firebase
monkey-patch, fake timer percentage, DOM scanner, request payload capture or
dependency. The page bar observes actual pending; inline indicators take a
boolean/status from the owning component. Existing async state owners remain
authoritative and retain their security and completion rules.

## Implementation sequence and risk

1. Confirm current owner/file handoffs for App, learner, Projects, DSA/Studio,
   Assistant and shared resource hunks; recheck source hashes before edits.
2. Implement shared visual and token lifecycle; unit-check overlap, timer cleanup,
   fast finish, failure, StrictMode and unmount with fake timers.
3. Integrate route/nested page waits, then inline resource/action waits within
   the approved table. Preserve all existing visible state and action meaning.
4. Browser-check controlled slow/cold loads, failed chunks/data, retries, rapid
   route changes, overlap, user editing while Monaco loads and unknown execution.
5. Review → fix approved findings → verify → fresh final implementation review.

Risk MEDIUM: a full-project visual request touches many lifecycles, with risk of
stuck bars, early dismissal, duplicate announcements and interference with
draft/auth/command state. Design artifacts are LOW risk and reversible.
Rollback: remove only scoped indicator integration/provider/CSS, restoring
previous loading markup. No data, provider or infrastructure rollback required.

## Acceptance and validation

- Shared Feedcode top + inline language covers the verified foreground loading
  surfaces above. Existing site is retained. No automatic production deployment.
- No fake percent/ETA or success; terminal/unknown states match real state.
- Bar follows actual pending, overlap and cleanup, with no input/focus blocking.
  -160ms anti-flash,120ms exit, static reduced/long-wait/background presentation.
- Desktop1440, tablet768, mobile390 and320; dark/light; VI/EN;200% text;
  Chrome/Firefox/WebKit in implementation, no CLS caused by top bar.
- Current contextual strings remain accessible. No repeated polite live messages.
- Application implementation checks: scoped unit lifecycle + browser regression,
  TypeScript, web build, formatting/diff check and product/motion/final review.
- Prototype validation is explicitly a proxy. Application integration, provider
  performance, physical-device/assistive-tech and production evidence NOT_RUN.

## Approval requested

Approve this design and frontend-only integration scope FEEDCODE-LOADING-001v1.
Repo rule: `.ai/workflows/plan-existing-system-change.md` — “Do not implement
until explicit approval evidence exists.” New approval must cover the loading
scope; older branding/navigation approval cannot be silently reused.
