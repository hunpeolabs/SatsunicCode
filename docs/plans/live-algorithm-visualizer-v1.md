# Live Algorithm Visualizer — implementation plan V1

Status: APPROVED by user reply “Apporved” on 2026-10-15; implementation and verification recorded in [the task report](../evidence/live-algorithm-visualizer/REPORT.md). The planning snapshot below is retained as historical evidence.
Plan ID: LIVE-ALGORITHM-VISUALIZER-V1. Date: 2026-10-15.
Inspected commit: `04c669b6517e28c2d30a3189e286c2dedb76be65`, with pre-existing concurrent modifications.

## Outcome and approval boundary

Deliver a real, bounded JavaScript execution trace from the current DSA editor and selected public input, replayed below the existing editor. Reuse React, Monaco, local drafts, localization, workspace controls, Vitest and Playwright. Preserve remote Run/Submit, console, publication verification and grading semantics.

This is the concrete plan required by `.ai/workflows/plan-existing-system-change.md` step 15 and `.ai/guards/implementation-approval-gate.yaml`. The implementation request establishes the desired outcome; approval of this inspected plan is recorded in `docs/evidence/live-algorithm-visualizer/approval.md`. Approval covers the files and dependency below, implementation, local checks, and review fixes within this scope. It would not authorize deployment, provider activation, paid execution, publication, or unrelated changes.

## Repository intelligence and verified integration points

- Initial repository gate: DEGRADED; both indexes stale. One refresh completed. Subsequent gate: CodeGraph current/healthy, CocoIndex stale/failed health check. A CocoIndex semantic query returned results, but that does not override the failed gate. Continue with bounded source verification; do not claim exhaustive impact coverage.
- CodeGraph queried `ReferenceWorkspace PublishedEditor CodeEditor DsaExecutionPanel dsaStarter`; CocoIndex queried the editor/input/execution flow. Source was checked directly for critical facts.
- `apps/web/src/features/ReferenceProblem.tsx`: `/practice/:slug` workspace owns source, language, selected example/custom input, editor, console and Run/Submit. Its authored `contains-duplicate` variant has actual inputs; other reference entries do not. This layout has toolbar actions, not an existing dedicated visualizer sidebar. Add a small editor-side tool rail without rebuilding the workspace.
- `content/original/duplicate-check.ts`: JavaScript entry point is `containsDuplicate(eventCodes)`; selected input is an integer array. Custom inputs already have bounds. Reuse the input identity; apply stricter local visualization limits visibly.
- `apps/web/src/features/workspace/PublishedDsaWorkspace.tsx`: `PublishedEditor` owns `draft.source`, language, `ordinal`, public artifact and `DsaCapabilitiesInput`. JSON examples supply machine-readable input/output. Reuse this selection for both Run and Visualizer; never maintain conflicting selectors.
- `packages/contracts/src/dsa-public.ts` and `content/original/dsa/schema.ts`: JSON tasks use `export function solve(data)` and support Python, JavaScript, TypeScript and Java. Native `js-semantics-v1` tasks use different entry-point/harness contracts; they are not interchangeable with JSON inputs.
- `CodeEditor.tsx`: Monaco instance is held privately; no trace highlighting prop currently exists. Extend it with an optional original-source location and use Monaco decorations, without replacing the model or modifying source. `RecoverableCodeEditor.tsx` lazy-loads Monaco and preserves textarea fallback.
- `AuthoredDsaWorkspace.tsx` is explicitly review-only. Do not enable execution there as a side effect.
- Existing Run/Submit uses Firebase callable ports/session state. `ReferenceWorkspace.execute` currently reports unavailable/unverified execution; published execution uses `DsaExecutionPanel`. A local trace must never become a grading receipt or silently activate either provider path.
- Theme: the final overrides in `apps/web/src/styles.css` use Feedcode `--fc-*` light/dark tokens and mint accents. Use those tokens and existing icon/tooltip patterns, rather than the reference site's branding.
- Root manifests specify React 19, Vite 8, TypeScript 7, Monaco 0.55.1, Vitest 5 and Playwright 1.63. Acorn 8.19.0 is already transitively locked, but is not a declared web dependency.
- Relevant existing tests include `workspace-controls`, `workspace-session`, `dsa-execution-panel`, `dsa-published-sdk`, editor/loading recovery, drafts, workspace model and execution-session tests. Several E2E files are already dirty; preserve other work and add separate visualizer suites.
- Reference inspected: https://www.alg0.dev/big-o-notation. Adopt step controls, explanations, variable inspection and illustrative growth curves; no iframe, copied assets, algorithm gallery, or inferred trace from reference examples.

## First-release capability contract

| Capability | V1 scope |
| --- | --- |
| Language | JavaScript, explicitly documented supported syntax subset |
| Inputs | Current authored array case, or selected published `json-solve-v1` example |
| Entry point | Verified adapter selects `containsDuplicate` or `solve`; never guess from function names |
| Syntax | Functions and recursive calls, lexical scopes, scalar expressions, arrays/plain records, property/index access, declarations/assignment, if/else, for/while, break/continue, returns and explicit exceptions |
| Built-ins | Small audited set needed for fixtures, including array length/indexing, bounded push/pop and Math.floor; each has explicit semantics and operation accounting |
| Execution view | Arrays, scalar/record inspector, heap references, arguments, returns and call frames; selectable variable |
| Higher-level cues | Index reads/writes/comparison operands, observed pointer movements; swaps only when recorded value transfers establish them |
| Other languages | Visible unsupported state; no translation and no pretend analysis-only output |
| Native semantic harnesses | Unsupported in V1; do not reinterpret textual setup/call examples as JSON |
| Reference-only entries | Panel can explain missing executable input/contract; no invented test data |
| Trees/graphs/DP/linked lists | Generic bounded objects/arrays if representable; specialized renderers deferred |

Validate the complete AST before executing. Reject unsupported nodes/features even on untaken paths. Unsupported JavaScript must not silently run with altered semantics. Tests must cover evaluation order, short-circuiting, scopes, aliasing, numeric edge cases and exception behavior for admitted syntax. Default prototype access, constructors, getters/setters, imports, async/generators, dynamic code, host globals and arbitrary methods are unavailable. Add a capability only with semantics and limit tests.

## Safe execution, trace and replay

1. Add Acorn `8.19.0` as a direct exact web dependency, reusing the locked version. Parse in a lazy worker. The parser is not a security boundary.
2. Implement an AST interpreter with its own tagged values, environments and heap. Never use `eval`, `Function`, host object traversal, source-to-host callbacks or candidate JavaScript as native worker code. The interpreter is the boundary; the worker provides responsiveness and hard termination.
3. Worker imports only the parser and pure visualizer modules, with no Firebase/auth, application storage or network imports. Candidate code has no host API bindings. Only validated public input and source are sent to it; nothing is sent to AI or a remote runner.
4. Proposed hard defaults: 100,000 source characters, 64 KiB input, AST node/depth bounds, 100,000 interpreted operations, 2-second worker deadline (including parsing), call depth 128, 20,000 heap slots, bounded string units, 20,000 events and 4 MiB serialized trace including checkpoints. Enforce allocation and serialization limits before allocation; terminate the worker on wall deadline. These are logical resource limits, not exact process-RAM guarantees.
5. Versioned trace envelope `dsa-visualizer-trace-v1`: random run ID, source revision/hash, problem binding, language, entry point, selected input identity, terminal outcome, completeness/truncation reason, counters and analysis. Each event has monotonic sequence, original source span, event kind, frame ID, heap/environment deltas and supported operation counts.
6. Record line execution, assignment, array reads/writes, comparisons, call/return and exception events. Stable heap IDs preserve aliases; lexical/frame IDs distinguish shadowed and recursive locals. Tagged values preserve undefined, non-finite numbers and negative zero where supported.
7. Use compact deltas with checkpoints every 100 events, subject to the same total byte limit. Validate worker messages and trace sequence/identity/schema before accepting them. Seek restores from the nearest checkpoint and applies recorded deltas; it never executes code.
8. On execution or trace limit, retain a clearly marked partial trace with its last valid state. Never report its output as a completed run. Output, error messages and inspection rendering are bounded and displayed as text.

## UI and lifecycle

- Add a `Visualizer` sidebar control with icon, accessible label, tooltip, `aria-expanded` and `aria-controls`.
- Lazy-mount a panel beneath the editor, initially 40% of available editor-column height. Drag and keyboard resize, collapse, close and maximize/restore. Maximization keeps a usable editor strip; narrow screens use a full-width expandable bottom sheet with appropriate focus behavior.
- Preserve the console/test/result controls independently. Store only validated height and speed preferences locally; traces remain bounded in memory. Storage failure must not break editing or playback.
- Three tabs: Execution, Complexity, Variables & Call Stack. Include reset/back/play-pause/next/speed/timeline, step index, explicit Run & Visualize, and Live (off by default).
- Current source, language, entry point and shared selected input are the sole run inputs. Snapshot their identities at dispatch. Increment a generation on edit/input/language/problem changes and compare both generation and run ID before accepting results. Immediately mark earlier results outdated and remove old-line highlights.
- Live waits 800 ms after an input/source change, then parses/validates before running exactly that case. Seeking/playback/variable selection does not change execution dependencies. Explicit run cancels pending debounce and older work.
- Closing, collapsing, disabling Live, changing workspace, or unmounting stops automatic work and timers; worker termination plus identity guards prevents late overwrites. Reopening does not trigger a paid/remote action. No automatic remote execution exists in V1.
- Model Idle, analyzing, running, ready, playing, paused, completed, outdated, syntax error, runtime error, execution limit reached and unsupported explicitly. Preserve error locations and safe recovery actions.
- Synchronize recorded state, event explanation, inspector and Monaco decoration on selection. Decoration cleanup must handle model replacement, fallback, language switch and close without stealing editing focus. Textarea fallback provides a current-line indicator without changing source/selection on every frame.
- Keyboard controls stay scoped to the focused panel and do not intercept typing or existing Run shortcuts. Reduced motion removes animated movement; labels/shapes communicate read/write/compare state independently of color. Announce status changes without flooding assistive technology on autoplay.

## Complexity contract

- Separate static estimated complexity from final observed counters. Playback position never changes a complexity estimate or total-run metrics.
- Analyze the admitted AST using conservative rules and bound/data-flow evidence. Recognize constant work and supported monotone linear scans; combine sequential costs by dominant growth, not multiplication. Carry actual input-size symbols, source spans, assumptions, case type and built-in costs into each supported estimate.
- Do not infer bounds from indentation, loop depth, names such as `binarySearch`, or a single trace. Input mutation, ambiguous progression, shrinking/data-dependent loops, unsupported calls and unproved recursion produce “Unable to determine reliably” with a reason. A shrinking-loop fixture must either have a proven bound or remain unknown, never receive a nesting-only label.
- Estimate auxiliary space separately, excluding input storage and explaining whether recursion/output counts. Unknown space is valid even when time is supported. Observed heap slot/collection sizes are not byte-accurate memory measurements.
- Observed section: selected input dimensions, interpreted operations with counting definition, comparisons, writes, maximum call depth, peak supported collection sizes and partial/completed status. Event count is not CPU work; playback duration is not runtime.
- Interactive growth chart: all seven requested reference curves, selectable curves and illustrative input range, highlight supported estimate. Label input size and normalized theoretical growth. Provide explicit linear/log scale mode and overflow/clipping indicators; compute exponential/factorial curves safely in log space. Explain that curves are illustrative, not measured runtime. Do not display empirical scaling without actual multi-input runs.

## File-by-file implementation sequence

| File / area | Planned change |
| --- | --- |
| `apps/web/package.json`, `package-lock.json` | Exact direct Acorn dependency only; check lock diff for unrelated churn |
| `apps/web/src/features/workspace/visualizer/trace.ts` | Versioned local protocol, validation, identities, limits and tagged values |
| `visualizer/language.ts`, `visualizer/javascript.ts` | Language capability/analysis interfaces, parser admission and original locations |
| `visualizer/interpreter.ts`, `visualizer/visualizer.worker.ts`, `visualizer/executor.ts` | Restricted interpreter, bounded worker execution and cancellation |
| `visualizer/replay.ts`, `visualizer/useVisualizer.ts` | Checkpoint reconstruction, playback state, invalidation and race protection |
| `visualizer/complexity.ts`, `visualizer/ComplexityChart.tsx` | Conservative estimates and separate illustrative growth chart |
| `visualizer/renderers.tsx`, `visualizer/VisualizerPanel.tsx`, `visualizer/visualizer.css` | Array/generic/frame views, renderer interface, panel controls, responsive and reduced-motion styles |
| `visualizer/workspace-adapter.ts` | Explicit authored/published entry-point and public-input adapters |
| `apps/web/src/features/ReferenceProblem.tsx` | Sidebar toggle, shared selected-case binding, dock and highlight props |
| `apps/web/src/features/workspace/PublishedDsaWorkspace.tsx` | Reuse public example ordinal/source, mount shared dock/tool rail |
| `apps/web/src/features/workspace/WorkspaceIcon.tsx` | Visualizer icon following existing SVG conventions |
| `apps/web/src/features/CodeEditor.tsx`, `workspace/RecoverableCodeEditor.tsx` | Optional original-line decoration and fallback indicator; clean lifecycle |
| `tests/unit/visualizer-*.test.ts`, `tests/fixtures/visualizer/*` | Parser/runtime/security/trace/replay/complexity/controller fixtures |
| `tests/e2e/live-algorithm-visualizer.spec.ts` | Real editor, worker, controls, responsive layout, keyboard and reduced motion |
| `docs/features/live-algorithm-visualizer.md`, `docs/evidence/live-algorithm-visualizer/*` | Capability matrix, counting/estimate definitions, executed results and product-content/final review evidence |

Paths abbreviated as `visualizer/*` are under `apps/web/src/features/workspace/visualizer/`. Module boundaries may be split for readability within this folder without expanding behavior. Shared contracts, server execution, generated problem artifacts, review-only execution controls, CI and release files are outside scope. Recheck current diffs before touching any integration file.

## Verification and acceptance

1. Unit fixtures: linear search, binary search on sorted arrays, bubble sort, two pointers, recursion; additional sequential loops, shrinking inner loops, empty input, aliasing, scope shadowing, nested calls and early return. Compare complete interpreter outputs and post-call mutations to normal JavaScript for repository-owned fixtures only. Native test execution is never a production candidate runner.
2. Security/limits: global/constructor/prototype escapes, dynamic imports, oversized/deep syntax/input, allocation growth, long strings, infinite loops, recursion, exceptions, malformed trace messages and truncated checkpoints. Check safe failure and deadline termination.
3. Replay/controller integration: every step versus recorded states, backward seeking across checkpoints, returning frames, object aliases; fake-timer 800 ms debounce, syntax-invalid edits, obsolete completion, input changes, no execution on seek, cleanup on close/Live off and retained-data bounds.
4. Browser: the actual workspace opens/closes/resizes/collapses/maximizes the panel; current editor contents and selected input drive the real worker; edits immediately invalidate traces; controls and editor-line highlighting agree with the trace; console, drafts and existing Run/Submit availability remain intact. Cover both integration surfaces and unsupported capability states.
5. Desktop/mobile, light/dark, English/Vietnamese, keyboard and reduced motion; inspect screenshots plus accessibility checks. Browser fixtures stay test-only and never provide predefined product animations.
6. Commands after implementation: focused `vitest run tests/unit/visualizer-*.test.ts` plus impacted drafts/workspace/execution-session tests; root `npm run typecheck`; `npm run build -w apps/web`; focused Playwright visualizer/editor/console regressions using isolated report paths. Report unrelated baseline failures separately. Do not overwrite other lanes' browser reports or artifacts.
7. Apply `.ai/quality-profiles/{typescript-javascript,web-app,visual-design,animation-motion,product-content}.yaml`; use `write-product-content` with per-state string inventory and all eight principles. Run `final-implementation-review` only against implemented, verified current changes; fix in-scope findings and repeat until a fresh cycle passes.

## Risks, alternatives and remaining unknowns

- Risk level: high for interpreting untrusted programs; medium for shared editor lifecycle/layout. Main risks are incomplete JS semantics, reference/alias corruption, memory amplification in checkpoints, stale results, and disrupted editor/console behavior. Admission checks, a tagged heap, bounded transport, differential tests and integration regressions are release gates.
- A plain worker plus native eval is rejected: worker isolation alone does not remove host access. A new remote debugger/backend would introduce provider qualification, billing and operational scope; defer it. A WASM runtime with AST instrumentation is a possible later route, but requires a separately reviewed instrumentation and dependency plan.
- V1 deliberately supports a subset, not all JavaScript or every existing starter solution. Display exact rejection reasons. Do not broaden syntax to make examples look successful without semantics tests.
- Baseline tests and browser behavior have not been run in this planning pass. No claims about provider availability beyond inspected source, deployed state or production readiness are made.
- Concurrent worktree drift can invalidate this snapshot; verify the integration files and manifests immediately before implementation. Existing dirty E2E/release/provider files must remain owned by their current work.

## Planning-time task report (historical)

- Completed: source/reference inspection, one index refresh, integration/capability decisions, concrete impact/implementation/validation plan.
- Remaining: reviewed-plan approval; all implementation, fixture comparison, unit/integration/E2E checks, product-content review and final implementation review.
- Feature acceptance: NOT_IMPLEMENTED. Tests/build/static analysis: NOT_RUN (planning only).
- Repository intelligence: DEGRADED. Worktree: pre-existing dirty state; this task adds this plan only, plus index refresh local state.
- Final implementation review: NOT_RUN, zero implementation review cycles. Production readiness: NOT_READY.
- Provider-reported tokens and actual billed cost: Unavailable. Memory candidates: None.
