# Production deployment with temporary E2E deferral

## Authority and outcome

Direct human instruction: “let deploy all to production skip e2e foe nơ”. This supersedes preview-first sequencing and authorizes implementation and production deployment of the previously approved components with browser E2E deferred for this deployment. It does not waive security, data protection, provider resource enforcement, budget, or accurate status reporting. Full DSA end-to-end remains the final objective.

## Verified current boundary

Repository intelligence is DEGRADED due stale indexes; bounded current source reads verify the following. `.github/workflows/release.yml` places `e2e-aggregate` before candidate packaging. `config/release-policy.json` remains prepare. `scripts/release/core.mjs` REQUIRED_CHECKS covers more than browser E2E; deleting these checks would exceed the request. Existing production deployment uses signed exact-candidate bootstrap evidence and serialized deployment. Current web routing requires publicDiscovery, whose exact gen2 us-central1 lookup returned 404. Hosting currently serves the older static app. Therefore deploy a coherent reviewed web/backend payload, not a preview-only upload.

## Implementation ownership and smallest change

CI chat owns `.github/workflows/release.yml`, `scripts/release/**`, `tests/release/**`, release configuration, candidate publication and all provider writes. Root reviews exact changes and deployment packet. Existing UI/backend file ownership stays intact.

1. Freeze the intended source revision and approved production component manifest: indexes, Firestore/Storage/Database Rules, Functions and Hosting. Include approved public Profile/My Progress configuration where its retained security and backend checks pass. Preserve existing account-scoped authorization and App Check.
2. Add a narrowly scoped, explicit manual deployment path or exact-candidate E2E deferral record. Bind authority to the reviewed revision/payload, target, workflow and existing deployment proof. Default pushes and future releases retain normal complete-E2E requirements. Do not globally remove REQUIRED_CHECKS, add unconditional continue-on-error, fabricate green E2E, or reuse an old candidate as current evidence.
3. Keep build/type/unit, Rules/security, source/config validation, artifact provenance, authentic deployment identity, least privilege, rollback and closed-runner checks. Only complete browser E2E waits are deferred. Preserve known failures and NOT_RUN evidence separately from checks that passed.
4. Keep DSA paid admission closed until resource isolation and real-provider qualification pass. Deploying the runner code does not enable learner execution or authorize another VM. Existing specific one-VM approval remains independent and unchanged. Retain liabilities and latest $5 all-in qualification/$100 monthly limits.
5. Review the exact code delta and manifest. Run focused positive/negative contracts: approved exact revision can defer E2E; changed revision, ordinary push, missing approval, wrong target and failed retained checks cannot. Preserve signed deployment proof and same candidate artifact across steps.
6. Deploy with the existing production lock and verified rollback artifact. Read back Hosting revision, function exports/runtime configuration, Rules/index status, and actual routes. Run bounded post-deploy smoke checks; do not call these full E2E. Never silently enable capabilities whose independent gates failed.
7. Report actual deployed components, unresolved capability blockers, E2E deferred status, live URL and rollback posture. Production deployment may complete while full DSA acceptance remains NOT_READY. Reintroduce full browser acceptance before claiming the complete release goal achieved.

## Risks and rollback

Known browser failures may affect production UX because the user explicitly defers E2E. Security/ownership/data failures are not waived. Coherent Functions+Hosting deployment is required for new discovery routing. Stop before mutations when credentials, source bindings or rollback are invalid. Roll back Hosting to the verified previous version when necessary; follow existing compatible backend recovery, without deleting user data or resetting financial ledgers.

## Approval and review

Human authority is the direct instruction quoted above, plus earlier full-production component approvals. No duplicate permission request for this same E2E deferral. CI must return a concrete scoped patch and exact candidate for review; material changes outside these boundaries require their own delta. Current status: AUTHORIZED_IMPLEMENTATION; NOT_DEPLOYED; final review pending.
