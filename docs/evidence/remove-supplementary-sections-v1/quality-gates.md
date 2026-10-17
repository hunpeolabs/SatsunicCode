# Scoped integration quality gates

Review scope: UI removal plus authorized local source and CI repairs. Evidence refers to current dependency bytes; post-core test/operator-only deltas are recorded in validation-ledger.json. Publication and exact-SHA GitHub CI are separate pending acceptance criteria.

| Gate | Status | Evidence / scope |
| --- | --- | --- |
| Compilation | PASSED | Typecheck, Functions build/seal134, web build; final test-only typecheck |
| Unit tests | PASSED | 2299 passed,189 existing conditional skips; budget delta41 passed |
| Integration tests | PASSED |210 tests across9affected pairs,0fail/skip/flaky; six current-seal receipts plus three exact unchanged-dependency receipts; release537/config15/harness22 passed |
| Static analysis | PASSED | TypeScript and actionlint; diff whitespace check |
| Architecture checks | PASSED | Bounded source/caller review, release policy/fixture/provenance contracts; repository indexes DEGRADED |
| Language/version profile | PASSED | typescript-javascript; pinned Node22.22.2/npm11.12.1 |
| Platform/domain profile | PASSED | universal/web-app; Firebase auth/rules and source/runtime evidence boundaries retained |
| Public web SEO/GEO | PASSED | seo-geo;64 discovery unit checks and built discovery artifact validation; metadata/server discovery retained |
| Visual design | PASSED | visual-design; current ENdesktop/VImobile screenshot/DOM proof; primary roadmaps preserved |
| Product content | PASSED | product-content-review.md and final-ui-proof.json; all eight principles, removed states, locale and direct guide reviewed |
| Animation and motion | NOT_APPLICABLE | No new or changed animation |
| Language-aware static analysis | PASSED | TypeScript current scope; actionlint workflow |
| Security | PASSED | Bounded secret-signature scan; existing auth/consent/admission/fail-closed guards retained; high-severity audit threshold passes,26moderate findings remain |
| Database migration | NOT_APPLICABLE | No schema migration in final integration delta |
| API compatibility | PASSED | No new public API change in integration delta; current callable names verified in tests |
| Observability | PASSED | Failed diagnostics retained, cancellation/cleanup reviewed, no evidence fabricated or retry/skip allowance added |
| Diff self-review | PASSED | Exact owner patch hashes; intentional DSA composition; local-source-intake decisions |
| Final implementation review | PASSED | Cycle4 reviewed frozen code manifest and all scoped local evidence; cycles1–3 preserved. Whole-task publication/CI handoff remains pending. |
| Search metadata/crawler/claims | PASSED | Existing server/no-JS discovery retained; no new product claim |
| Responsive/accessibility/states | PASSED | EN1280/VI390 in-context proof; DSA200% on three engines; accessible primary headings and no overflow; full screen-reader session NOT_RUN |
| Product language semantics | PASSED | Removal introduces no replacement copy/false success; existing unavailable states retained |
| Animation lifecycle | NOT_APPLICABLE | No animation change |

Local Java24 is not CI Java21. Local macOS is not Ubuntu/provider/production proof. Full37 exact-SHA CI remains pending. Production readiness: NOT_READY; deployment/tag/provider/Growth work outside this lane. CLI runtime reporter unavailable; this manual report follows the fail-open rendering rule, without relaxing the final review gate. Token usage and actual billed cost: Unavailable. Memory candidates: None.
