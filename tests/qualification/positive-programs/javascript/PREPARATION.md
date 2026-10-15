# JavaScript / TypeScript positive-program preparation

Approved boundary: `docs/plans/dsa-correctness-fixture-completion-v1.md`, assigned JavaScript and TypeScript language directories only. Frozen UI files, public content, private banks, native fixtures, campaign/runner code and the smoke seal were not edited.

Coverage: all420current JSON artifacts in18families,420standalone`.mjs` and420standalone`.ts` programs. Each exports `solve(data)` and computes the algorithm from input. Sources are adapted at preparation time from the author reference expression plus its lexical transitive helpers. They do not import author tooling, schemas, banks or expected tables at learner runtime, and do not invoke another language or external service. Heap, union-find, tree/list, graph, DP and other helpers are included only when referenced by the algorithm. Largest JS3712bytes; TS3841bytes.

`prepare-programs.cjs` reads the fixed author-family list, uses pinned Node's TypeScript transform and existing Acorn parser to extract algorithm closures, checks free identifiers against local bindings and standard JavaScript globals, rejects runtime imports and forbidden capabilities, and emits the canonical paths from backend-owned `runtime-tuples.generated.json`. Running it twice produced byte-identical manifests. All18author-file hashes and canonical inventory hash were rechecked before handoff. Generated sources must be changed through this tool, not edited directly.

Commands (pinned workspace Node22.22.2):

```sh
node_modules/node/bin/node tests/qualification/positive-programs/javascript/prepare-programs.cjs
node_modules/node/bin/node tests/qualification/positive-programs/javascript/check-programs.cjs
```

Preparation evidence: JS420/420syntax checks and TS420/420`--experimental-strip-types --check`; static AST audit confirms named solve export, zero runtime imports/forbidden capability references, source hashes and bounded source size. Latest compile reports record milliseconds and seconds. TypeScript files intentionally follow the existing native fixture convention: `@ts-nocheck` runtime assets with a typed solve boundary; no application type-safety claim. The actual runner uses Node type stripping. Root noEmit also passed after generation.

No generated learner program was executed on the host. Root explicitly kept this lane to compilation/static preparation; correctness comparison, real json-wrapper UID/platform behavior, qualified sealed OCI execution, negative/invalid cases, containment and provider acceptance belong to backend/CI. Their status remains UNVERIFIED / NOT_RUN. Syntax timings are not solve/Run/Submit latency.

Manifest hashes at generation: JavaScript `12ec0b41d6745060a231f61b963da9de89d946f2bec375285ad8a3ec7df5a276`; TypeScript `8c56862747995d57366609a3bb96debe76488237165af874cef4ff5791c0a342`. Each manifest maps exact slug/revision/interface/publicArtifactHash/language/source SHA. Each inventory states total420,implemented420,missing0,unsupported0. These are implementation counts, not correctness qualification counts.

Review: source-backed closure extraction, path ownership, exported interface, standalone dependency boundary, deterministic output, source hashes, Node syntax and frozen UI preservation checked. No unresolved preparation findings. Repository intelligence DEGRADED (healthy stale indexes); CodeGraph then CocoIndex queried and critical conclusions verified against source. Quality profiles: universal, TypeScript/JavaScript and test-fixture runtime. Product content gate not applicable: no user-facing UI text or displayed-data behavior changed.

No paid/cloud calls, deployment, dependency changes, runtime resets, commits or source-bank mutations in this lane. Full release NOT_READY until the separate runtime/provider gates pass. Token usage and billed tool/LLM cost: Unavailable. Memory candidates: None.
