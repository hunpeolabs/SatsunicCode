# Pinned npm bootstrap repair

Scope: approved CI/CD blocker remediation, source-only until reviewed publication. Preserve Node22.22.2, npm11.12.1, dependency locks, prepare policy, production guards and registry-only stage. No application runtime, API, database, credentials or provider permission changes.

Observed run38669637265 fails before tests while active npm10.9.7 self-upgrades in its own global installation. Root matched the promise-retry lazy-load failure to official npm/cli PR9152. Verify and candidate jobs both contain this upgrade and need the same correction.

Smallest change: replace exactly two global self-upgrade steps in .github/workflows/release.yml with an exclusive mktemp directory under RUNNER_TEMP, install the same pinned npm using --global --prefix, validate Node/npm versions, and append only that prefix/bin to GITHUB_PATH. Later steps receive npm11.12.1; the active old installation is preserved. Keep all other workflow bytes and concurrent changes.

Validation: root isolated npm10.9.7→11.12.1 reproduction and fresh-prefix run, focused workflow contract checks, actionlint and independent patch review. Check both jobs use the pin and fresh prefix and no in-place self-upgrade remains. Capture published-parent/workflow isolation before any remote mutation.

Risks: npm registry/network failure still fails closed; this fixes self-replacement only. GITHUB_PATH updates affect subsequent steps rather than the running shell, so invoke the new absolute npm path for the version assertion. Do not use skip-ci, force, continue-on-error, unpinned npm or broader credentials. Rollback is a normal reviewed follow-up commit, never reset/force. Full runtime/provider qualification and release readiness remain BLOCKED.
