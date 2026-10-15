# Security và trust boundaries

| Boundary | Enforcement hiện có | Giới hạn |
|---|---|---|
| Browser → Auth | Firebase session, anonymous checks | Auth provider/authorized domains live chưa kiểm |
| Browser → SDK stores | firestore.rules/storage.rules | Rules deployed version chưa readback |
| Browser → Functions | Auth/App Check + schema | App Check không thay grant/risk policy |
| Handler → private data | Active grant/expiry/track/org + own UID | Admin SDK bỏ qua Rules |
| Publish → public projection | Version/dependency/revision + review | Không public draft/private question/salary raw |
| Functions → provider | Explicit adapter, deadlines, proof validation | Dormant; không có runtime qualification hiện tại |
| Telemetry → GA4 | Consent + reviewed config + sanitized route | Provider state live chưa kiểm |

### Threats và đáp ứng

IDOR: actor từ auth, tài nguyên kiểm scope/current membership. Replay: payload-bound receipts và one-use risk token. Concurrent edits: CAS revision/transaction. Privilege escalation: separation, current grants, expiry/recent sign-in; token claims alone không mở private SDK data. Upload: bounded file type/signature/hash, private staging trước publish. Code execution: không eval learner input; sandbox configured network-off, gVisor, fixed entrypoint và resource bounds. Provider ambiguity: unknown giữ reserve, exact-ID readback thay blind retry.

### Secret handling

Chỉ tài liệu hóa tên config và cơ chế inject. Không đọc/ghi credential values, raw assessment token, code người học, private salary hay PII vào log/diagram. Vercel SDK loader không tự lấy credential; captured transport và owning fences là kiểm soát source riêng. Không chứng minh production identity đã provision hay sandbox qualified.

### Residual risks / owner action

Cloud IAM least privilege, secret rotation, abuse alert, data residency/retention, backup restore và third-party assessment policy cần owner xác nhận. Tài liệu này là architecture review, không phải penetration test, compliance certification hoặc exhaustive security scan.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
