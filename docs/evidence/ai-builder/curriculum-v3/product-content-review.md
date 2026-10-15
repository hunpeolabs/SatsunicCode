# Product Content Review — AI Builder curriculum v3

## Scope

- Surface: fourteen roadmap drawers, five existing tabs, progressive workshop details, source references and downloaded local capstone.
- Files: `owned-source.json`; changed content plus surrounding context in `content-inventory.json` (533 text pairs/context entries plus 24 complete learner documents and their hashes).
- Audience/task: Vietnamese and English learners starting with coding agents, making small observable changes, then tracing a local UI/API/DB flow.
- Outcome: original practical learning, not certificates, verified skill scores or production approval.
- Platform: responsive web, browser/keyboard/touch, 320/390/1280/1440 widths; own local Node lab. Mint/dark Feedcode language and existing DSA-like map retained.
- Reviewer: root author, separate serial review cycles, 2026-10-13. No human learner study or native screen-reader session.
- Apple HIG: human-centered principle reference only; not an Apple-platform compliance claim or copied Apple UI.

## Context and evidence

Verified: same 14 nodes, 42 lesson slots and five tabs. Main copy stays short; 19 deeper guides live under disclosure and in the ZIP. Mini Helpdesk starter is deliberately incomplete; the full-stack capstone is explicitly a worked reference. Download only copies files; prompt copying only copies text. Checkboxes are session-only, ungraded and reset on reload. The lab makes no AI requests. Optional native-client observation can consume account usage and is clearly separated from local contract checks.

Assumptions: users follow the documented separate-lab workflow and synthetic-data boundary; actual provider versions/configurations vary. Unknowns: learning efficacy, real model skill selection, real provider/client loading/failure policies, physical devices and assistive-technology user experience. None of those is represented as verified.

## Content inventory

| Location | State and user job | Meaning/behavior evidence |
| --- | --- | --- |
| curriculum lessons | Learn one concept, compare an everyday example | 28 additions composed into existing slots; original first lesson retained |
| 19 workshop Text groups | Predict, run or produce an artifact, compare three cases, apply to a new situation | 57 bilingual input/expected pairs; node-specific rubrics and recovery; original scenarios supplied |
| WorkshopPractice | Find optional details without map/sidebar clutter | Native details/summary; only Practice tab; five optional advanced tasks identified |
| Sources | Read official documentation and understand community provenance | URLs deduplicated; accurate publisher labels; pinned community guide explicitly separate from official sources |
| capstone messages | Login, create, confirm, reconcile, recover | Full VI/EN labels and status messages in app.mjs, localized language accessible name |
| technical names/commands | Locate files and run exact commands | Original spelling retained intentionally; README defines terms and working directory |

The machine-readable inventory contains every new lesson/workshop Text pair, new capstone message, added source attribution and current dialog strings for context. A dynamic checked-date formatter remains unchanged. Official titles and proper publisher names remain in their source language; code and paths are intentionally not translated.

## State coverage

| State | Treatment | Evidence |
| --- | --- | --- |
| Default/action | Map stays primary; five tabs; clear download/clipboard actions | Current compiled browser suite and screenshots |
| Loading/pending/disabled | No early save confirmation; submit disabled while pending/unknown | Capstone browser flow, original loading/fallback E2E |
| Empty/no result/zero | Search empty state remains; no tickets differs from no measurement | Existing E2E, health tests, capstone list |
| Success | Ticket confirmed after committed API result or receipt readback | API tests, browser reload/readback |
| Error/recovery | Keep title on invalid input, quota and unknown outcome; session expiry exposes sign-in | API tests and injected UI state tests (UI-only injections labelled) |
| Offline/stale/partial | Unknown is explicit; no blind resubmit; stale hash/report rejected | Capstone lost-response, release/headless tests and existing offline E2E |
| Unauthorized | Direct owner denial gives no protected content; UI sign-in recovery | API tests and browser Mai/Nam flow |
| Confirmation/destructive | No destructive product action introduced; local restore uses a fresh exclusive file | Restore tests and guide; no production operation |

## Data semantics

Local DB persistence is distinct from starter memory and roadmap checkboxes. A process restart creates a new temporary lab database; reload keeps the current database. Unknown request keys live only in browser memory and must be reconciled before reload. Success follows durable write/readback, not button intent. Public sample credentials are labelled learning fixtures. Logs store event/result only; health is the last up to 1,000 request events, with errors/total and a separate unknown count; no samples gives null. Local alerts are signals, not delivered notifications. Quota says a new lab uses a fresh DB and advises keeping work first. No monetary, time-to-mastery or production guarantees are displayed.

## Mandatory Human Interface principles

| Principle | Status | Current evidence |
| --- | --- | --- |
| Purpose | PASSED | Each node has a small concept and an observable task; all 28 units/19 guides mapped |
| Agency | PASSED | Optional branches/tool work remain skippable; native details and tabs; learner controls disclosure |
| Responsibility | PASSED | Costs/native observations, sample credentials, local-only persistence and ungraded checks accurately disclosed |
| Familiarity | PASSED | Existing map/tabs, ordinary ticket/booking examples, browser-native details/select/buttons |
| Flexibility | PASSED | VI/EN, narrow/wide, light/dark, keyboard and touch/zoom regression |
| Simplicity | PASSED | No extra map text, List, About, sidebar explanation or badges; deeper material is collapsed |
| Craft | PASSED | Complete labels, focus, wrapping, recovery, URL deduplication and locale-aware date context |
| Delight | PASSED | Saved effort through runnable fixtures and calm recovery; no forced celebration or gamified mastery claims |

## Platform fit and patterns

Responsive web conventions remain authoritative. Native details/summary and form labels are keyboard accessible; visible names match accessible names. No Apple-only gestures, components, assets or trade dress. Permission guidance describes actual access rather than implying a prompt/skill is a sandbox. Optional cost information appears with advanced exercises. File paths and technical code stay in code treatment for the learning task. No unrelated SEO, nav, auth or brand behavior changed.

## Gate results

| Dimension | Status | Evidence |
| --- | --- | --- |
| Eight principles | PASSED | Table above and final current screenshots |
| Platform fit | PASSED | Web semantics, existing map/gesture/focus E2E |
| Meaning matches behavior | PASSED | Original local API/DB/ZIP tests, candidate binding |
| Audience/business context | PASSED | Self-study practice without credentials/mastery claims |
| Natural respectful tone | PASSED | Root read-through of short VI/EN content; everyday examples; no learner validation study claimed |
| Concise without meaning loss | PASSED | 42 lessons, progressive details and guide depth |
| Actions/state coverage | PASSED | Default through recovery states above |
| Data semantics/privacy | PASSED | Session-only checks, scoped DB, sanitized events, unknown/null distinctions |
| Accessibility | PASSED | Keyboard/focus/semantics and axe on current surfaces; native AT NOT_RUN |
| Localization/text expansion | PASSED | VI/EN, width 320/390/1280/1440, original expansion regression |
| Terminology | PASSED | Consistent ticket/request-key, simple glossary, proper technical names |
| In-context verification | PASSED | Current compiled suite and visually inspected screenshots |

## Verification and decision

See browser-summary.json, checks.json, archive-verification.json, current screenshots and candidate.json. First browser cycle passed 21/21; the subsequent full cycle exposed obsolete v2 test expectations, which were adapted without dropping cases. Final verification is complete: 85 UI passes and two declared native-clipboard skips, then three exact-download checks after the MCP correction, eighteen capstone/download checks after account isolation and six warning/axe checks at 1280/320px. ui-proof-binding.json verifies that all 84 non-ZIP compiled files remain byte-identical. No native screen reader, physical-device test, real client/model run or learner study is claimed.

Product Language Gate: PASSED.

Final account-state correction: same-account reauthentication retains drafts, changing accounts warns before clearing the page’s previous draft/key/list, and a failing new-account read cannot expose previous-account cards. VI/EN warning screenshots and axe pass on all engines, including 320px.
