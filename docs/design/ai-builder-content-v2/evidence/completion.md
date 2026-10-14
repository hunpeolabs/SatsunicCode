# AI Builder content v2 — research/draft checkpoint

Status: DRAFT_VALIDATED; FULL_TASK_BLOCKED_PENDING_REVIEWED_DELTA_APPROVAL. Application integration NOT_FULFILLED. No deploy/commit/push.

Preview: <http://127.0.0.1:5193>. Starter demo: <http://127.0.0.1:5194> (deliberately incomplete). The reference model was checked separately at 5195; it is not shipped in the starter download.

## Delivered for review

- Nineteen primary official sources mapped to fourteen nodes in [the reviewed delta plan](../../../plans/ai-builder-content-v2.md). Public course descriptions/lesson summaries were read; no video viewing, course completion or certificate claim.
- Original Vietnamese/English curriculum: fourteen nodes, forty-two concise lessons, everyday examples, fourteen practical assignments, hints, extra cases, expected outcomes and self-checks. Nodes 13/14 remain optional; 14 works without 13.
- Mini Helpdesk: small dependency-free browser app + Node tests; synthetic in-memory tickets; deliberate stage-specific defects and author reference. Starter ZIP is generated from allowlisted source and contains no reference solution.
- Stage-aware prompts for both tools: early planning is read-only; later tasks allow exact learner-owned lab files. Copying does not execute anything in the product.
- All application/DSA/shell paths in the twelve-file baseline are unchanged; no shared runtime/emulator restart or mutation.

## Current executed evidence

| Gate                              | Result                     | Evidence and limit                                                                                                                                                                            |
| --------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository intelligence           | DEGRADED                   | CodeGraph stale; CocoIndex stale/unhealthy; structural/semantic queries verified through bounded source reads                                                                                 |
| Syntax/runtime compatibility      | PASSED                     | Node 22.22.2 checks thirteen JS modules; Python helper parsed; `static-results.json`                                                                                                          |
| Content contracts                 | PASSED                     | 14 nodes, 42 lessons, 329 paired content strings, 56 prompt combinations, source refs; `content-inventory.json`                                                                               |
| UI content inventory              | PASSED                     | Additional 65 initial HTML/localized UI records; `ui-content-inventory.json`                                                                                                                  |
| Starter solvability               | PASSED                     | Extracted package: 20 tests, 4 pass/16 intended fail; same tests + author reference 20/20 pass; `lab-results.json`                                                                            |
| Archive generation                | PASSED                     | Generated source hash manifest and ZIP hash; no reference included; reproducible generator `build-lab.py`                                                                                     |
| HTTP/security checks              | PASSED within local proxy  | 17 checks: static allowlist, traversal/extra paths, POST rejection, GET/HEAD, CSP/no-store/nosniff, download; `http-results.json`                                                             |
| Browser proxy                     | PASSED                     | 102 checks on Chromium/Firefox/WebKit serially, no relevant page/console errors; all nodes/five tabs, focus, keyboard, VI/EN, light/dark, 320/390/1280, 200% CSS text; `browser-results.json` |
| Reference lab interactions        | PASSED locally             | Create, blank rejection, simulated save failure/input retention, retry, accent-insensitive search, no matches and reload resetting fixtures; included in 102 checks                           |
| Formatting                        | PASSED                     | Scoped Prettier check                                                                                                                                                                         |
| Architecture/API/database         | NOT_APPLICABLE to draft    | Standalone docs proxy; app/public API/schema/backend unchanged                                                                                                                                |
| Product Language Gate             | PASSED for disclosed proxy | `product-content-review.md`; eight principles individually reviewed with rendered evidence                                                                                                    |
| Application typecheck/build/tests | NOT_RUN for v2             | No app changes authorized/applied; prior v1 results are not reused as v2 proof                                                                                                                |
| Final implementation review       | BLOCKED for full task      | Draft checks pass, but reviewed-plan approval, app integration and actual-drawer regression are outstanding                                                                                   |
| Production/provider/deployment    | NOT_RUN / NOT_READY        | No real auth/database/MCP/model calls, production rollout or live-user evidence                                                                                                               |

## Review and corrections

Serial author review; no subagent or independent-human review claim. Preflight found and corrected:

1. Tool selection tried to focus a detached button after rerender. Now targets the current selected button; all three engines verify focus.
2. Stage 14's command implicitly required optional 13. It now runs the seventeen core tests; optional tool work adds three tests explicitly.
3. Vietnamese used unnecessary contract/query/projection/input jargon and one prompt shortened `errorRate` to the wrong field. Wording/field glossary corrected; full latest 102-check browser cycle reran.
4. Text-expansion test initially attempted inline style and was blocked by CSP. The test now adjusts the existing stylesheet through CSSOM. CSP remains restrictive; latest cycle has no CSP errors.

Fresh final review of current draft: no known actionable engineering/content defects within executed proxy checks. Full task remains BLOCKED because integration is not fulfilled and its explicit reviewed-plan approval is pending. This is a checkpoint for an owner decision, not a successful implementation handoff.

## Remaining work

1. Human review/approval of `docs/plans/ai-builder-content-v2.md` for full 01–14 + downloadable starter, or choose 01–04 only.
2. Integrate approved curriculum/contracts/download into existing AI Builder; keep the clean map, five tabs and legacy projects.
3. Run compiler/unit/build and actual-app drawer/mobile/locale/theme/keyboard/clipboard/map regressions; complete updated product review and fresh final review.

Limits: Node 22.22.2 verified, exact minimum 22.12 not separately executed; physical mobile/native zoom/VoiceOver/NVDA NOT_RUN. Browser text-size checks are a CSS expansion proxy. Function tests do not measure live AI-agent reliability, real authorization or distributed idempotency. No marketing claim of production readiness or certification.

## Governed status

Runtime task: `AI-BUILDER-CONTENT-v2`, DISCOVER evidence-only ledger. Created after draft work; no fabricated approval or state transitions. Acceptance criteria: research 25% verified; validated draft 25% verified; integration 30% pending; integrated QA/final handoff 20% pending. Overall verified progress 50%, not an estimate of remaining time.

Latest final review: BLOCKED pending reviewed delta approval/integration. Runtime report is rendered in `.ai-agent-kit/runtime/reports/AI-BUILDER-CONTENT-v2.txt` after the evidence records. Production readiness NOT_READY. Git remains a dirty concurrent worktree at baseline commit `d72dfb0605416752da8590206e33a932a673e9c0`; nothing committed or published by this task.

Provider-reported token usage: Unavailable. Actual billed cost: Unavailable. API-equivalent estimate: Unavailable; not inferred from subscription/tool activity. Paid provider execution: none performed by this task.

Memory candidates: None. No memory files changed.
