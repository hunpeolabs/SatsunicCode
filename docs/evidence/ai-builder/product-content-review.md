# Product Content Review — AI-BUILDER-v1

## Scope

- Surface: `/projects` AI Builder, stage drawer, default/generic navigation and footer label. Existing project work paths are preserved.
- Files: `AiBuilderRoadmap.tsx/.css`, `ai-builder-catalog.ts`, `pilot.ts`, approved Projects/SiteChrome/studio-site hunks.
- Audience/task: Vietnamese and English speakers learning to work with coding agents, starting from a small idea.
- Outcome: select a stage, learn, practice locally, copy a prompt and check their own work.
- Platform: responsive web; native buttons/selects/disclosures/dialog and ARIA tabs. The current Feedcode design tokens and DSA gesture behavior are reused. A feature-local viewport adapter shares zoom math and adds focus panning without changing DSA.
- Apple HIG compliance: NOT_APPLICABLE; this is a web implementation. The repository's eight human interface principles are applied as a quality reference; no Apple-only assets or conventions are copied.
- Reviewer: implementation agent, fresh source and rendered-UI review, 2026-10-12 America/Chicago. No separate reviewer agent was used.

## Context and evidence

Verified: 14 stages, six core phases, 12 core stages and two optional branches. Only stages 01–04 contain authored lessons (three each), practice steps, templates, prompts and self-checks. Other stages are explicitly outlines. Selecting a client changes guidance and prompt text; it does not call an AI provider. Self-checks are in page memory and reset on reload. Clipboard failure offers manual copying. The page does not accept submissions or save progress.

Safe assumption: the selected Mini Helpdesk is a synthetic learning example, not a proven customer need. No research findings about learners or certificate eligibility are invented. Phase 03 uses a separate learner-owned workspace; no runnable Helpdesk starter or live product is delivered in this phase.

Unknowns: physical-device gestures, full VoiceOver/NVDA sessions, production/provider integration and deployed SEO/crawl behavior were not tested. Local browser evidence does not establish these. WebKit local Firestore Listen access-control messages, when observed, are separately annotated; legacy live-data transport is not graded as passed.

## Content inventory

`content-inventory.json` records 548 localized/source/display/template entries with file and line references. Dynamic labels, counts, stage status, optional labels, client names, source titles, artifact filenames, loading and shared navigation are included. This includes more than visible overview copy; the implementation has no hero or permanently expanded introductory paragraphs.

| Location/state | Final content/purpose | Behavior evidence |
| --- | --- | --- |
| Overview/default | “Lộ trình AI Builder”; “Bắt đầu chặng 01”; short search and phase controls; direct Claude Code / Codex choice | Main map, native controls and 14 stage buttons in browser matrix |
| Availability | “01–04 · Có bài học”, “05–14 · Đề cương” | Available-stage set and outline-only drawer; border style plus wording, not color alone |
| Removed controls | About this roadmap, experience selector, List view and Map/List switch removed | Explicit latest human request; browser absence assertions |
| Tool choice | “Công cụ”, Claude Code / Codex buttons | Two equal columns, minimum 44px height, accessible pressed state and prompt switching verified |
| Learning/practice | “Thử làm”, “Xem gợi ý”, “Bài làm”; original bilingual content | All 12 lessons, answer disclosures, four practices and templates exercised |
| Prompt | “Sao chép prompt”; copied or manual-copy recovery | Clipboard success/failure and pending-copy cancellation tests |
| Self-check | “Kiểm tra bài làm”; selections reset on reload and are not reviewer approval | Checked → close/reopen persists; reload resets; no completion badge |
| Sources | Official titles, publisher, new-tab accessible suffix and provider-account limits | HTTPS source allowlist and rel=noopener noreferrer; no certificate promise |
| Legacy catalog | Existing heading changes from h1 to h2; copy and published components preserved | `preservation.json`, exact ProjectDetail tail and domain regression tests |

## State coverage

| State | Applicable | Content or rationale | Evidence |
| --- | --- | --- | --- |
| Default/action | Yes | Map only, search, phase, direct tool buttons, stage, five content tabs | Full browser matrix |
| Loading/pending/disabled | Yes | “Đang tải AI Builder…” during lazy load; no artificial locked stages | Projects source, lazy build chunk; clipboard context invalidation test |
| Empty/no result/true zero | Yes | “Chưa có chặng phù hợp”, clear filters; count is search results, not progress | Search/no-result recovery test |
| Success | Yes | Prompt copied only after clipboard resolves | Actual Chromium clipboard and deferred-copy tests |
| Error/recovery | Yes | Invalid stage link recovery; manual copy if clipboard unavailable | Deep-link and clipboard failure tests |
| Offline/stale/partial | Yes | Loaded static lessons still open offline; 05–14 remain outlines | Loaded-offline test and outline checks. Fresh offline navigation is not claimed. |
| Unauthorized/forbidden | No new action | Static learning is public. No authenticated write/provider call is introduced. | Source review; legacy authorization unchanged |
| Confirmation/destructive | No | No submit, deploy, deletion, payment or persistent completion action | Source and approved scope |

## Data semantics

Stage number means suggested learning order. It is neither a score nor a completion count. Phase membership and prerequisites come from the static catalogue; optional branches are 13/14. The result count means matching stages. Zoom is viewport scale, exposed with an accessible label. Self-checks have no durability or assessment semantics. Artifact filenames are files the learner creates in their own workspace. Source verification date is October 12, 2026; external resources can change. No tokens, personal data or progress are uploaded by AI Builder.

## Mandatory Human Interface Principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Map is the main surface; one start action; lessons are inside stages. |
| Agency | PASSED | All stages may be previewed; filters and tool choice are user-controlled. Escape/close/Back work; focus returns to the initiating button in all engines. |
| Responsibility | PASSED | Explicit outlines, synthetic-data exercise, client permissions/budget lesson, session-only self-checks and no provider certificates or production approval. |
| Familiarity | PASSED | DSA gesture behavior, shared zoom math and curved map, native web buttons/select/dialog and lesson answer disclosures, standard tab keyboard pattern. |
| Flexibility | PASSED | VI/EN, light/dark, desktop/mobile, keyboard-revealed map nodes, zoom/pan and actual 2x text at 320px. |
| Simplicity | PASSED | Overview hero and explanatory paragraphs removed; About/experience and List removed as requested. Vietnamese stage labels, outlines and pilot prose use ordinary words. |
| Craft | PASSED | Accents, wrapping, contrast, state messages, source labels and focus recovery inspected in real screenshots; executable gates referenced below. |
| Delight | PASSED | Calm map, readable stage hierarchy, predictable recovery and no fake progress/streak/calendar widgets. Reduced motion is respected. |

## Platform fit and pattern checks

Web conventions and existing Feedcode styles are retained. Keyboard focus pans offscreen stages into view while retaining zoom; an all-14-stage journey at 320px checks it. WebKit uses macOS Option-Tab to include buttons under its default keyboard setting. Keyboard map help is available to assistive technology; visible +/−/reset controls and keyboard-accessible stage buttons avoid gesture-only access. Tab keys/arrows/Home/End, native focus containment, Escape and guarded focus restoration after native WebKit history/dialog cleanup are exercised. Changed labels have persistent or accessible names. Feedback is an inline status, not an unnecessary alert. Permission and pricing guidance appears during setup; no account is requested by this static course. VI/EN are supported; RTL is NOT_APPLICABLE to this approved locale scope.

| Dimension | Status | Evidence |
| --- | --- | --- |
| Meaning, data, privacy | PASSED | Source behavior, self-check reload and official-reference tests |
| Audience, natural tone, terminology | PASSED | All VI titles/outlines rewritten; pilot prose reviewed as full lesson text; technical names/commands preserved |
| Brevity without meaning loss | PASSED | Map-only composition, direct tool choice and no introductory disclosure; limits shown where relevant in practice/self-check |
| Actions, states and recovery | PASSED | Browser journey, invalid link, empty result, clipboard error, history and modal cleanup |
| Accessibility | PASSED within executed checks | Axe main/dialog scans, browser accessible roles/names, keyboard and focus; no full AT compliance claim |
| Localization and expansion | PASSED within executed checks | VI/EN matrix and actual font-size doubling at 320px; both themes |
| In-context verification | PASSED | Final 42-test matrix: 40 passed, 2 intentional clipboard skips; 33 final CSS regression passes and current screenshots reviewed |

## Verification and decision

Candidate evidence: `browser-results.json`, current Chromium/Firefox/WebKit screenshot pairs `*-roadmap.png` and `*-setup.png`, `text-expansion-320.png`, `content-inventory.json`, `preservation.json` and `checks.json`.

Browser result: full behavior suite 40 passed, 2 intentional clipboard skips; after the last CSS-only formatting-context correction, all 33 affected layout/gesture/keyboard/text scenarios passed, 0 unexpected and 0 flaky. Chromium 14 passed; Firefox/WebKit 13 passed + one clipboard skip each. VI/EN × 1440/390 × light/dark, all pilot tabs and 48 axe scans. All 14 stages are revealed using keyboard at 320px while retaining 72% zoom, then reset to 60%. Actual 2x text in the stage drawer at 320px was checked. WebKit local Firestore Listen errors (two per matrix entry) are annotated and do not establish legacy/provider transport success.
Product Language Gate: PASSED for the approved local scope.

Findings corrected: overview density, unwanted List/About controls, offset native Tool popup, untranslated introductory jargon, squeezed map-heading tracking, accent contrast, Safari mouse-trigger focus recovery, stale clipboard success after switching context. Remaining limits are listed above. No owner decision is required within this local scope.
