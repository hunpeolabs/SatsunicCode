# Product content review — AI Builder content v2

Decision: PASSED. Serial author review; independent human comprehension testing is not claimed.

## Context and scope

The `/projects` map helps Vietnamese and English beginners turn an idea into a small, reviewable project. The current feature contains 14 stages, 42 original short lessons, 19 official references and a downloadable Mini Helpdesk exercise. Stages 13–14 are optional. Every stage includes a starting point, steps, expected result, hint, extra case, approach and artifact. The source and current UI, rather than isolated strings, determine this review.

The approved scope includes the AI Builder curriculum, feature drawer, starter archive and narrow Projects loader/fallback hunk. Legacy project/catalog behavior and peer-owned identity code remain preserved. No deployment or backend/auth/rules/schema/dependency change is included.

Platform: cross-platform web and a local Node terminal. Existing DSA map patterns and native web buttons, select, dialog, details and checkboxes remain authoritative. The eight Human Interface principles are a human-centered reference, not Apple-platform certification.

## Inventory and meaning

`content-inventory.json` inventories current paired curriculum, catalog, drawer and loader strings, 415 paired curriculum/catalog/drawer/loader records, the 18 paired lab labels, and the complete initial HTML and bilingual README. Commands, filenames, person/product names and official source titles retain exact spelling. Stage 03 now explicitly says to unzip the kit, then open a terminal in `mini-helpdesk`.

- A stage number is learning order, not earned progress. Self-check is mounted-page state and resets on reload; no submission, scoring, saved progress or certificate is implied.
- The page copies a prompt or downloads files. It does not run an AI task. Clipboard success appears only after the browser confirms the write; late results cannot update another stage/tool/locale.
- Claude Code/Codex selection changes the guide and prompt. Early stages are read-only; later prompts limit edits to the separate lab copy and preserve supplied tests.
- Mini Helpdesk uses synthetic Mai/Nam data in memory. Reload clears edits. The owner/admin model teaches policy; it does not implement real authentication or server authorization.
- Request replay is single-process memory, not distributed exactly-once delivery. The event exercise uses supplied events: errors divided by all supplied events, empty returns null, and unknown outcomes remain distinct.
- References were manually checked on October 13, 2026; the UTC locale date is not live freshness. Original summaries and exercises do not claim completion of a provider course/video or award provider certificates.
- The lab needs Node >=22.12 and an editor. Manual exercises need no AI account. A learner who chooses an external tool uses that account's permissions and usage terms.

## States and controls

| State | Implemented meaning and current evidence |
| --- | --- |
| Map, optional branch, selected node | Short title, learning order and optional status; no About or List block. Geometry and existing DSA interactions preserved. |
| Tool choice | Two labeled Claude Code/Codex buttons, selected state through aria-pressed and visible styling. |
| Learn and Practice | Three short lessons per stage. Practice separates task, command, expected output and help; hints/approach stay closed until requested. |
| Prompt | Selected guide and exact edit scope; success after actual clipboard completion, failure offers manual copying. |
| Search/filter/empty | Bilingual/accent-aware search including uppercase Đ; no match differs from missing content; clear-filter action works. A single node is announced as “1 stage”; other English counts use “stages”. |
| Self-check/reload | Session-only wording matches state reset. No production approval is inferred. |
| Loading/error/recovery | Calm, specific message. Explicit retry reloads only same-origin generated AI Builder resources, at most three times per mount, then offers native page reload. The page query and legacy catalog section remain available. A successfully loaded component type is reused on later route mounts; learner state is not cached. |
| CSS unavailable | Actual feature style is checked before rendering; a failed/empty stylesheet cannot count as a styled roadmap. Style retry has load/error/5-second timeout cleanup. |
| Offline/partial | Loaded local lessons remain readable. No offline backend save or source freshness promise. |
| Lab pending/success/failure | Visible labels, retained text after simulated failure, session-only confirmation and explicit deliberate exercise bugs. |
| Lab forbidden/replay/unknown/empty | Reference model tests distinguish denial, conflict, replay, unknown results and true empty data; this is bounded teaching evidence. |
| Destructive/financial/account mutation | Not applicable: none added. |

## Mandatory Human Interface principles

| Principle | Result | In-context basis |
| --- | --- | --- |
| Purpose | PASSED | One goal per stage, concise examples and an observable exercise result. |
| Agency | PASSED | Manual retries and exercise choices; optional branches, closed hints, tool choice, Back/Close and keyboard controls. |
| Responsibility | PASSED | Local data, external usage terms, session-only self-check and limits of test evidence stated accurately. |
| Familiarity | PASSED | Everyday Mini Helpdesk examples, file glossary, native controls and established DSA map. |
| Flexibility | PASSED | VI/EN, light/dark, 320/390/1440 widths, rendered 200% text, keyboard and map gestures. |
| Simplicity | PASSED | Map-only view, two tool buttons, five drawer tabs, help disclosed when requested. |
| Craft | PASSED | Current rendered layout, localization, focus, download/clipboard, missing-module and missing-style recovery verified together. |
| Delight | PASSED | Small useful tasks, visible comparisons and retained input give a sense of progress without decorative interruptions. |

## Verification and limits

Current standard emulator-mode build at5196:353 declared source inputs,85 immutable artifacts, candidate181d6152d88b91bdeed4d5bfc84a9cccb80324f0fbfdf2f5bb050b79212df640. Fresh strict root web/test and Functions noEmit exit0;32 focused units and eight-file formatting pass. Targeted21/21 pass. Full63:61pass,2predeclared native clipboard skips,0fail/flake/retry,224.6seconds. All14×5tabs, VI/EN, light/dark,1440/390 plus320keyboard/200%rendered text, Axe map/Learn03/Practice07, history/offline, clipboard/ZIP, gestures, unavailable JS/CSS/manual cap and SPA return are covered. Source and artifact readback have zero drift. Four selected current screenshots visually reviewed; no visible clipping in those views. No full accessibility/physical-device/provider claim.

Previous failures remain visible in their immutable cycle receipts: cycle3 WebKit module recovery/SDK guard classification; cycle4 five passing cases and one unstyled-map failure; cycle5 sixty passes, one Firefox counter failure and two intentional skips; cycle6 confirmed rejected-lazy SPA return and singular English defects. No assertion was weakened to turn either result green.

The published lab UI matches the previously reviewed interaction proxy byte-for-byte; that evidence is explicitly a proxy, not a newly executed physical device or production-auth test. Archive extraction/source/CRC, deliberate red starter tests, green reference tests and local HTTP safety checks are recorded separately.

Natural tone, brevity and the complete flow were reviewed in VI/EN using concrete examples. These are author judgments grounded in the rendered UI, not a user-study result. Browser network guards abort all external HTTP; only source-verified SDK helper attempts are annotated, and unknown origins fail. No provider completion is claimed.

Physical iOS/Android/Safari, VoiceOver/NVDA, speech input and native browser zoom were not run. Rendered 200% text, Axe and DOM keyboard checks are bounded evidence; full accessibility compliance is not claimed. Only VI/EN are supported, so RTL is not applicable. No real AI/backend/auth/storage/load/deployment verification is included.

## Gate

PASSED: meaning, audience, natural respectful tone, brevity, applicable actions/states, data semantics/privacy, tested accessibility/localization, terminology, target-platform fit and all eight principles require the current passing browser receipt plus fresh source/artifact binding. Production readiness remains a separate NOT_READY result; no deployment is authorized.

Current evidence references: cycle7-results.json, cycle7-targeted-results.json, cycle7-checks.json, final-source-readback.json and the four cycle7 screenshots. Actual intelligence before the final correction was DEGRADED because indexes were stale; current source queries, exact hashes, full compiler checks and browser evidence bound the scope. No complete repository impact claim. Legacy catalog data remains NOT_VERIFIED; the preserved unavailable state is visible in the screenshots.
