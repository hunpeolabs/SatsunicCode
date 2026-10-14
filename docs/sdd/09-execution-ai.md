# Execution và AI subsystem

### Execution boundary

`functions/src/index.ts` export capability false và run/submit unavailable. `execution/controller.ts`, coordinator, ledger, budget, proofs, graders, ownership và Modal adapter là code module có thể test riêng; chưa là đường learner production. Không vẽ kết nối active từ public run sang Modal.

### Dormant design contract

Owner/request/payload/exact binding được ledger giữ. Quota và money reservation đi trước dispatch; dispatch permit chỉ tiêu thụ một lần. Provider receipt, outcome và final cost là chứng cứ riêng. Proof verification, retained artifact, hidden-fixture grading và final cost settlement không thay thế lẫn nhau. EVALUATED/FAILED_INFRA/CANCELLED là terminal absorbing states; UNKNOWN cần reconcile.

`execution-job.ts` là nguồn transition đầy đủ. Diagram lifecycle chỉ vẽ nhánh chính; ledger trong tài liệu ghi các nhánh direct finalization để tránh hiểu sơ đồ là transition specification hoàn chỉnh. Pre-dispatch PREPARED có thể CANCELLED; post-dispatch cancel intent không tạo terminal cancellation hay release tiền.

### Modal adapter policy từ source

SDK pin 0.11.0; endpoint official cố định; no ambient config; transport retries 0 và bounded deadline. Sandbox gVisor, CPU 1, RAM 512 MiB, timeout 60s, idle 15s, fixed `/opt/satscode/entrypoint`; blockNetwork true, private network/OIDC/snapshot off. Output mặc định bound 65536 bytes. Đây là params trong source, không xác nhận sandbox image/runtime đã qualified.

### Unknown recovery

Exact provider ID readback có lease và giới hạn page/deadline trong controller. Không dùng lease để tạo job mới. Component receipt/outcome/final cost có pending status độc lập. UNKNOWN vẫn giữ uncertainty/reservation đến chứng cứ có thẩm quyền. Không ghi số tiền/provider support data riêng tư vào SDD.

### AI

Genkit + googleAI provider source tách khỏi exported fail-closed assistant flow. Có SDK dependency không nghĩa live Gemini. Trước activation cần approved model/project, server credential binding, per-user/global budgets, idempotency, cancellation, assessment, retrieval authorization, content/history retention và provider error/stream recovery acceptance. AI Builder curriculum không tự là inference pipeline.

### Required tests trước activation

Exact binding spoof, owner isolation, duplicate dispatch, changed payload, provider timeout, malformed receipt, mismatched artifact, hidden grader tampering, cost unknown, lease expiry, cancellation race, native language semantics, no-network containment và maximum resource/output limits. Local mocks không chứng minh provider isolation.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
