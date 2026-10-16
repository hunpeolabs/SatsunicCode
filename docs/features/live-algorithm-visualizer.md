# Live Algorithm Visualizer

The DSA editor's **Visualizer** rail button opens a dock below the current editor. Opening the panel automatically traces and plays the selected test case. **Details** reveals test-case selection, complexity, variables and call frames. The local trace uses the exact draft, language, entry point and public input selected in that workspace. It is a teaching tool, not a trusted grading receipt. Existing Run, Submit and console controls keep their existing behavior.

Live is on by default, as requested for automatic demonstration. Opening the panel or editing code waits 800 ms, validates the entire syntax tree, and executes only the selected input. Successful traces automatically play once; errors and partial traces never autoplay. Pause and seek retain the selected step until the code/input changes or the user resumes. Disable Live for manual Run & Visualize and playback. Changing code, language or input immediately marks old results outdated. Cancelled workers and old run IDs cannot replace a newer result. Seeking never executes the program. Closing, collapsing, disabling Live, hiding the document or leaving the workspace cancels unnecessary work. Reopening automatically traces the current draft again.

The compact dock starts at 28% of its editor column, with arrays and one step explanation visible by default. Drag the separator or use its arrow/Home/End keys to resize between 20% and 75%; expansion preserves the editor above it. Mobile uses a full-width bottom sheet with a 210px minimum. Advanced content is under Details; expand remains available. The compact V2 height preference intentionally replaces the old 40% default. Height and speed are the only visualizer preferences saved locally; traces stay in memory. Playback supports reset/back/play/pause/next and seeking. Space and arrow shortcuts work inside the panel, without intercepting input controls. Reduced-motion removes transitions.

## Current capabilities

| Area | Supported now | Limitations |
| --- | --- | --- |
| Authored practice | Current `containsDuplicate` JavaScript draft and selected integer-array example/custom console input | Reference-only problems without a valid executable input contract remain unsupported |
| Published JSON problems | Current `export function solve(data)` JavaScript draft and selected public example | `js-semantics-v1` native harnesses cannot be substituted with JSON |
| JavaScript syntax | Named top-level functions and recursion; `let`/`const`, lexical scopes, if/else, for/while, break/continue, returns, scalar arithmetic, strict comparisons, short-circuiting, arrays/plain records, index/property reads and writes, `throw new Error(message)` | No var, destructuring, nested functions/closures, arrow functions, classes, imports, async/generators, prototypes, implicit object conversion or arbitrary host APIs. Unsupported AST nodes are rejected even on untaken paths |
| Built-ins | Array length/indexing, direct push/pop calls, Math.floor/ceil/abs/min/max, bounded console.log | Method extraction is unsupported; arbitrary methods/constructors are unavailable. Value-dependent unsupported operations can terminate a partial trace |
| Other languages | Visible capability/error state | Python, TypeScript and Java have no tracing or analysis in this release. Code is never translated |
| Visuals | Indexed arrays, read/write/comparison markers, selectable array, stable aliases, recorded integer-variable markers, optional range endpoints, generic records, variables, call frames and returns | Range endpoints are explicitly selected recorded variables. No guessed algorithm, swap or search-range events. Linked structures, trees, graphs and DP tables use the generic view; dedicated renderers are deferred |
| Editor | Monaco original-line decoration; textarea fallback shows the selected source line | No rewriting the model or moving the user's selection during playback |
| Locales | English/Vietnamese controls, state labels and event explanations | Raw parser/interpreter diagnostics and detailed analysis reasons remain English, explicitly labeled in the Vietnamese UI |

Rendering is bounded to 100 array choices/cells, 100 objects/properties, 100 variables per frame and the latest 32 call frames. The UI discloses these display bounds. Complete recorded state is still used for replay, within execution limits.

## Recorded animation

The compact array stage uses signed numeric bars with a shared zero baseline; height is relative to the currently displayed values, not runtime or complexity. Mixed/non-numeric arrays retain readable cells. Long cell text is truncated visually; full values remain in the variable/object inspector. Up to three recorded integer variables matching visible indexes have moving markers; these are not inferred algorithm pointers. Comparison brackets connect recorded accesses only. A write changes the bar and briefly fades the prior value when adjacent recorded state is available. No guessed swap, sorted region or search range is shown.

Motion connects adjacent forward playback steps within the same run and object. Duration follows playback speed (at most 320 ms). Pause, seek, backward step, reset and run/object changes cancel movement and show the exact selected state. Reduced-motion removes transitions and decorative effects. Numeric text and event explanations always show the recorded state; interpolated shapes are only a transition. Cells are capped at 100. No animation library, remote request or interpreter change is introduced by this refinement.

## Execution and security boundary

`javascript.ts` parses with pinned Acorn 8.19.0 and admits an explicit AST subset. `interpreter.ts` walks it using private environments and a Map-backed heap. It does not use eval, Function, candidate native JavaScript, DOM, filesystem, network, or application credentials. Prototype/constructor keys and host globals are rejected. The worker imports only pure tracing modules. The restricted interpreter is the security boundary; the Web Worker provides responsiveness and termination.

Default limits in `trace.ts`:

| Resource | Bound |
| --- | --- |
| Source / input | 100,000 source characters / 65,536 UTF-8 JSON bytes |
| AST | 12,000 nodes / depth 80 |
| Execution | 100,000 counted interpreter operations / 2-second interpreter deadline |
| Worker | Terminated at 2.5 seconds, including startup allowance |
| Calls | 128 nested function calls |
| Logical allocation | 20,000 cumulative collection/variable slots; array length at most 20,000 |
| Strings / output | 16,000 UTF-16 units per string or output line / 100 console lines |
| Trace | 20,000 events / conservative 4 MiB budget including checkpoints |

These are logical bounds, not exact process memory guarantees. Allocation and snapshot-size checks precede materialization; the outer deadline also bounds parsing. Limits retain a valid partial prefix where available. A hard worker termination has no completed trace. All diagnostics render as text. No source is sent to AI or remote execution, and this feature creates no remote execution charges.

`dsa-visualizer-trace-v1` records run ID, monotonic local code revision, language, entry, input identity, event sequence, original source line/column, frame identity, state deltas and counters. Stable object references preserve aliases. Checkpoints occur every 100 events. Schema/identity/location checks and replay consistency validation reject corrupt references, frame transitions and checkpoints. Backward stepping reconstructs state from a checkpoint without rerunning code.

## Complexity and metrics

Static estimates and observed execution are separate. The analyzer proves only constant work and a narrow increasing array-scan rule. Sequential scans add costs. The selected input must satisfy the rule's array-shape assumptions; it is never used to infer growth from one run. Each result states a worst-case upper bound, source lines, bound variables and fixed-size-scalar assumptions. Early returns can reduce work. Nested/shrinking/data-dependent loops, recursion, unsupported calls, input mutation/shadowing, strings and unproved allocations decline reliable estimates instead of guessing. Auxiliary input storage is excluded; space is only labeled O(1) when supported, otherwise unknown.

Observed values are totals for the recorded run/prefix and do not change during playback:

- Input value nodes count the JSON root and recursively visited values, not `n` or bytes.
- Interpreter operations count evaluated AST nodes and loop iterations, including explicit built-in iteration ticks. They are not exact CPU work or trace-event count.
- Comparisons count evaluated supported comparison operators. Writes count initialized/updated variables and collection writes/removals.
- Maximum call depth excludes the Program frame. Largest observed collection counts array length or record properties. Allocated slots are cumulative interpreter allocations, not live auxiliary memory or exact RAM.
- Playback duration is never presented as algorithm runtime.

The interactive chart includes O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ), and O(n!). Curves are illustrative normalized theoretical growth, with selectable curves/input range and linear or log(1 + growth) scaling. Log-space computations keep exponential/factorial values bounded. Changing the chart never runs code. There are no empirical scaling claims.

## Module boundaries and verification

`language.ts` defines analysis; `executor.ts` defines cancellable execution; `trace.ts`/`validation.ts` define the local protocol; `replay.ts`/`useVisualizer.ts` manage replay/lifecycle; `renderers.tsx` exposes renderer props; `complexity.ts` owns proof rules; `editor-integration.ts` provides a small external highlight channel to avoid rerendering the workspace per step. `workspace-adapter.ts` binds existing problem contracts. Backend contracts and grading services are unchanged.

Run locally with the repository's Node 22 installation:

```sh
node_modules/node/bin/node node_modules/vitest/vitest.mjs run tests/unit/visualizer-presentation.test.ts tests/unit/visualizer-runtime.test.ts tests/unit/visualizer-complexity.test.ts tests/unit/visualizer-controller.test.ts tests/unit/workspace-drafts.test.ts tests/unit/dsa-workspace-model.test.ts tests/unit/dsa-execution-session.test.ts
PATH="$PWD/node_modules/node/bin:$PATH" npm run typecheck
PATH="$PWD/node_modules/node/bin:$PATH" npm run build -w apps/web
node_modules/node/bin/node node_modules/@playwright/test/cli.js test --config tests/fixtures/visualizer/playwright.config.ts
```

The browser suite builds and serves the real application shell, plus actual published workspace components and real workers on isolated loopback ports 28861/28862, blocks external HTTP, and covers Chromium, Firefox and WebKit. The published parent uses an owned public-artifact fixture, not a production publication. Native differential execution is confined to immutable repository-owned test strings in Node VM; user code never enters that path.

See [motion verification](../evidence/live-algorithm-visualizer-motion-v3/REPORT.md), [compact/autoplay verification and review evidence](../evidence/live-algorithm-visualizer-compact-v2/REPORT.md) and [original runtime evidence](../evidence/live-algorithm-visualizer/REPORT.md). Local results do not establish deployed availability or live trusted grading. No deployment is part of this change. Rollback consists of reverting the scoped source/dependency changes; no database or backend migration is required.

The practice workspace mobile header keeps navigation, title, bookmark and account action in one row. The visible Google action reads “Sign in” / “Đăng nhập” on mobile while its accessible name retains the Google provider. Question/Code remain keyboard-operated view buttons, styled as compact underline navigation. Desktop labels and authentication handlers are unchanged.

## Source editor

The DSA Monaco editor provides syntax colors for JavaScript, TypeScript, Python and Java, line numbers, indentation guides, bracket colors, automatic indentation on Enter, Tab/Shift+Tab and selection indentation controls. The Tab mode control switches between indentation and keyboard navigation (Ctrl+M, or Ctrl+Shift+M on macOS). Language changes retain the selected mobile Code/Question view while drafts stay isolated by language.

Format code / Shift+Alt+F pretty-prints JavaScript and TypeScript with the repository's existing Prettier package. It loads only on request in a separate parser Worker, never executes source, has a 100,000-character input/output bound and an eight-second watchdog. Edits, model changes and unmount cancel obsolete work; version checks prevent overwrites. Formatting preserves a cursor offset and is one undo operation. Python/Java have automatic and selection indentation, without a claimed full-document formatter. Formatting does not run on every keystroke. Syntax-color support does not imply Visualizer execution support; the tracer still supports only its documented JavaScript subset.

The plain textarea remains an explicit preference and recovery fallback; Enable syntax colors restores the full editor without replacing the draft. Existing recovery writes and save/conflict rules are retained. Visualizer line updates use Monaco decorations directly; the fallback's line subscription is mounted only when the fallback is actually rendered.

The workspace uses Monaco's established textarea/IME input path (`editContext: false`) consistently across browsers. A Chromium rapid-input QA probe lost a character on the experimental EditContext path. Language grammars load asynchronously; syntax-aware indentation is verified after their tokens are ready. This changes Monaco's internal input mechanism; the visible editor, syntax colors and supported shortcuts remain Monaco.
