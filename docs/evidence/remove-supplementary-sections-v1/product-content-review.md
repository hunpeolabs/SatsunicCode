# Product content review: supplementary section removal

Scope: remove the complete supplementary Published DSA catalog on `/roadmaps/dsa`, and appended AI Builder discovery overview on `/projects`. Cross-platform Feedcode web, English/Vietnamese. Audience: learners using the existing primary roadmaps. Apple-specific HIG compliance is not claimed; the repository's eight human-interface principles are applied to the web.

## Content and state inventory

| Surface | Removed content/states | Retained behavior |
| --- | --- | --- |
| PublishedDsaCatalogLinks mount | EN/VI catalog heading/accessible name, problem titles/outcomes/cards, loading label, empty/page-empty messages, failed-load text and Retry, invalid-publication warning, More problems, busy/disabled states | No component mount or component-owned catalog fetch on the roadmap. Main DSA roadmap and direct published URLs remain. No content records are deleted. |
| `/projects` DiscoveryOverview | AI Builder heading, introduction, Read the stage guides / Bài đọc theo từng bước, all generated stage-guide links | Main interactive AI Builder, stage content, projects/labs and direct guide routes remain. No replacement copy, count, or success claim is introduced. |

The removed loading/error/empty states belong to a removed feature block and are not concealed behind fake success. Existing main Builder unavailable/bundled-content messages remain visible when local backend reads fail. Consent, privacy, authorization and user data are unchanged by the removal.

## Principle evidence

| Principle | Status | Evidence |
| --- | --- | --- |
| Purpose | PASSED | Primary DSA Roadmap and AI Builder Roadmap remain rendered; requested supplementary blocks are absent. |
| Agency | PASSED | Existing primary controls and direct guide routes remain usable. A direct VI foundations guide was opened and read. |
| Responsibility | PASSED | No data deletion or false success; unavailable main Builder data retains its own explanation. |
| Familiarity | PASSED | Existing Feedcode navigation, locale controls and roadmap behavior remain. |
| Flexibility | PASSED | EN desktop and VI 390x844 views inspected. VI mobile DOM reports no document horizontal overflow on either affected route. |
| Simplicity | PASSED | Removes complete extra blocks, without an empty wrapper or duplicate heading. |
| Craft | PASSED | Current rendered/accessible trees inspected; titles, cards and guide-list heading absent; positive main-heading checks prevent blank-page false positives. |
| Delight | PASSED | Less supplementary content to scroll; no new interruption or animation. |

## Validation and limits

- Browser evidence: `output/playwright/remove-sections/{dsa-en,builder-en,dsa-vi-mobile,builder-vi-mobile,guide-vi}.png` in the original workspace. These are local Vite/emulator-mode observations, not production evidence.
- Direct guide heading `Hiểu AI agent` rendered. Primary main headings rendered while the removed heading/region counts were zero.
- Keyboard and assistive semantics: accessible-tree checks; no new control or live announcement added. Full screen-reader session NOT_RUN; integrated 200% text/390px coverage passed on all three engines; no broad WCAG certification is claimed.
- State-specific confirmation/destructive/permission/success copy: NOT_APPLICABLE, no such action was introduced.
- Units, numeric precision, currency, aggregation and timestamps: NOT_APPLICABLE to this deletion. Existing data display is unchanged.
- SEO metadata and server/no-JavaScript discovery content remain as described in the approved plan; this is a running-application UI removal.
- Original local removal checks: web TypeScript PASS; 64 discovery tests PASS.

Final integrated UI source: `4698b3e27c79d3a55fd2e0b9abf1cf975b5a014e306eecadd172a60c3633f57b`. `final-ui-proof.json` records fresh EN1280/VI390 observations, positive main headings, absent supplementary catalog/guide-list headings, no document horizontal overflow, and direct VI guide rendering. Screenshot bytes were inspected; raw local proof is retained outside Git. Real-app Chromium, Firefox and WebKit each passed four tests, including 200% narrow text and the unchanged direct URL/Run/Submit/reload flow.

Decision: current integrated-source product-content review PASSED. Local evidence does not establish production readiness.
