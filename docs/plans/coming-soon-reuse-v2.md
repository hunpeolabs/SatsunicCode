# SATSCODE-COMING-SOON-REUSE-v2

Status: PLAN_READY / AWAITING_HUMAN_APPROVAL. Date: 2026-10-13 (America/Chicago).

## Outcome and repository intelligence brief

Reuse the existing robot/status for genuinely unfinished public surfaces. Do not confuse missing user records, sign-in/authorization restrictions, request failures or unavailable execution providers with an unfinished feature.

Gate: DEGRADED. CodeGraph structural and CocoIndex semantic MCP queries succeeded; local checker reports stale metadata, CodeGraph health passed and CocoIndex CLI health failed. Critical facts verified in current source. Base commit: d72dfb0605416752da8590206e33a932a673e9c0; worktree contains unrelated WIP. No linked issue supplied. This is a bounded public-source inventory, not a production audit or complete repository certification.

## Verified candidates and exact scope

| Surface | Current evidence | Proposed change |
| --- | --- | --- |
| Five roadmap fallbacks | catalog.ts gives null version for ai-engineer, cybersecurity, web-developer, mobile-developer, game-developer; Roadmap.tsx shows Work in progress and No published assignments yet | Keep track identity, replace unfinished body with the shared robot/status. Preserve unknown-track not-found and PublishedRoute precedence for genuinely published content. |
| Five non-DSA Practice discipline selections | PracticeCatalog.tsx has readiness Coming soon, search/difficulty controls and hardcoded no-published-challenges branch | Keep discipline selector and title so users can return to DSA; replace redundant readiness, inactive filters and unfinished body with shared compact placeholder only for non-DSA selections. Preserve DSA filtering/no-results and published challenge links. |
| Peak Requests Solution/Discuss tabs | Practice.tsx hardcodes No published content yet + Work in progress | Replace only these two tab bodies with shared compact placeholder; retain question, draft editor, submission history and run/submit messages. |
| Reference-problem unfinished tabs | ReferenceProblem.tsx final tab branch hardcodes Coming soon for non-authored reference Solution/Submissions tabs | Replace only this branch with compact shared placeholder. Preserve authored Contains Duplicate solution and actual authored submission history. |

Already covered: `/interview-board` and `/org` share InterviewWorkspace, so both already render ComingSoon. No additional implementation needed there.

Not candidates: real 404/not-found; company/review/salary/progress empty data; account sign-in/access states; saved drafts; offline/error/retry states; published catalog empty/error states; runner unavailability; Google or Ask provider failures. DSA and `/projects` AI Builder have actual source content and interactions, despite work-in-progress labels; do not replace the whole pages. Homepage upcoming-track labels are navigation context and remain useful.

## File-by-file implementation plan

1. `apps/web/src/components/ComingSoon.tsx`: add optional page/panel presentation with default unchanged for Interviews; panel uses h2, page uses h1. Reuse the exact same artwork and localized status, no copied robot markup or new dependency.
2. `apps/web/src/components/ComingSoon.module.css`: add compact panel spacing/min-height suitable for a split editor pane and catalog body. Existing Interviews size/spacing unchanged. Theme tokens, responsive wrapping and no added motion.
3. `apps/web/src/features/Roadmap.tsx`: render the panel for known tracks with null version; preserve published routing, DSA and not-found behavior.
4. `apps/web/src/features/PracticeCatalog.tsx`: conditionally render compact placeholder for non-DSA discipline selection; keep selector/identity and DSA behavior. No new data readiness inference or server-side availability flag.
5. `apps/web/src/features/Practice.tsx`: replace two hardcoded unfinished tab bodies only.
6. `apps/web/src/features/ReferenceProblem.tsx`: replace final unfinished-tab branch only.
7. `docs/design/` and `docs/evidence/`: record current product-content review, screenshots, scoped candidate hashes, review/report and executed validation.

## Impact and trade-offs

Low technical risk; reversible presentation changes. Primary regressions: masking published content, hiding usable controls, duplicate h1 in panels, excessive vertical height, treating an empty/error state as unfinished. The exact branch conditions above avoid those changes. Existing hooks must remain unconditional. No schema, backend, API, auth/security, persistence, tracking, config, dependency, deployment, commit or push changes. Preserve unrelated WIP using pre-edit file snapshots and scoped diffs.

Alternative: add robot only and leave redundant empty text/filters. Recommended: replace only verified static unfinished branches, using compact mode for contextual panels. Do not use a global text-match substitution or generic global error replacement.

## Validation and gates after approval

- Strict TypeScript and frontend build; scoped diff and React review.
- Render all five roadmap fallbacks and invalid-track not-found; verify published-route precedence using an isolated browser fixture if needed.
- Switch all five non-DSA Practice disciplines, return to DSA, exercise DSA search no-results and direct catalog/challenge routes.
- Check Peak Requests question/solution/submissions/discuss and reference question/solution/submissions; preserve Contains Duplicate authored solution and real history/error messages.
- English/Vietnamese, light/dark, narrow/wide, 200% text, keyboard tab switching and no overflow; scan changed regions for accessibility. Verify Interviews regression.
- Apply product-content, visual-design, universal, TypeScript/HTML/CSS/web profiles. Product principles: Purpose/Simplicity via one accurate status; Agency via preserved selectors/navigation; Responsibility via no launch date or sign-in promise; Familiarity via native headings/tabs; Flexibility via locale/theme/width; Craft via rendered checks; Delight via the existing small robot. Planned, not passed evidence.
- Mandatory final-implementation-review and quality/completion report. Implementation and checks: NOT_RUN pending scope approval. Production: NOT_VERIFIED. Memory candidates: None.
