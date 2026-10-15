# Product Content Review — Feedcode discovery V1

Date: 2026-10-14. Reviewer: implementing agent self-review; no independent-human usability claim.
Scope: shared discovery catalog/model/head/resolver, DiscoveryGuide/Overview, locale-aware navigation and 404/503 recovery. Audience: EN/VI learners discovering original DSA and AI Builder material. Purpose: make useful public reading reachable and accurately described while retaining existing maps and privacy boundaries.
Platform: responsive web, React/Vite/Firebase, dark/mint Feedcode. Apple-only controls and expression are not used; the eight human interface principles are applied as a web quality reference. This does not claim Apple-platform HIG certification.

## Evidence and inventory

`product-content-inventory.json` contains every static EN/VI title, description, heading, paragraph, link label and error/shell string from the compiled source used in this review. Existing curriculum is reused rather than rewritten. Dynamic publication text remains its author's content; this change validates and escapes it. Dynamic string templates and business meanings were reviewed in `packages/domain/src/discovery/resolve.ts`.

| Location | State / content | User job and behavior evidence |
| --- | --- | --- |
| catalog.ts | Home, roadmaps, DSA, projects, salaries, request-window and 14 AI Builder guides, EN/VI | Read the relevant introduction and follow a real destination; catalog tests cover both languages for every static path |
| DiscoveryContent.tsx | Reading and roadmap information / Bài đọc và thông tin lộ trình | Native details summary opens extra reading without replacing existing map controls |
| DiscoveryContent.tsx / SeoHead.tsx | Loading the guide / Loading content, EN/VI | Pending metadata is not described as saved or complete; guide has role=status |
| model.ts / handler.ts | Page not found / Không tìm thấy trang; Content could not be loaded / Chưa tải được nội dung; homepage recovery, EN/VI | 404 means absent/withdrawn; 503 means dependency or invalid content, never an empty successful page |
| resolve.ts | Companies directory, company information, existing published lesson/project/roadmap fields | Name/industry/country only, published state checked; no review totals, invented salaries or user fields |
| model.ts private shell | Open the Feedcode app to continue, EN/VI | Shell remains noindex; existing authenticated application handles sign-in and authorization |
| LocaleLink / i18n | Existing language control and destination labels retained | Public EN bare URL; VI explicit URL; private preference retained; unsaved-work cancellation branch remains before URL/storage changes |
| head.ts | Search/share titles, descriptions, breadcrumb and page schema | Same document source as visible reading; no fabricated author, rating, FAQ or certification |

## State coverage and data semantics

Default reading, translated text, valid publication, true absence, unpublished company, malformed publication, dependency failure and withdrawal are covered by source review plus focused tests/Hosting fixtures. Mobile VI, desktop EN, language toggle, return link, private account boundary and missing guide were inspected in Chrome. Runtime timeout recovery now uses the same EN/VI error document; focused timeout tests verify language and homepage destination. Offline requests use unavailable state rather than invented zero or success. No new save, destructive action, permission dialog or user-data persistence flow is introduced.

Dates appear only when a validated publication has an authoritative, plausible publication timestamp; sitemap does not invent lastmod. Company location is a public country code, not a user's location. Salary aggregation remains in its existing feature and is not copied into search schema. No private or personalized data is projected. Dynamic production records were not read to manufacture evidence.

## Mandatory human interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Guide h1/outcome, instructions, checks and sources are visible; mobile and desktop screenshots |
| Agency | PASSED | Normal links, explicit language toggle, collapsible overview and existing back navigation; no forced signup for the new guides |
| Responsibility | PASSED | 404/503 meanings and noindex reflect actual response; published-state/private-field negative tests; no indexing or learning guarantee |
| Familiarity | PASSED | Native web headings, anchors, details/summary; browser history and existing Feedcode navigation |
| Flexibility | PASSED | EN/VI URLs and private preference; 390px reflow without horizontal overflow; keyboard destination navigation |
| Simplicity | PASSED | One guide document with outcome, sections and sources; overview stays collapsible; no new onboarding interruption |
| Craft | PASSED | Matched language/head metadata, readable line length, wrapping code, underlined links and visible 2px keyboard focus |
| Delight | PASSED | Direct reading and roadmap return preserve context; no decorative motion or celebratory interruptions added |

## Platform fit and pattern checks

| Pattern | Result | Evidence |
| --- | --- | --- |
| Writing/labels/controls | PASSED | Full EN/VI strings, descriptive destinations, source-derived content |
| Feedback/interruption | PASSED | Passive loading/error messages; timeout has recovery text; no modal added |
| Alerts/destructive choices | NOT_APPLICABLE | No new consequential choice or destructive operation in product |
| Onboarding/help | PASSED | Existing original instructions and references accessible in guide |
| Permission/privacy/accounts | PASSED | No new permission prompt; existing account login boundary inspected |
| Localization/accessible structure | PASSED within executed checks | lang, heading hierarchy, native links, mobile text reflow, keyboard focus and AX tree |

## Verification and decision

`browser-verification.json`, `guide-en-desktop.jpg`, `guide-vi-mobile.jpg`, `hosting-integration.json`, and focused tests provide current in-context evidence. Keyboard Tab reaches guide destinations with a solid 2px outline. The browser viewport override was reset. Source contains no added motion; reduced-motion behavior is unaffected.

Product Language Gate: PASSED for the reviewed discovery surfaces and states. Meaning, natural tone, brevity, locale expansion at390px, terminology, data semantics and platform fit passed the executed checks. Limits: full screen-reader session, 200% zoom, other browser engines, all dynamic author content and production rendering were NOT_RUN; this is not accessibility certification or whole-product acceptance. Unsaved-edit locale cancellation now has a focused real cancelable-event test confirming the listener runs and preference storage is untouched; the authenticated Studio interaction itself was not rerun.
