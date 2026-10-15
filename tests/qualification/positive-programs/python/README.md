# Python correctness programs

All **420 current Python `json-solve-v1` tuples** have a standalone `<slug>.py` defining `solve(data)`. Each program implements its algorithm in Python. Programs contain no answer replay tables, private expected outputs, network calls, author-tool imports or calls into another language. `families/*.py` are the maintained algorithm sources; `build_manifest.py` bundles the required helpers into each standalone program. Regenerate instead of editing a bundled file.

`manifest.json` is the current tuple-to-source map, including revision, public artifact hash, comparison policy and SHA-256. `inventory.json` preserves the initial discovery snapshot; its initial MISSING labels are historical, not current implementation status. The backend-owned `../../runtime-tuples.generated.json` remains canonical for paths and tuple identity. No archive or native tuple is substituted or omitted.

Local preparation passed **14,083 cases across all 420 programs**, using public examples, each author's maximum input and up to 32 seeded random inputs per program, deduplicated by input. Outputs were checked by the current repository comparator, including alternative-result policies. Twelve tooling guard checks passed. The current full report is `local-check-567ede2b85c7.json`; individual batch reports are retained as earlier evidence. Do not add their totals to the full report.

Local Python is **3.14.4**. Syntax was checked against Python 3.13 grammar, but the pinned 3.13 interpreter and sealed OCI campaign have **NOT_RUN** status. This is trusted, repository-owned source preparation, not a sandbox for learner submissions and not runtime qualification. Never use these host-side helpers to execute uploaded or unreviewed learner programs. The backend owns execution through the protected wrapper, negative/invalid sources, all Run ordinals, Submit suites, resource containment and provider acceptance.

Reproduce from the repository root with existing installed dependencies:

```sh
python3 tests/qualification/positive-programs/python/build_manifest.py
python3 tests/qualification/positive-programs/python/prepare_author.py
python3 tests/qualification/positive-programs/python/check_batch.py
```

A bounded batch can append family names, for example `arrays-a sliding-window`. `prepare_author.py` copies author TS/JSON byte-for-byte to a private temporary tree and compiles it as CommonJS with the installed pinned Node/TypeScript compiler. It changes no source bank or package manifest. `check_batch.py` rejects source/clone drift before comparison. Author TypeScript is used only to prepare and compare fixtures; every tested algorithm executes in Python. Raw corpus/results stay in mode-0600 files under mode-0700 private temporary directories. Reports contain counts, case IDs, source/input hashes and error classes, not private case values.

`verify_tooling.py <private-corpus-path>` checks missing/duplicate/stale bindings, missing/duplicate outputs, exclusive private-file creation and output permissions. It uses the first trusted owned program from an existing private corpus, without changing the catalog or learner programs. `validation.json`, `review.json`, `quality-review.md`, `completion.md` and `handoff.json` capture the scoped evidence and residual gates.

Ownership is limited to this directory. No changes to source banks, catalog/revisions, harness, wrapper, containment, runtime configuration, manifests, dependencies, production data, cloud resources or deployment are included. No commit or push was performed by this fixture lane. The Profile final evidence and shared UI/release ownership remain separate.

Source completion and local preparation are complete. **Production remains NOT_READY** until the backend campaign and parent release gates pass. Repository intelligence remains DEGRADED due stale indexes; bounded source verification and actual local checks support this lane only. The mandatory governed-runtime review receipt is NOT_RUN because its CLI is unavailable on this task's PATH; the local review/report are preserved for the coordinator, without claiming a successful release review.
