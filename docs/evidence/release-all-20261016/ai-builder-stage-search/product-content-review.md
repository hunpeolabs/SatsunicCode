# Product Content Review — AI Builder stage-number search

## Scope
- Surface/component: web AI Builder roadmap search, `BuilderCurriculumView`.
- Changed application file: `apps/web/src/features/AiBuilderRoadmap.tsx`, one search-input line.
- Audience/task: learners finding a displayed curriculum stage by its number.
- Business outcome: stage discovery agrees with the existing curriculum numbering.
- Locales/platform: EN/VI, responsive React web; native search input, select, buttons and dialog.
- Apple HIG compliance: not applicable; supplied human-centered principles applied without an Apple-platform claim.
- Reviewer/date: Codex manual review, 2026-10-16.

## Context And Evidence
Verified: `s.n` is the displayed stage number. The old component serialized title/outcome/lessons but omitted that number. The domain contract already searches numbers. Human approved adding only `s.n`; test expectations remain unchanged. Existing search lowercasing/trimming, phase intersection, ordering and dialog/map state remain in source.
Assumptions: none needed for this exact data field addition.
Unknowns: current full production acceptance is separate and blocked. Initial group had34 passes/2 failures. Current follow-up builder-two-fixes-20261016-1 passed36/36 with no failures/skips/flakes; historical failure evidence is retained.

## Content Inventory
| Location | State | Current/proposed content | User job | Evidence |
| --- | --- | --- | --- | --- |
| `#ab-search` | Input | Unchanged `Find a stage` / `Tìm chặng` label and placeholder | Find displayed stage `01` | Number added to existing filter input |
| `.ab-main > p[role=status]` | Filtered result | Existing singular/plural stage count | Understand matching count | Count derives from the same filtered array as map nodes |
| `.ab-empty` | No results | Existing no-match message and Clear filters / Xóa bộ lọc | Recover from zero matches | Unchanged empty-array branch and clearFilters handler |
| Stage node | Match | Existing stage number/title | Open chosen stage | Same selected stage object and dialog handler |
No new or rewritten visible/accessible strings.

## State Coverage
| State | Applicability | Evidence/rationale |
| --- | --- | --- |
| Default/action | Applicable | Existing empty search shows all stages; query filters locally |
| Loading/pending/disabled | Unchanged | Search runs on already available curriculum; existing loader/recovery cases retained |
| Empty/no result | Applicable | Existing zzzzzz and clear-filter browser assertions retained |
| Success | Applicable | Existing 01 case requires one node and `1 stage`, then open/close and retained query/zoom |
| Error/recovery | Unchanged | Existing loader, invalid link and copy failure assertions retained |
| Offline/stale/partial | Unchanged | Existing bundled/offline curriculum tests retained |
| Unauthorized/forbidden | Not applicable to filter | No authorization or network change |
| Confirmation/destructive | Not applicable | Pure reversible local filter |

## Data Semantics
Stage number is a curriculum identifier string such as `01`, not measured progress or achievement. Source is the same current `builderStages` object used to render nodes. Zero matches remains a genuine filtered empty state. No currency/time aggregation, persistence, provider I/O, new data collection or permission change.

## Mandatory Human Interface Principles
| Principle | Status | Evidence |
| --- | --- | --- |
| Purpose | PASSED | Existing 01 assertion finds one node and announces 1 stage |
| Agency | PASSED | Search query and zoom retained after dialog close; clear filters passes across EN/VI |
| Responsibility | PASSED | Pure local matching; no new consent, spend, persistence or authority |
| Familiarity | PASSED | Existing labeled web search, displayed stage identifier and terminology preserved |
| Flexibility | PASSED | Current group passes EN/VI narrow/wide, 200% text, keyboard journey and native mouse drag after exposed-hit-point fixture correction |
| Simplicity | PASSED | No added control, message or interruption |
| Craft | PASSED | Current full group36/36 passes count/node agreement, recovery, native drag and mobile assistant after real analytics decline |
| Delight | PASSED | Direct number lookup and retained query/zoom verified; no added interruption or decorative effect |

## Platform Fit And Pattern Checks
Native web form controls, labeled search, result status and existing dialog/focus behavior are retained. Feedcode design system and branding unchanged. No Apple-only expression or assets introduced. Writing/labels: unchanged; feedback: existing polite status; alerts/destructive choices: not introduced; onboarding: not introduced; permissions/privacy: unchanged; accessibility/localization: current group passes keyboard, axe, EN/VI,200% text, native map drag and mobile assistant interactions. RTL is outside the existing EN/VI scope.

## Gate Results
PASSED for the exact approved stage-number repair and its preserved browser behavior. Current follow-up: typecheck PASS, unchanged affected unit source previously15/15 PASS, current full group36/36 PASS and current-source bundle revalidation PASS. The prior offscreen-drag and consent-overlay failures were fixed in the test harness through native visible interactions; no application behavior was changed beyond the approved line. All eight principles, platform fit, meaning/behavior, context, tone, brevity, states, data/privacy, accessibility, localization/text expansion, terminology and in-context verification pass within this bounded EN/VI web scope. Full production acceptance is separate and remains blocked.

## Verification Evidence
- Commands: npm run typecheck; vitest run tests/unit/ai-builder.test.ts tests/unit/ai-builder-v3.test.ts --maxWorkers=2.
- Browser: general-builder Chromium, current run builder-two-fixes-20261016-1,36/36 PASS, cleanup FREE_BIND_VERIFIED, inputDigest6be756eb5890415a075e6cc1b5dd4959878816d8389cc7582d4f27c486c72491; verifyBundle current-source validation PASS.
- Viewports: existing EN/VI 320/390/1280/1440 cases; actual rendered 200% font expansion test.
- Keyboard: existing map controls, Enter, Escape, dialog focus/return; axe checks. Real screen-reader audio was not tested.
- Local results are not deployed/provider acceptance.

## Decision
Product Language Gate: PASSED for this scoped repair; both previous browser failures resolved and complete current group passes. No additional owner decision is needed for this approved line. Overall production release remains separately blocked.
