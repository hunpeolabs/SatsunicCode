# Feedcode account and settings refresh — v1

Status: APPROVED by the user in this chat, 2026-10-15: "Aproved"; additional requirement to handle happy/bad cases, performance, network and function-call failures without misleading customers.

Approval refinement: add account-scoped resilient reads in `useLearnerData.ts`, a small `account-read.ts` utility, read-specific notices in `StateNotice.tsx`, and opt in from `Profile.tsx`/`ProgressDashboard.tsx`. Cover timeout, retry, malformed response, permission failure, retained/stale data and duplicate requests in focused unit/E2E tests. Preserve mutation receipt/idempotency logic and all backend contracts. Existing shared-hook callers outside account pages keep their current behavior. NeetCode signed-in reference remains unavailable; implement the approved Feedcode composition and disclose fidelity as unverified.
Request: improve the content of all account/settings tabs using NeetCode's arrangement while retaining Feedcode's visual style; remove My Progress from Community.

## Repository intelligence brief

- Inspected HEAD: `04c669b6517e28c2d30a3189e286c2dedb76be65`; shared worktree contains unrelated changes, including existing E2E modifications. Recheck exact files before edits; preserve other work.
- CodeGraph and CocoIndex health checks passed, but their worktree metadata is stale: DEGRADED. Structural and semantic queries were run; critical conclusions below were checked against source. This is bounded impact analysis.
- Shared repository-map/build-test documents are placeholders. Commands and stack were verified from package manifests: React 19, TypeScript 7, Vite 8, Firebase 12, npm workspaces, Vitest and Playwright.
- `App.tsx` routes `/account/*`, `/settings`, and `/progress` through `LearnerLayout`.
- `LearnerNav.tsx` exposes Profile, Progress, Saved problems, Submissions, Settings. Assumption: these are the tabs meant by the request.
- `Account.tsx` renders preferences and paginated owned saved/submission lists. Preferences persist in browser storage; list loading guards against identity replacement and stale responses.
- `Profile.tsx` loads the learner dashboard and opens `ProfileForm`. `/progress` combines `ProgressDashboard` and `VersionedProgress`.
- `SiteChrome.tsx` includes My Progress in the desktop Community dropdown and the corresponding mobile navigation list. Account navigation separately provides Progress.
- Feedcode's effective tokens are the final `--fc-*` declarations in `styles.css`, not the older blue declarations: dark background `#0c1517`, surface `#111e20`, mint accent `#65e7c2`; light background `#f2f7f5`, accent `#08765d`, Inter/system fonts.

## Reference evidence and limitation

NeetCode was opened in Chrome. It shows Sign In; a direct visit to `/settings` returned to the homepage. Its signed-in Settings composition has NOT been verified. Do not claim pixel parity or invent its private tabs. A user-provided screenshot or user-completed sign-in would be needed to establish exact reference fidelity. Subsequent approval accepts the Feedcode composition with this limitation disclosed.

## Proposed implementation

1. Use the verified NeetCode account composition as the layout reference once available. Reimplement with Feedcode components and existing design tokens.
2. Give the account pages a consistent, compact content width, aligned headings and navigation, restrained dividers, and clear selected/focus states. Keep all five current destinations.
3. Profile: align avatar, identity, edit action, account details and learning information into coherent sections. Preserve profile edit/save behavior and truthful metric labels.
4. Progress: apply the shared spacing and typography to existing sections; retain the distinction between self-reported progress and graded results, plus existing data sources.
5. Saved/Submissions: align search, row labels, metadata, actions and pagination; present loading, empty and failure states consistently. Preserve owner isolation and pagination semantics.
6. Settings: group Language, Appearance and Code editor into compact label/description/control rows; preserve immediate browser-local persistence and failure feedback. Use existing light/dark themes.
7. Remove the `/progress` item from Community desktop and its mobile navigation counterpart. Keep `/progress` and account-tab access available; no progress data deletion.

## File-by-file scope

| File | Intended change |
| --- | --- |
| `apps/web/src/features/learner/LearnerLayout.tsx` | Shared account content shell and heading placement |
| `apps/web/src/features/learner/LearnerNav.tsx` | Tab presentation, preserving routes and current-page semantics |
| `apps/web/src/features/learner/learner.css` | Scoped account layout, compact sections, responsive and focus states |
| `apps/web/src/features/Account.tsx` | Preferences and saved/submission presentation; preserve loadPage and identity guards |
| `apps/web/src/features/learner/Profile.tsx` | Profile presentation only; retain existing edit/save flow |
| `apps/web/src/components/SiteChrome.tsx` | Remove Community/mobile My Progress links |
| `apps/web/src/styles.css` | Only narrowly scoped legacy account selectors if required; reuse effective Feedcode tokens |
| `tests/e2e/account-v10.spec.ts`, `shared-layout.spec.ts`, `mobile-navigation.spec.ts`, `profile.spec.ts`, `progress.spec.ts` | Minimal affected assertions, preserving concurrent edits |
| Task-specific design/evidence files | Reference comparison, screenshots, content review and final review |

Progress styling must stay scoped to the learner surface. If changes to shared Studio components or persistence prove necessary, return with a delta plan.

## Impact, risks and boundaries

- Moderate UI regression risk: shared CSS, mobile layout, translated labels, tab semantics and form focus. Scope selectors under account/learner containers.
- Existing backend, authentication, schemas, data contracts and persistence are outside the change. No dependencies, deployment or release changes.
- Preserve session recovery, anonymous access to browser preferences, loading/error states, local storage failures, owned-data boundaries and drafts.
- Alternative: restyle only the three preference rows. Rejected as insufficient for the request covering all tabs.
- Rollback: revert only this task's reviewed source diff; never reset the shared worktree.

## Acceptance and validation after approval

- All five account tabs visibly use consistent Feedcode styling; desktop and narrow mobile, both themes and Vietnamese/English are checked in context.
- NeetCode comparison explicitly distinguishes observed reference details from Feedcode adaptations.
- Community no longer lists My Progress; account Progress remains reachable.
- Verify preference persistence after reload, storage failure feedback, profile edit/save/cancel, keyboard focus, long content, saved/submission empty/error/pagination and owner change handling.
- Run the relevant existing Playwright account/profile/progress/shared-layout/mobile-navigation coverage on isolated local fixtures; use existing accessibility checks. Run TypeScript and web build; report unrelated failures separately.
- Apply `write-product-content` and the product-content review template to every changed string/state, with all eight principles and in-context evidence. Apply the mandatory final implementation review after edits and checks.

## Current completion report

- Investigation and implementation plan: complete within the bounded source scope above.
- Signed-in NeetCode reference: NOT_VERIFIED.
- Application edits: implemented under the recorded human approval.
- Current checks and review: see `docs/evidence/account-settings-refresh-v1/REPORT.md`; source hashes and latest results accompany it.
- Production readiness: NOT_READY; no deployment requested.
- Token usage and actual cost: Unavailable.
- Memory candidates: None.

Implementation safety refinement under the approved failure-handling requirement: validate the older progress response at the account boundary, and validate profile-save acknowledgements before clearing the existing retry receipt. Invalid acknowledgements keep the original receipt ID and never show saved success. ProfileForm conflict-recovery reads use the read deadline and read-specific copy. No mutation is retried automatically.
