Plan ID/version: AI-BUILDER-NATIVE-v1
Repository intelligence gate status: DEGRADED — stale optional indexes; repository-authorized bounded source/test fallback.
Approval status: APPROVED
Approver: Human user in this task.
Approval timestamp or task reference: Human request in this task on 2026-10-13 following the v3 handoff.
Approval evidence: 2026-10-13 request following the v3 curriculum handoff: “Tiếp tục kiểm chứng các bài thực hành với Claude Code và Codex thật, review rồi sửa đến khi chạy tốt. Ghi rõ bằng chứng, phần còn thiếu và đánh giá lại mức sẵn sàng production. Chưa deploy.”

This authorizes real existing-account client calls in isolated synthetic labs and review/fix/verify loops for observed AI Builder exercise defects. The earlier v3 no-native-call exclusion is superseded for this work. It does not authorize bypassing permissions/trust, global configuration changes, production data, deployments, commits/pushes, app backend/schema/Rules changes or unrelated module changes. The human's later replies say they **will** authenticate Claude and review the lab hook; those are not evidence that the steps completed.

Concrete impact and repair plan: `docs/plans/ai-builder-native-clients-v1.md`. Paths: `content/original/ai-builder/lab/**`, the existing worked reference `content/original/ai-builder/reference/model.mjs`, `tests/e2e/ai-builder-native.spec.ts`, generated `apps/web/public/downloads/ai-builder-lab.zip`, these plan/approval records and `docs/evidence/ai-builder/native-clients-v1/**`. No map topology, phase, main app UI, legacy-project, dependency or release/infrastructure changes.

Repository intelligence: DEGRADED, with stale optional indexes and unavailable CocoIndex health; bounded source, SHA256, compiler, native/client, API/SQLite, archive and browser evidence used. No unsupported claim of exhaustive root-system impact or production verification.

Approved paths:
- `content/original/ai-builder/lab/**`
- `content/original/ai-builder/reference/model.mjs`
- `tests/e2e/ai-builder-native.spec.ts`
- `apps/web/public/downloads/ai-builder-lab.zip`
- `docs/plans/ai-builder-native-clients-v1*.md`
- `docs/evidence/ai-builder/native-clients-v1/**`

Constraints: No deployment, production data, unrelated modules, global tool settings, trust bypass, dependency/auth/Rules/infrastructure changes, commit or push. Exact human authorization above is preserved; DEGRADED is not relabeled READY to satisfy tooling.
