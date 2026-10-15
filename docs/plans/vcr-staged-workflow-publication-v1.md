# VCR staged workflow publication — proposed delta

Status: ISOLATED_LOCAL_CANDIDATE / NOT_PUBLISHED. Coordinator reviewed this delta within existing exact VCR implementation approval. Main publication awaits frozen-patch review; no workflow dispatch, registry upload or application deployment performed.

## Source evidence and blocker

GitHub workflow-registration readback lists production-config.yml and verify.yml; release.yml is absent from main. The locally available observed-main tree d72dfb0605416752da8590206e33a932a673e9c0 contains only verify.yml: registration is not current source presence. That verify.yml handles push/pull_request with npm/local/emulator/release-readiness checks and evidence upload; no deploy/provider mutation commands were found. Refresh remote main before publication. The approved OIDC subject requires exactly phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main and production environment. Current local release.yml contains full release/deploy jobs and does not invoke the VCR helper. Publishing it unchanged risks triggering unrelated release work before qualification. Current project PAT repository GET403 and both native/known-ready JSON protocol HEAD404 do not establish image absence.

## Smallest proposed implementation

1. Prepare an isolated commit based on verified remote main. Preserve concurrent checkout and full local release.yml. Include only a temporary manual-dispatch-only release.yml, scripts/release/vcr-oidc.mjs, its verified dependency closure, a bounded registry reconciliation entrypoint and focused tests. No application source or generated artifacts.
2. Temporary workflow: contents:read globally; id-token:write only in one production-environment job; pinned checkout/Node22 actions, persist-credentials:false, fixed repository/main/workflow checks, fixed audience/team/project/policy, finite timeout and concurrency. No push trigger, Firebase/GCP deploy permission, secrets fallback, image build or upload. Inspect existing production-config/verify push triggers before publishing this commit; avoid triggering unintended mutations through another workflow.
3. Reconciliation entrypoint uses reviewed withVcrLogin, ephemeral credential lifetime <=3600seconds and private Docker config; revokes/logs out/removes on every path. Query only exact known JSON and native immutable digests, validate manifest/media type/digest and cap response sizes/timeouts. Save sanitized status/digest evidence only. Unknown response/auth remains UNKNOWN, no automatic push or replacement.
4. Review frozen patch plus meaningful auth/cleanup/read-only tests. Present exact commit/file scope for coordinator frozen-patch review before main publication; existing exact VCR scope approval covers this reversible manual-only read reconciliation. Publish only approved commit; dispatch exact main revision and read back workflow evidence.
5. If native exists, verify exact digest/source association before qualification. If absent under proven working authority, separately review bounded upload from verified immutable artifact. Availability of original OCI archive and reproducible digest is NOT_VERIFIED; do not rebuild silently or assume old failed upload absent. Reserve storage/transfer/tax before any paid mutation.
6. Once runtime qualification, genuine Auth/AppCheck/editorial acceptance, signed bootstrap, first backend/Hosting readback and rollback pass, replace temporary workflow with the reviewed complete push-to-main release flow. Full automatic release remains blocked until this baseline.

## Risks and rollback

Main publication changes release control-plane source and may trigger existing push workflows; inspect their exact behavior first. Rollback is a reviewed follow-up commit disabling/removing the temporary manual workflow; revoke any issued credential and retain audit. Never bypass branch protection or broaden OIDC/PAT scope. Registry read authentication itself may mint ephemeral credentials: disclose and bind this to exact publication/dispatch approval. No new paid VM is part of this plan.

## Acceptance

Exact workflow registered on main; exact OIDC subject works; JSON positive control succeeds; native presence/absence determined under proven authority; all ephemeral credentials cleaned up. This establishes registry reconciliation only, not production or runtime qualification. Current release status remains BLOCKED/NOT_READY.
