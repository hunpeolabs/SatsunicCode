# Backend, API và transaction

### Callable pipeline

1. Firebase callable kiểm token/App Check theo option môi trường.
2. Handler lấy actor từ auth, reject anonymous nếu nghiệp vụ yêu cầu.
3. Kiểm activation và grant hiện hành, expiry, track/org membership.
4. Parse strict Zod input; giới hạn độ dài, enum, cursor và revision.
5. Trong transaction: read canonical/grant/receipt/dependency; so fingerprint và expectedRevision.
6. Commit canonical + receipt + audit cùng transaction.
7. Side effect external/file nằm ngoài transaction, có recheck trước commit.

### Contract mutation

Studio command có `requestId`, `id`, `expectedRevision`, `action`, input tùy action; action gồm save/submit/approve/return/publish/restore. Receipt key và fingerprint ràng buộc actor/payload. Reuse ID khác payload → already-exists; stale revision → aborted. Receipt replay vẫn phải kiểm quyền hiện hành.

### API inventory

Danh sách endpoint xuất từ **entrypoint thật** ở [api-inventory.json](evidence/api-inventory.json). Chỉ export onCall mới là callable; helper/class module không tự trở thành endpoint. `createRun`, `createSubmission`, `getExecutionCapabilities`, `sendAssistantMessage` hiện fail-closed/unavailable. Không thêm REST URL hay scheduler giả định.

| API family | Backend source | Policy chính |
|---|---|---|
| Enrollment/next actions | index.ts | requireLearner delegating learnerActor legacy pilot scope; published catalog required |
| Community/logo | community.ts | account, moderator riêng, activation, bounded input/rate/protection |
| Learning/profile | progress.ts, learner-profile.ts | learnerActor, scoped closed/pilot/public mode, own UID, request receipt |
| Editorial | studio.ts | studioAccess roles + tracks, current revision/dependencies |
| Management | studio-core.ts + studio-*.ts | scoped management permission, current org membership |
| Assets | studio-assets.ts | authorize trước/sau I/O, bytes/hash, quota |
| Access | studio-access.ts | proposer/decider/recipient khác nhau; recent login, expiry |

### Pagination và consistency

Management helper trả 20 item + 1 lookahead; editorial sort title + document ID. Time pagination cần timestamp + ID, không bỏ record cùng timestamp. Aggregate vượt bound là incomplete/unavailable, không giả số 0. Firestore Admin transaction không chịu client Rules; policy trong handler là bắt buộc.

### Error/retry

Validation/permission/precondition không blind retry. aborted yêu cầu refresh và compare. Timeout/unavailable giữ request identity và kiểm receipt; không tạo mutation mới khi kết quả cũ chưa biết. Multi-step import lưu row request identities để tiếp tục an toàn.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
