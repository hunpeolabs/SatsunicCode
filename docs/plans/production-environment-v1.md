> Historical configuration-only approval; its earlier no-deploy scope describes that phase. Current first-release authority and migration are in [first-production-release.md](first-production-release.md). Original bytes/hash are preserved in [ci-docs-archive.json](../evidence/first-production-release/ci-docs-archive.json). This historical record does not certify current config or Vercel readiness.

# Production environment v1

Plan ID/version: PRODUCTION-ENVIRONMENT-V1
Repository intelligence gate status: DEGRADED — stale indexes; source and provider checks used, refresh attempted
Approval status: APPROVED
Approver: repository owner, current chat
Approval timestamp or task reference: 2026-10-14 user request: “Làm luôn nhé, lưu các biến production vào GitHub Environment rồi cấu hình CI/CD đọc từ đó, thiếu hoặc sai giá trị thì chặn release, không để code override. Kiểm tra giá trị production hiện tại trước, chưa deploy nhé.”

Approved paths:
- `.github/workflows/production-config.yml`
- `scripts/production-config.mjs`
- `scripts/production-config.test.mjs`
- `docs/production-environment.md`
- `docs/plans/production-environment-v1.md`
- `docs/evidence/production-environment-v1.json`

Scope: verify production public configuration and provider metadata; save non-sensitive configuration in GitHub production Environment; add fail-closed validation and isolated frontend build, backend runtime configuration preparation, tests, documentation, and a draft PR. No deployment, production feature activation, secret payload access, dependency changes, or unrelated workspace edits.

Observed: Hosting serves Firebase production + Google One Tap + consent-controlled GA4; no deployed Functions (gcloud and Firebase CLI agree). GitHub has no environments and only verification workflow. Remote main d72dfb0605416752da8590206e33a932a673e9c0 lacks current production Analytics source. Local production .env is not an authoritative CI source.

Implementation: individual GitHub variables, explicit disabled sentinels for unused keys, SHA-256 configuration baseline and independently stored source-consumer contract; manual preparation workflow with no deploy permission or command. Isolate Vite from .env and repository Vite config. Reject missing/invalid variables, baseline changes, consumer source drift, unknown VITE variables, and backend preparation without verified Functions baseline. Keep existing full-product release gate intact. Publish only new scoped files on a branch based on remote main; do not merge local WIP.

Impact: build/CI configuration only; no API, schema, auth, consent or runtime behavior changes. Consumer-file changes require reviewed contract renewal. The first remote preparation is expected to block until source parity with production is reconciled; this is a detected gap, not permission to migrate application source.

Validation: Node tests for valid config, missing variables, wrong booleans/identity, cross-feature constraints, baseline drift, source substitution, new env consumers, .env isolation, artifact metadata, backend blocked path; isolated real Vite build and deliberate conflicting local env files. Review actual scoped diff and GitHub variable readback. No deployment tests run.
