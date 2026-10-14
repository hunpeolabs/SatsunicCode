# Product Content Review — ComingSoon reuse v2

Date/reviewer: 2026-10-13, Codex scoped review. Approved scope: `docs/plans/coming-soon-reuse-v2.md`; four groups of genuinely unfinished public surfaces. Audience: Feedcode learners. Primary task: understand unavailable content while retaining access to useful learning/navigation. Platform/locales: React web, en/vi. Apple human-interface principles are a quality reference; this is not an Apple-platform implementation and makes no current Apple HIG compliance claim.

## Verified context and content inventory

Source verified: null-version legacy roadmap branches; non-DSA Practice selections; Peak Requests Solution/Discuss; non-authored reference Solution/Submissions. PublishedRoute still handles valid publications before fallbacks. Titles, selectors, working DSA/AI Builder content, authored solutions, submission/login/error/retry flows and editors remain available.

| Surface/state | Previous content | Current content | Meaning / evidence |
| --- | --- | --- | --- |
| Five known roadmap fallbacks | Work in progress; No published assignments yet; practice-description fallback | Same track identity/description plus compact robot and Coming soon... / Sắp ra mắt... | Hardcoded null version; browser.json all five; publication.json validates published precedence |
| Five non-DSA Practice disciplines | Coming soon badge; inactive search/filter controls; Assignments/no published challenges | Track title/description and selector retained; compact robot/status replaces redundant status and unfinished body | browser.json all five; progress/error UI remains outside conditional |
| Peak Requests Solution/Discuss | No published content yet; Work in progress | Compact robot and shared localized status | browser.json tests both tabs, question/editor/submission login preserved |
| Non-authored reference Solution/Submissions | Coming soon / Sắp ra mắt | Compact robot and shared localized status | browser.json; authored Contains Duplicate solution/history not replaced |
| Shared presentation | Page-only h1/128px robot | Default page unchanged; optional panel h2/80px robot | browser.json checks default and panel sizes, semantic hierarchy and margin |
| Decorative robot | aria-hidden=true; focusable=false | Unchanged | No additional assistive string or focus stop; heading carries the status |

No new visible string is introduced beyond reuse of the existing Coming soon... / Sắp ra mắt... status. No launch date, notification, account-unlock promise, metric, unit or data freshness claim. Assumption: approved concise status is appropriate for the verified unfinished branches. Release date is unknown and omitted.

## State and semantic coverage

- Default unfinished states: PASSED, all four groups verified in rendered local pages.
- Loading, error, invalid/not-found, retry: preserved; publication.json exercises missing/valid/error with browser-only IO fixtures. Actual publication parser/router/render remain in use. These are not production or Firestore acceptance claims.
- Empty search, user submission sign-in, authored solution: PASSED as preserved real states, not mapped to ComingSoon.
- Auth behavior: component independent of session; no auth code changed. Real OAuth/authenticated provider testing NOT_RUN.
- Pending, disabled, success, offline/stale/partial, forbidden and destructive states: no new placeholder behavior; existing error/permission controls remain outside changed branches. No new persistence, data interpretation or mutation.
- Changes to removed controls: only search/difficulty inside non-DSA unfinished branches; the discipline selector remains usable and DSA restores working filters. Query state/hooks retained unconditionally.

## Human Interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | One accurate unfinished-content status; browser coverage of all four groups |
| Agency | PASSED | Select another discipline, return to DSA, switch tabs or edit code; preserved in browser.json |
| Responsibility | PASSED | No claim of launch date, successful save, auth unlock or grading; actual failures retain Retry |
| Familiarity | PASSED | Standard headings, buttons, selectors and tabs; panel uses h2 below existing page identity |
| Flexibility | PASSED | en/vi, light/dark, 1440/390 widths, 200% text, reference tab keyboard navigation |
| Simplicity | PASSED | Duplicate status/unfinished text and unusable non-DSA filters replaced with one shared status |
| Craft | PASSED | Current screenshots visually inspected; 32px inherited heading margin discovered, fixed locally, margin=0 asserted across eight combinations |
| Delight | PASSED | Reused friendly 80px robot in contextual panels; no added motion/interruption/dependency |

## Platform fit, design and pattern checks

Target-platform fit PASSED: semantic web markup, existing Feedcode tokens and navigation. Design read: quiet centered unfinished-content panel within the existing learning interface. Layout variance 2/10, motion 1/10 (static), density 1/10 for placeholder only. Default Interviews presentation unchanged. Shared CSS variants avoid duplicated robot artwork and avoid global style changes. No Apple trade dress or imported platform behavior.

Writing/labels, feedback level, permission/account meaning, inclusion, localization and brevity: PASSED within scope. Alerts, onboarding, destructive choices, metrics and data aggregates: NOT_APPLICABLE. RTL: NOT_APPLICABLE to supported en/vi. All eight principles, terminology, audience context, data/privacy boundaries, accessibility and current in-context verification: PASSED for local scope.

## Evidence and limitations

- `docs/evidence/coming-soon-reuse-v2/browser.json`: 88 passing checks; representative reference-panel matrix across en/vi/light/dark/1440/390; narrow Vietnamese dark additional roadmap/catalog/Peak Requests screenshots; 200% text; actual DSA and AI Builder routes retained.
- `publication.json`: three passing browser-only synthetic IO checks for valid publication precedence, missing-publication fallback and service-error Retry. No backend writes.
- Axe: zero violations / 11 applicable passes in the changed reference-body region (Vietnamese dark narrow). This is not whole-product accessibility certification.
- Screenshots: tab-en-light-1440, tab-vi-dark-390, peak-vi-dark-390, catalog-vi-dark-390, roadmap-vi-dark-390 and zoom under the same evidence folder; inspected current rendered layout.
- Native screen reader, additional engines, real OAuth, production performance and deployed-provider readback: NOT_RUN. No claim those gates passed.

Decision: Product Language Gate PASSED for approved local scope. Visual finding fixed: inherited reference h2 top margin; panel-specific reset verified. No remaining actionable product-content finding in executed checks.
