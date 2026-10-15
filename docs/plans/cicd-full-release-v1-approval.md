# CICD-FULL-RELEASE-V1 approval

Plan ID/version: CICD-FULL-RELEASE-V1
Repository intelligence gate status: DEGRADED — index health is not current; targeted source verified.
Approval status: APPROVED
Approver: Human user in this chat
Approval timestamp or task reference: 2026-10-14, user message `apporved` after CICD-FULL-RELEASE-V1 plan.
Approved scope: Single GitHub Actions CI/CD flow for main, immutable candidate, readiness, ordered deployment, provider readback, recovery and release evidence.
Approved paths:

- `.github/workflows/verify.yml`
- `.github/workflows/release.yml`
- `.github/workflows/production-config.yml` (retired after authorized configuration-chat handoff)
- `scripts/release-gate.mjs`
- `scripts/release/**`
- `tests/release/**`
- `docs/plans/cicd-full-release-v1-approval.md`
- `docs/operations/cicd-full-release-v1.md`
- `docs/production-environment.md` (handoff integration notice only)
- `docs/evidence/cicd-full-release-v1/**`

Constraints: Preserve concurrent WIP. No dependency/application/domain/auth changes. No production deployment, secret access, billing/IAM changes, commit or push in this implementation turn. Deployment authority is exercised by protected main/environment after required configuration and readiness.
Exclusions: No automatic database deletion, data migration, unknown execution retry, enabling dormant application capabilities, or claiming whole-product readiness from local tests.
Gate inconsistency: The old approval validator insists on READY despite repository policy permitting DEGRADED. This record preserves actual status rather than falsifying index health or changing the validator.

Configuration handoff: The production-environment chat conveyed the human request `sync vs cicd chat de lam` and explicitly released the preparation workflow/configuration-build lane. Its five sealed source hashes were independently verified against `docs/evidence/production-environment-v1.json` before integration. Reuse `scripts/production-config.mjs` and its tests unchanged, absorb variable mapping/build guard into the single release flow, retire the separate preparation workflow. Preserve `chưa deploy nhé`, no automatic config/source baseline renewal, no first-backend admission or feature activation without verified evidence and approved delta. No message or provider mutation was sent back.
