# DSA hardening implementation approval

Plan ID/version: SATSCODE-DSA-HARDEN-v1
Repository intelligence gate status: DEGRADED — refresh succeeded but concurrent worktree signature was already stale at recheck; health passed; direct source baseline and approved DEGRADED native fallback apply
Approval status: APPROVED
Approver: Human user in current Codex conversation
Approval timestamp or task reference: 2026-10-12 America/Chicago; user message apporved in thread 01a132c2-f5c8-7b01-b50e-70d34572d1e2, directly following the batch A–C approval request
Approved scope: Batches A–C local source/docs/tests/emulator as specified by docs/plans/dsa-hardening-v1.md; batch D local preparation and allowed read-only checks
Constraints: Preserve concurrent WIP. No paid provider calls, secret access, billing/IAM/API activation, production deployment or live DB mutation. Actual isolated runner, final release inventory and provider qualification remain separate gates.
Base revision: d72dfb0605416752da8590206e33a932a673e9c0 plus captured dirty-source baseline at /private/tmp/dsa-hardening-implementation-before/manifest.json
Write owner: root implementation agent
Orchestration limitation: ai-agent-kit runtime CLI unavailable on PATH; no kit team/ledger receipts claimed. Use bounded read-only specialist review with shared evidence, one implementation writer. Legacy approval validator requires literal READY although required-workflow Phase 3 explicitly permits approved work with DEGRADED intelligence; record that mismatch without altering policy or falsifying the observed gate.

Approved paths:
- `apps/web/src/features/ReferenceProblem.tsx`
- `apps/web/src/features/Practice.tsx`
- `apps/web/src/features/DsaRoadmap.tsx`
- `apps/web/src/features/PracticeCatalog.tsx`
- `apps/web/src/features/CodeEditor.tsx`
- `apps/web/src/features/Progress.tsx`
- `apps/web/src/features/workspace/**`
- `apps/web/src/hooks/useGraphViewport.ts`
- `apps/web/src/App.tsx`
- `apps/web/src/studio/PublicContent.tsx`
- `apps/web/src/studio/ContentView.tsx`
- `apps/web/src/styles.css`
- `packages/domain/src/dsa-catalog.ts`
- `packages/domain/src/catalog.ts`
- `packages/domain/src/studio.ts`
- `packages/domain/src/execution.ts`
- `packages/domain/src/execution-*.ts`
- `packages/domain/src/progress.ts`
- `packages/contracts/src/index.ts`
- `packages/contracts/src/execution.ts`
- `functions/src/index.ts`
- `functions/src/progress.ts`
- `functions/src/studio.ts`
- `functions/src/studio-core.ts`
- `functions/src/execution/**`
- `firestore.rules`
- `firestore.indexes.json`
- `content/original/**`
- `content/private/**`
- `tests/unit/**`
- `tests/e2e/workspace*.spec.ts`
- `tests/e2e/dsa*.spec.ts`
- `tests/e2e/graph-gestures.spec.ts`
- `tests/e2e/learning.spec.ts`
- `tests/e2e/studio-hardening.spec.ts`
- `tests/integration/**`
- `tests/rules/access.test.ts`
- `tests/rules/studio.test.ts`
- `docs/plans/dsa-hardening*`
- `docs/qa/dsa-hardening*`
- `docs/evidence/dsa-hardening*`
- `docs/operations/dsa-hardening*`

## SATSCODE-DSA-RUNNER-v1 provider delta approval

Approval status: APPROVED_PROVIDER_IMPLEMENTATION; workspace and lower fixed caps verified; short-lived local API credential verified.
Approver: Human user in this conversation.
Evidence: response to request_user_input_async call_GLSFtKJnpNVdogBHHnpA2F7F: “Duyệt Modal; đã có workspace”. The question identified Modal Starter, both provider caps USD80/month, USD20 reserve within the confirmed USD100 ceiling, and production satsuniccode only. The user earlier confirmed all450 complete/real and sole production environment; these decisions remain effective.
Plan: SATSCODE-DSA-RUNNER-v1 section in dsa-hardening-v1.md (SHA256 at approval: 08a4636b317dbdca0adf6d39328f24efd67a4d7e8a9f5c42031ec1a434a0a9f1).
Approved additional scope: pinned official Modal SDK in functions/package.json and package-lock.json, internal adapter and budget reservation foundation under functions/src/execution/**, and proportional DSA tests/fixtures. Remaining paths follow the plan and coordinated ownership.
Constraints: Use the existing workspace; identify it through user login or authorized metadata, never request tokens in chat or read secret files. Before paid image builds/sandbox calls, verify workspace and BOTH caps plus effective pricing. No new subscription/account/terms, broad IAM grants, destructive live data change or automatic production deployment. Review exact required API/IAM/secret resources and final artifact before applying production actions. Keep capabilities off until provider/content/security/acceptance qualification passes.
Current access: user signed into existing workspace `hunpeo97`, Starter, and completed payment-method verification themselves. Browser readback on 2026-10-13 UTC shows USD30 monthly credits. The provider permits a maximum total usage limit of USD42.50 at this account stage; entering USD80 leaves Save disabled. Fixed limits were saved and read back as total usage USD42 and net spend USD12, both below the approved USD80 ceilings. Total usage explicitly reads `Set by you`; no auto-raise is relied on. Volume storage can accrue beyond a provider stop, so the runner must not create persistent volumes or snapshots. This cap readback preceded credential creation and the single qualification attempt recorded below. Evidence: `docs/evidence/dsa-hardening-v1-modal-caps.jpg`.
DSA-only test helpers: `tests/e2e/fixtures/dsa-*.ts`; synthetic demo identities only, no shared reset/reseed/rules replacement.

### Credential action approved and verified

The Starter plan does not provide service users (official service-user guide restricts them to Team/Enterprise). Do not upgrade the subscription or imply environment-scoped service credentials are available. Prepare an official CLI browser authentication flow for a short-lived, 12-hour human API token in existing workspace `hunpeo97`, with configuration held only in a mode0600 file under a private mode0700 temporary directory. Never display/read token values or import the SDK against the user's default config. The credential has the human account's effective workspace permissions; it is not a scoped production service identity. Action-time human approval was received in call_5caf4e9ac9654723893711bf6d194fec: “Duyệt token 12 giờ để kiểm thử”. The official browser flow explicitly showed workspace hunpeo97 and12-hour expiry; Authorize succeeded, and official CLI verification finished successfully. The isolated file has mode0600 and its directory mode0700. No token value is recorded in these artifacts. Evidence: docs/evidence/dsa-hardening-v1-modal-auth.jpg. Production Secret Manager resources, their IAM bindings and a longer-lived production credential remain separate exact-resource review gates. No frontend credentials.

### Qualification checkpoint — 2026-10-13 UTC

The approved12-hour token was created and verified, held only in the isolated local config. One exact reviewed benign qualification was claimed before I/O. The pinned Python base image built successfully; the sandbox creation phase returned UNKNOWN without a sandbox receipt. No learner code, grader, production deployment, Firebase mutation, persistent volume or snapshot was run. The claim file and entire USD42 reservation remain held; no retry or replacement job has been sent.

Read-only reconciliation: app dashboard reports0 live containers/0 live sandboxes; logs confirm image build completion. The official environment billing summary reports metered usage USD0.00001152, including deployed_apps USD0.00001152 and zero reported volume/egress/LLM categories at read time. This is an asynchronous environment aggregate, not an invoice or a final per-job cost. These observations do not prove that an unknown completed sandbox never existed. The original outcome remains UNKNOWN. See dsa-hardening-v1-modal-qualification.json.

An in-scope source defect was found after the attempt: generated names were68/70 characters, exceeding the installed SDK's64-character name contract. The helper now validates the full dispatch digest before provider I/O and emits a64-character name; the ledger retains the full digest. The original catch did not retain a safe error category, so the name defect is not a confirmed cause of UNKNOWN. Future failures record only an allowlisted numeric gRPC category. Review also found and fixed a sibling-stream cleanup gap when getReader throws; both directions now have a no-provider regression. These fixes do not authorize bypassing the held reservation or erasing the original claim.
