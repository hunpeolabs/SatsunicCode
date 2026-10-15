# Code quality and quality gates — AI-BUILDER-v1

## Evidence and scope

Approved read-only `/projects` roadmap plus original bilingual 01–04 content; existing projects retained, no deployment. Approval: `docs/plans/ai-builder-v1-approval.md`. The source baseline is commit `d72dfb0605416752da8590206e33a932a673e9c0` with substantial pre-existing/concurrent WIP.

Repository Intelligence Gate: DEGRADED, CodeGraph 1.5.0 and CocoIndex installed; latest both stale; CodeGraph healthy, CocoIndex unhealthy. One refresh was attempted. Fresh CodeGraph structural/caller query, CocoIndex approval/DSA semantic query, targeted source, compiler and tests supplement the indexes. DEGRADED is not a clean repository-readiness result.

Detected stack: TypeScript 7, React 19.3, Vite 8.3, Node 25.9 (repo requires >=22.12), Vitest 5, Playwright 1.63, native CSS. Public responsive web educational content. No new dependencies or database/API contracts are introduced by this task.

Selected profiles: universal, typescript-javascript, frontend-html-css, web-app, visual-design, product-content, seo-geo. Motion reviewed against animation-motion for reused viewport/rAF, existing page transition and reduced-motion styles. Shared DSA viewport is unchanged. AI Builder retains its gesture/lifecycle implementation in an isolated adapter, shares zoom math and adds focus panning; the adapter comparison verified the retained logic is byte-for-byte identical.

## Architecture and implementation review

- Projects mounts a separate lazy-loaded course component; private ProjectDetail and ProjectWorkPanel/OwnProject code are preserved byte-for-byte against the task baseline. The authored curriculum does not eagerly load through those paths.
- Domain holds typed static stages, source references and search; original lessons are separate content. UI state is page-local. Known stage IDs are validated before rendering; React escapes text. Search does not execute input.
- Optional branches have phase 6 and valid parents. Filtered maps draw only edges whose endpoints are shown; prerequisites remain suggested rather than locked. No invented progress is displayed.
- Native dialog cleanup restores body scroll, viewport position and the initiating control. Explicit click target fixes Safari's mouse-focus convention. Copy feedback is invalidated on context change/unmount. The feature-local viewport adapter cleans listeners and animation frames; no backend state is attached.
- External references use official HTTPS origins and safe new-tab relations. Prompt copying is the only introduced external browser action; there is no provider execution, data upload or secret access.
- SiteChrome ownership is limited to the project-label mapping/footer. Concurrent navigation changes, App and global brand styles belong to peers and were preserved. Custom published navigation names remain unchanged.
- Observability: honest inline loading/error/copy feedback and page-error assertions. No new telemetry or personal-data logging. WebKit local emulator stream errors are strictly identified and annotated, not reported as successful backend verification.

## Quality gate table

| Gate | Status | Evidence or rationale |
| --- | --- | --- |
| Compilation | PASSED | TypeScript noEmit and Vite web build, `checks.json` |
| Unit/regression tests | PASSED | 26/26 in catalogue, graph viewport and three Studio domain/UI suites |
| Integration tests | NOT_APPLICABLE | No backend/storage/API changes. Anonymous local browser reads do not establish provider or private-project integration. |
| Static analysis / formatter | PASSED | TypeScript and scoped Prettier check; no new lint tooling installed |
| Architecture | PASSED | Lazy boundary, source dependency review and preservation hashes |
| Language/version profile | PASSED | TypeScript/React conventions and supported repo runtime reviewed |
| Platform/domain profile | PASSED | Responsive web, native controls, keyboard and modal semantics |
| Public SEO/GEO profile | PASSED for scoped claims | Existing `/projects` route preserved; no certificate/production readiness promise or new structured data. Crawler/indexing behavior NOT_VERIFIED. |
| Visual design / product content | PASSED | Current eight-principle product review, 40 behavior passes / 2 intentional skips, 33 final CSS regression passes and rendered screenshots |
| Motion | PASSED within scope | Reused bounded viewport/rAF and cleanup; CSS reduced-motion override; no new decorative animation |
| Security | PASSED within scope | Input whitelisting, escaped text, official-link allowlist, clipboard-only action, unchanged authorization/rules |
| Database migration | NOT_APPLICABLE | No schema, persistence or migration added |
| API compatibility | PASSED | No public/backend contract changed; legacy project-tail and store implementation unchanged |
| Observability | PASSED within scope | User-visible status and recovery; no new PII logging or analytics |
| Diff self-review | PASSED | Scoped files and callers reviewed; unrelated WIP not attributed to this task |
| Final implementation review | PASSED | Cycles 1–2 BLOCKED; fresh cycle 3 passes seven dimensions against current evidence |
| Deployment / rollback | NOT_RUN | User explicitly requested no deployment. Source rollback is limited to owned files/hunks; no data migration. |

## Findings and fixes

1. Medium — accent-on-tint measured 4.41:1 during a Chromium scan. Darken AI Builder text through a scoped token mixture; do not modify shared branding.
2. Medium — Safari did not focus a mouse-clicked stage button, so activeElement was the wrong restoration target. Store the event's initiating button explicitly.
3. Medium — pending clipboard result could appear after switching prompt context. Invalidate its operation ID and test delayed resolution.
4. Low — verbose overview, untranslated jargon and tight heading tracking. Remove hero, then remove About/experience and List per the latest human request; rewrite VI titles/outlines/pilot prose and reset map-title letter spacing.
5. Low — test CDP event type was too broad. Use supported literal union; TypeScript verified.
6. Medium — native Tool select popup was offset and inconsistent across engines. Replace with directly selectable Claude Code / Codex buttons, equal width and at least 44px height; prompt behavior and pressed state are covered in every matrix entry.
7. Medium — after List removal, optional stage 13 could receive focus while entirely clipped at 320px in all three engines. Add local focus panning and use overflow:clip to prevent conflicting native canvas scroll; all 14 nodes must become visible via keyboard without resetting zoom. Keep the protected DSA hook unchanged.
8. Medium — native WebKit history/dialog cleanup can overwrite restored focus. Close the controlled dialog only during route cleanup, and guard a next-frame restoration against a newly opened dialog, deliberate focus elsewhere or unmount.
9. Medium — focus panning also ran on mouse-down, shifting pointer interaction in Firefox. Restrict automatic panning to focus-visible keyboard focus; verify that mouse-down does not move the map before dragging, drag cancels modal activation and the next click opens the stage.
10. Low — overflow:clip removed the prior formatting context and let the map world margin collapse, shifting its title/height by 20px. Add display:flow-root and rerun all 33 affected layout/gesture/keyboard/text scenarios after the passing 40/42 behavior suite.
11. Test harness — rAF reads, Firefox float/CSS serialization, offscreen zoomed nodes and offscreen touch coordinates caused invalid assertions. Await viewport output, compare numeric transforms with precision and bring the canvas into view. A scan caught the inherited 150ms page entrance mid-fade, so assert settled opacity before measuring contrast. WebKit uses Option-Tab for buttons under the host macOS keyboard setting; the keyboard assertion still requires every stage and reset control. The shared DSA hook was not changed to satisfy tests.

Missing evidence/limits: physical hardware gesture tests, full VoiceOver/NVDA review, real Helpdesk implementation, provider execution, old authenticated project-submission E2E and deployment. Existing editor/Firebase build-size warnings remain. The roadmap chunk is separately lazy-loaded. No unresolved in-scope security or data-integrity defect is currently known from the executed review; this is not a repository-wide security audit.

Memory candidates: None. Token usage and actual/API-equivalent cost: Unavailable; no stable provider usage metadata exposed.

Final local review decision: PASSED (fresh serial cycle 3; no separate reviewer agent). Production readiness: NOT_READY (no deployment requested, dirty concurrent worktree and provider/live checks absent).

Verification history: earlier passing 37-test candidate was superseded by the latest map-only request. Exploratory all-stage focus checks exposed hidden stage 13; cycle 2 blocked handoff. The first adapter run passed 37 but had three WebKit failures. After settled-animation measurement, guarded native focus recovery and Option-Tab coverage, focused WebKit checks passed 3/3 and the complete behavior suite passed 40 with two intentional clipboard skips; the final CSS-only formatting-context correction passed all 33 affected scenarios. A subsequent complete run passed 39 with one Firefox gesture failure; keyboard-only focus panning and a stationary mouse-down assertion corrected it. No retry/flaky success is reported. Exact run details and annotated emulator errors are in checks.json.
