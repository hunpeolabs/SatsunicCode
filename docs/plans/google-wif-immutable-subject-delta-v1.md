# Google WIF immutable subject delta v1

Status: PLAN_ONLY / HUMAN_APPROVAL_REQUIRED. No provider mutation authorized or performed.

## Evidence and cause

Live selected provider metadata and GitHub run 38670488299 establish that the existing exact name-only subject rejects the observed immutable subject. This is a separate Google WIF blocker; it does not establish the Vercel registry HTTP400 cause. Repository intelligence is DEGRADED: this bounded plan uses targeted source and live metadata, without claiming exhaustive indexed impact.

Provider: `projects/295420145391/locations/global/workloadIdentityPools/satsuniccode-production/providers/github`.

Current condition:
```
assertion.repository_id=='1403508327' && assertion.repository=='phamhungptithcm/SatsunicCode' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main' && assertion.sub=='repo:phamhungptithcm/SatsunicCode:environment:production'
```
Proposed condition:
```
assertion.repository_id=='1403508327' && assertion.repository=='phamhungptithcm/SatsunicCode' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main' && assertion.sub=='repo:phamhungptithcm@32831453/SatsunicCode@1403508327:environment:production'
```

## Scope and impact

Replace exactly the subject literal in attributeCondition. Preserve issuer, all mappings, repository ID/name, main ref, exact release.yml workflow, provider state, principalSet and every IAM binding. Preserve GitHub immutable mode. No OR, wildcard, key, new role, token expansion, Sandbox, application deployment or data change. Existing classic-subject tokens become rejected; observed immutable production subject becomes eligible only when every other predicate also matches. Risk: production authentication trust change; a wrong literal fails closed and blocks release.

Source inventory: scripts/release/runner-iam.py and runner-iam-bindings.py pin historical provider-setup.json metadata hash. Preserve that historical fixture and old approval scope. Their old one-time provisioning preflight intentionally fails closed after this delta; do not silently repin old provisioning authority. Write a separate immutable-provider current readback fixture and explicitly identify it for subsequent release verification.

## Authorized implementation requested

1. Prepare a narrowly scoped operator and pure fixture tests; independent final review before any mutation.
2. Fresh describe, require exact full pre-state against reviewed packet, sole-writer confirmation and durable one-use mutation intent. Abort on drift.
3. Update only attributeCondition for this exact provider. IAM provider resource has no documented etag; do not claim atomic compare-and-swap. Use the limited update field, retain full before metadata and never blindly retry an uncertain response.
4. Bounded operation/status readback. Require exact proposed condition and byte-equivalent issuer/mappings/state plus unchanged IAM bindings. Save sanitized metadata only. On uncertainty, read state before deciding further action.
5. Publish immutable current readback and audit; keep production admission closed. Authentication and complete production release remain separately gated.

## Validation and rollback

Pure tests must accept the expected immutable claims and reject classic subject, wrong owner/repo IDs, wrong environment/ref/workflow/issuer and any broadened condition. Verify mutation packet changes one field only. Independently review resulting metadata and report residual blockers. Rollback only restores exact prior condition after fresh-state verification and explicit rollback authority; it reintroduces the known authentication blocker and cannot establish production readiness.

Acceptance: exact current trust metadata independently verified; no unauthorized side effect. Not acceptance: Vercel registry, backend deploy, DSA isolation, full CI or production qualification.

Memory candidates: None. Agent token/cost accounting unavailable; no paid VM in this plan.
