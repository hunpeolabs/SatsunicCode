# Release regression: restore AI Builder stage-number search

Status: APPROVED. The user answered “Duyệt đúng bản sửa này” to approval question `call_066439e51eec45288b06ef59217c60b0`. Only the exact one-line application repair below and its validation are authorized by that decision.

## Evidence and exact impact

Local full general-builder run `general-snapshot-20261016-5` executed 36 cases. The map context test failed at `tests/e2e/ai-builder.spec.ts:571`: searching `01` rendered zero stages instead of stage 01. The production component at `apps/web/src/features/AiBuilderRoadmap.tsx:115` searches only `[s.title, s.outcome, s.pilot.lessons]`, omitting the displayed stage number `s.n`. The domain's existing search contract includes that number. This is an application regression, not a timeout or selector issue.

## Exact proposed change

Change the filter input in `apps/web/src/features/AiBuilderRoadmap.tsx` from:

```ts
JSON.stringify([s.title, s.outcome, s.pilot.lessons])
```

to:

```ts
JSON.stringify([s.n, s.title, s.outcome, s.pilot.lessons])
```

Keep existing case handling, phase intersection, ordering, zoom/pan state and empty-state behavior. No schema, API, billing, provider, quota, security, infrastructure or other product behavior changes. Risk is low and limited to matching a stage by its already displayed number.

## Validation and rollback

Keep the existing failing E2E assertion for `01` exactly intact; require one stage, preserved query/zoom after opening and closing its dialog, and unchanged keyboard/pan/reset behavior. Run the complete builder group, affected unit checks and TypeScript. Complete product-content review for filter-result meaning (no new displayed strings) and final implementation review. The prior build remains the rollback source; no deployment until every release gate passes.

## Approval boundary

The previously approved release delta permits harness repairs and explicitly says application behavior changes require a separate delta plan. Approval here authorizes only the exact stage-number search repair and proportional verification above. The separately approved USD 5 successor ceiling remains unchanged; this repair spends no provider budget.
