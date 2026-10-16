# Release npm bootstrap repair v1

Status: concrete repair plan; workflow writer is CI chat. No workflow edit or push performed by this document.

Actual GitHub run38669637265 failed before application tests at `npm install --global npm@11.12.1`, with MODULE_NOT_FOUND promise-retry in the Node22.22.2 bundled npm10.9.7 Arborist rebuild path. Official npm/cli issue9151 and merged PR9152 describe this exact self-upgrade failure: old npm lazily requires a dependency after its own installation tree has been replaced.

Primary evidence: https://github.com/npm/cli/pull/9152 and https://github.com/phamhungptithcm/SatsunicCode/actions/runs/38669637265 . This explains this CI failure, not Sandbox, VCR OAuth, or overall release readiness.

Smallest proposed repair preserves Node22.22.2, npm11.12.1, packageManager, lockfile, workflow permissions, release mode and every existing gate. In the two jobs currently self-upgrading npm globally, install the exact npm11.12.1 package into a fresh job-scoped directory under RUNNER_TEMP using an explicit global prefix. Add only that directory's bin to GITHUB_PATH for subsequent steps. Verify the installed binary reports exactly11.12.1 before npm ci. The installing npm remains on its original tree. No sudo, global host installation replacement, ignored failures, version fallback, app dependency or image change.

Use a directory created by mktemp under RUNNER_TEMP; do not trust a pre-existing shared prefix. Reject missing/incorrect version and stop the job. The runner cleans temporary files at job disposal. Normal failure remains terminal.

Validation: reproduce successful separate-prefix install using actual Node22.22.2 and source npm10.9.7; assert original npm remains usable and exact target npm11.12.1 can invoke npm ci. Check YAML and both installation sites, run workflow/release contract tests, freeze exact diff, then normal fast-forward publication by the sole CI writer and actual quality workflow readback. Prior combined main workflow and registry diagnostics must be preserved. No provider credential or deploy step is enabled by this repair.

Authorization intake: this is a bounded implementation repair within the already approved full-release CI work and existing selected versions. CI must verify that authority against its current plan before editing/publishing; this document alone does not grant approval. Any Node/npm version change, permission expansion, gate removal or deployment-mode change is outside this repair.
