# Product Content Review — AI Builder content v2 draft

## Scope and evidence

Surface: standalone curriculum preview at `http://127.0.0.1:5193`, synthetic Mini Helpdesk lab, and the starter README. This is a disclosed proxy for the future drawer content, not evidence of integration at `/projects`.

Audience: Vietnamese/English beginners learning how to work with coding agents. Primary task: understand one concept, perform a bounded exercise, compare the result, and decide what still needs checking. Business outcome: useful practical instruction without inflated production/certification claims.

Platform: cross-platform web + local Node terminal. Existing product's compact green/mint appearance guides the proxy; the current roadmap and global styles remain unchanged. Native HTML controls, visible labels, persistent form feedback, keyboard tab semantics and disclosure for hints. Apple HIG is not an Apple-platform contract here; human-centered principles are used without Apple assets or conventions.

Reviewer: root agent, serial review, 2026-10-13 UTC. No claim of independent human or subagent review. Intelligence DEGRADED, with source + executable checks.

Verified facts: 14 nodes, 42 short lessons, 329 localized curriculum pairs, 56 generated prompt combinations, 19 official source links. All nodes have hands-on steps, an expected result, artifact, hint, extra case and self-check. The app does not execute prompts, assess learner work, save progress or issue certificates. The starter calls no AI service and holds synthetic data in memory.

Assumptions: learners have or can obtain Node >=22.12; manual practice is available without an AI account. Usage of a separately chosen AI tool follows that account's terms/costs. Real customer rollout requires additional implementation and evidence.

Unknowns/blockers: human approval of the expanded app-integration plan is pending. Integrated drawer checks, real provider execution, real auth/database/concurrency, physical mobile and screen-reader sessions are not run.

## Content inventory

`content-inventory.json` enumerates every paired curriculum string by path and locale, including default lessons, practice steps, hints, expected failures/results, prompt, self-check and scope boundaries. User-visible technical identifiers and commands are intentionally not translated. `ui-content-inventory.json` additionally inventories initial HTML and every localized preview/lab label, feedback message and count template.

| Location/state                       | User job                           | Content and behavior evidence                                                                                                 |
| ------------------------------------ | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| All nodes / Learn                    | Understand the idea                | Three short original lessons, concrete Mini Helpdesk or everyday example; all rendered on three engines                       |
| Practice / start + steps             | Begin and make progress            | Explicit prerequisite, commands, expected red or green outcome, artifact; source-extracted tests verify those outcomes        |
| Practice / hint + extra case         | Recover or challenge an assumption | Closed native disclosure; open state exercised for every node                                                                 |
| Prompt / Claude Code or Codex        | Delegate within limits             | Stage-aware read/edit scope; buttons reflect selected tool, preserve keyboard focus; copy fallback is stated                  |
| Self-check / checked/unselected      | Compare work                       | Session-only wording; selections reset on reload; no assessed score                                                           |
| Sources / checked date               | Verify attribution                 | Official links and checked date; course overview/public summaries distinguished from watching videos or completing courses    |
| Preview navigation/theme/language    | Choose content and reading mode    | VI/EN, light/dark, 320/390/1280; tab arrow/Home/End focus tested                                                              |
| Lab form / default + pending         | Create a synthetic ticket          | Visible title/assignee labels, Unicode-limit hint, disabled submit while pending                                              |
| Lab / success                        | Recognize local completion         | “Added for this session”, not durable server storage; reload returns the two fixtures                                         |
| Lab / validation + simulated failure | Fix input or retry safely          | Title remains after failure; invalid title associated through aria-describedby/aria-invalid; simulation labeled as simulation |
| Lab / search empty                   | Understand no matches              | “No matching tickets; try another word”, distinct from failed loading                                                         |
| README / setup/error                 | Run the lab                        | Node/run/test/port instructions, intentional failures, field names and file comparison explained                              |

VI wording was reviewed in context and as connected prose by the author; “contract/query/projection/input” jargon was replaced where a plain phrase preserved meaning. Code fields such as `requestId` remain exact and are explained in README. Actual human comprehension research is not claimed.

## State coverage

| State                    | Result                     | Evidence                                                                                                   |
| ------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Default/action           | PASSED                     | All 14 nodes × five tabs on Chromium/Firefox/WebKit                                                        |
| Pending/disabled         | PASSED                     | Reference lab waits, prevents re-entry, then re-enables submit                                             |
| Empty/no result          | PASSED                     | Absent query; separate zero-observation rate in operate tests                                              |
| Success                  | PASSED                     | Reference form creation and replay model; session-only language                                            |
| Error/recovery           | PASSED                     | Simulated save failure and blank-title rejection preserve input                                            |
| Offline/stale/partial    | NOT_APPLICABLE for live UI | No remote fetch/persistence in this proxy. Stage 12 teaches unknown/freshness; no offline recovery promise |
| Forbidden                | PASSED for teaching model  | Three policy tests, explicit lack of real auth/server enforcement                                          |
| Confirmation/destructive | NOT_APPLICABLE             | No deletion, payment, deployment or consequential action in proxy                                          |

## Data semantics

Synthetic users Mai/Nam, two initial tickets. `owner` is assignee in this teaching policy; changing a fixture actor is not login proof. `requestId` identifies one logical submission; same canonical content replays, changed content conflicts. This is one in-memory process, not distributed idempotency proof.

The supplied 10:00–10:05 event sample has total 4, ok 2, errors 1, unknown 1; errorRate is errors/all supplied events = 0.25. Empty rate is null, not 0. No real-time/whole-day claim. Summary drops payload fields. These numbers are exercise fixtures, not product telemetry.

## Mandatory Human Interface principles

| Principle      | Status | Current proxy evidence                                                                                         |
| -------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| Purpose        | PASSED | One outcome/node, three short lessons and one bounded exercise                                                 |
| Agency         | PASSED | Optional 13/14, manual or AI-assisted work, hints closed, scoped prompts, no forced enrollment                 |
| Responsibility | PASSED | Local/synthetic limits, external tool usage terms, no certificate or production-ready promise                  |
| Familiarity    | PASSED | Everyday examples, plain Vietnamese, field glossary, native buttons/forms/details                              |
| Flexibility    | PASSED | Both locales/themes, keyboard, 320–1280px, 200% text; optional 13 does not block 14                            |
| Simplicity     | PASSED | Existing map unchanged; proxy uses same five content tabs; hints/answers disclosed on demand                   |
| Craft          | PASSED | Locale pairs/source refs checked, focus correction verified, validation/recovery and null/unknown rules tested |
| Delight        | PASSED | Small working outcome, clear comparison and forgiving input retention; no celebration/extra ornament           |

## Platform and pattern checks

Cross-platform HTML fit PASSED for checked browsers. Writing/actions, feedback, contextual guidance, permission explanations, localization and visible/accessibility labels PASSED within DOM/keyboard evidence. Real VoiceOver/NVDA, native browser zoom and physical devices NOT_RUN; do not claim full accessibility compliance. Text expansion used 200% CSS text in the rendered proxy.

## Verification and decision

- `browser-results.json`: 102 checks, three engines, one at a time; identity/meaningful render/console health, all content tabs, tool focus, keyboard, layouts/themes/locales, text expansion and reference-form recovery.
- Screenshots: `/private/tmp/ai-builder-content-v2-screenshots/preview-1280-vi-light.png`, `/private/tmp/ai-builder-content-v2-screenshots/preview-390-en-dark.png`; visually inspected by author.
- `lab-results.json`: Node 22.22.2, extracted archive starter 4 pass/16 deliberate fail; same tests with reference 20/20 pass. No reference in starter archive.
- `http-results.json`: allowlisted static files, GET/HEAD, 405 on POST, 404 on traversal/extra paths, CSP/no-store/nosniff, archive download.
- `static-results.json`: syntax and 12 baseline application/shared paths unchanged.

Product Language Gate: PASSED for the explicitly disclosed draft proxy and tested scope. Integrated application Product Language Gate: NOT_RUN until plan approval and implementation. No production or full accessibility conclusion follows from this proxy review.

Findings fixed: tool-selection focus after rerender; stage 14 no longer requires optional stage 13; explained technical field names; removed unnecessary jargon; corrected `errorRate` field in VI prompt; replaced CSP-violating text-size test technique without changing CSP.

Required owner decision: approve the 14-node/lab integration plan. Remaining work is integration and actual-app validation; no deployment.
