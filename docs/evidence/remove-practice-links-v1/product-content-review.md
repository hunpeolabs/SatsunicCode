# Product content review — REMOVE-PRACTICE-LINKS-V1

Reviewed 2026-10-13, web React interface, English and Vietnamese, existing Feedcode dark/light style. Apple HIG component contract: NOT_APPLICABLE (web); bundled human-interface principles applied.

## Verified scope and inventory

| Surface/state | Before | After | Evidence |
| --- | --- | --- | --- |
| Homepage/default | Open Practice / Vào luyện tập, arrow | Removed | home-en.png; browser.json home/mobile EN/VI |
| Lesson/default | Practice: Peak request window / Thực hành: Đỉnh lưu lượng yêu cầu | Removed action | source.patch |
| Roadmap/list | Open challenge / Mở bài thực hành | Removed action; challenge title preserved | source.patch; browser.json dsa-topic |
| Catalog, topic tables, saved items, progress/review/history | Linked original problem titles | Same localized titles as non-focusable plain text | NavigationLink; browser catalog-expanded; component rendering tests |
| Workspace/default | Previous problem / Bài trước; Next problem / Bài sau | Removed icon links and accessible labels | source.patch; direct workspace browser evidence |
| Workspace/reference content | Open the Feedcode exercise / Thử bài Feedcode đã biên soạn | Removed action | source.patch |
| Published challenge reader | ← Practice / ← Luyện tập | Removed back link; roadmap back link preserved for other kinds | PublicContent source.patch |
| Configured header/menu | Practice destination | Filtered, including subpaths/query/encoded/case variants | isPracticePath tests; mobile menu |
| Configured cards, Continue learning, Studio Open in app | Dynamic Practice destination | Titles retained; action-only buttons omitted | NavigationLink component tests and source tracing |

Audience: learners browsing roadmaps and their own history. Goal: remove entry links to Practice without deleting learning information. Titles, counts, statuses, privacy, units and backend source of truth remain unchanged. No new prose or translation. Direct routes remain available.

## States and meaning

Default, hover, focus: removed actions have no anchor, handler, tabindex, or button appearance; titles remain ordinary text. Loading/empty/error/offline/unauthorized states retain existing handlers and messages, including failed publication catalog loading observed locally. Success/save/destructive states: no changes. Personal data and account writes are unchanged. Zero/null/unknown, freshness and grading meanings unchanged. Authenticated records are covered by source tracing and the rendered NavigationLink proxy; no authenticated browser session was used.

## Human Interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Homepage retains Explore roadmap; Practice CTA removed |
| Agency | PASSED | Approved removal only; bookmark/status controls and direct routes preserved |
| Responsibility | PASSED | No false clickable titles or dead button controls; no claim of completion |
| Familiarity | PASSED | Native web anchors for other destinations, span for descriptive text |
| Flexibility | PASSED | EN/VI mobile menus and narrow layout checked; no overflow |
| Simplicity | PASSED | Unwanted entry actions removed without replacement prompts |
| Craft | PASSED | Dynamic paths, encoded/case/query variants and malformed encoding covered |
| Delight | PASSED | No interruption or animation added; existing Feedcode presentation retained |

## Platform and pattern checks

Labels/controls, inclusion/accessibility/localization, semantics/privacy, terminology, tone, brevity, target-platform fit and in-context verification: PASSED within the above evidence. Screen-reader tree shows plain catalog titles and no Practice entry links. Buttons/links to other app areas retain native roles. Alert/permission/confirmation/onboarding changes: NOT_APPLICABLE. Narrow/wide viewport evidence: 390x844 and 1280x720; EN dark and VI light checked. Text scaling and full assistive technology session: NOT_RUN (no new text/interactive controls; residual layout coverage limitation).

Decision: PASSED for the scoped removal. In-context proxy for private data destinations explicitly disclosed; source identities, titles, status and save behavior unchanged. Production/provider acceptance not claimed.
