# Remove the two supplementary sections shown in the screenshots

Plan ID: REMOVE-SUPPLEMENTARY-SECTIONS-V1
Status: APPROVED by the human follow-up instructing completion, commit, push main and CI/CD monitoring. See the adjacent approval record.
Base commit inspected: `04c669b6517e28c2d30a3189e286c2dedb76be65`.

## Repository intelligence brief

Gate: DEGRADED. CodeGraph responded but returned unrelated status symbols and temporary checkout files; its coverage/freshness is not accepted as current evidence. CocoIndex and the local gate check did not return within the bounded investigation. Conclusions below are verified against targeted current source, not an exhaustive index analysis.

The worktree contains substantial concurrent changes, including `apps/web/src/seo/DiscoveryContent.tsx`. Preserve these edits and recheck the exact target diff before implementation.

Source-verified paths:

- `apps/web/src/features/DsaRoadmap.tsx`: imports `PublishedDsaCatalogLinks` and renders it after the roadmap dialog.
- `apps/web/src/features/workspace/PublishedDsaCatalogLinks.tsx`: owns the heading, cards, pagination, loading/error messages, and public Firestore catalog query shown in screenshot 1.
- `apps/web/src/App.tsx`: renders `DiscoveryOverview` after routed page content; `/projects` renders the main AI Builder experience separately.
- `apps/web/src/seo/DiscoveryContent.tsx`: renders an appended discovery overview on `/`, `/roadmaps`, `/roadmaps/dsa`, and `/projects`.
- `packages/domain/src/discovery/catalog.ts`: supplies the AI Builder heading, description and stage-guide list shown in screenshot 2.
- `functions/src/discovery/handler.ts` and `apps/web/src/main.tsx`: initial HTML contains discovery content, which the React app replaces on startup.

Stack: React / TypeScript / Vite, with Vitest and Playwright available. Relevant quality profiles: frontend, TypeScript and product content.

## Scope and implementation

1. `apps/web/src/features/DsaRoadmap.tsx`: remove the `PublishedDsaCatalogLinks` import and mount. This removes the entire supplementary catalog, including loading, errors, empty state and pagination, and prevents its component-owned query from running there.
2. `apps/web/src/seo/DiscoveryContent.tsx`: remove `/projects` from the `DiscoveryOverview` pathname allowlist. This removes the entire appended AI Builder heading, description and guide list from the running application. Preserve the current unrelated wrapper changes.
3. Inspect existing browser assertions that specifically require these removed sections; update only directly affected assertions if needed. Record the removed English/Vietnamese strings and states in a scoped product-content review.

Keep the main DSA roadmap, main AI Builder experience, individual problem URLs, individual guide URLs, content records, metadata, sitemap and backend contracts. No data deletion, dependency changes, deployment or generated-file edits are included.

## Impact, trade-offs and verification

Risk: low, reversible UI removal. Removing the DSA mount also removes one source of public catalog reads on that page. Users lose these supplementary navigation links. Direct destinations and main learning navigation remain available.

The initial server HTML and JavaScript-disabled fallback still contain the `/projects` discovery document. This plan targets the supplementary blocks in the running application. Removing discovery content from server responses is a separate SEO/fallback behavior change requiring a delta plan.

After approval: check the current target diffs, apply the two edits, run scoped TypeScript checking and existing discovery regressions, and inspect `/roadmaps/dsa` and `/projects` in both languages at desktop/mobile sizes. Confirm the two blocks are absent, primary experiences still render, and direct problem/guide routes still work. Check content review and final implementation review against the resulting diff. Record any unavailable browser or backend evidence explicitly.

Rollback: restore only the removed component import/mount and the `/projects` allowlist entry, preserving concurrent work.

Implementation, tests and browser verification: NOT_RUN pending reviewed-plan approval. Production: unchanged by this task. Memory candidates: None.
