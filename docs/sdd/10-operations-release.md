# Vận hành, CI/CD và reliability

### CI hiện có

`.github/workflows/verify.yml`: Node 22 + Java 17, npm ci, verify:local, Rules emulator tests, Chromium install, emulator fixture seed + E2E, artifact upload. Job release-readiness chạy `scripts/release-gate.mjs`, script hiện intentional exit 1 / NOT_READY. Workflow này không chứa production deploy step.

### Release candidate đề xuất

Freeze commit + working-tree/artifact hashes; run relevant checks; review scope; owner approve exact deploy resource. Hosting/Functions/Rules/indexes là các deployment boundaries khác nhau. Sau deploy đọc lại Hosting hashes, function revisions/options, Rules versions và smoke auth/read/mutation trong scope. Không coi HTTP 200 là full readiness. Giữ previous Hosting version và schema/backward compatibility để rollback.

### Recovery / runbooks

| Failure | Hành động an toàn |
|---|---|
| Mutation timeout | Giữ requestId/payload; read receipt/current resource; không gửi ID mới |
| Stale revision | Reload latest, giữ local draft, compare trước resubmit |
| Provider dispatch unknown | Exact-ID reconcile; giữ tiền reserved; không tạo paid job mới |
| Public pointer lỗi | Kiểm immutable version và lineage; restore draft cần duyệt lại |
| Grant revoked/expired | Deny cả receipt replay và private reads; không dựa cached UI |
| Asset staging timeout | Hash/readback + receipt; cleanup cần authorized policy |
| Firestore/index unavailable | Không đổi incomplete thành zero/success |
| Bundle/chunk failure | Feature/page recovery; reload deployed asset lineage |

### Observability

Source có audit/receipt và logger protection. Cloud alert/dashboard/SLO chưa được xác minh. **PROPOSED**: counters auth denial, mutation conflict, idempotent replay, unknown provider age, reservation age, output limit, publication failures, incomplete aggregates; không log raw PII/source/token. Correlation dùng safe IDs; logs cần retention policy.

### Capacity, chi phí, DR

maxInstances 2 là option ở các callable groups khảo sát, không phải capacity proof. Firestore hot document/budget counters và multi-document transaction là bottleneck cần load test. Cost model phải đo reads/writes/storage/egress/function runtime, assessment và sandbox; chưa có traffic/cost forecast đáng tin để đưa số giả. RTO/RPO/SLO/availability target: TODO(owner). Backup/PITR và restore drill: NOT_VERIFIED. Không tuyên bố HA multi-region chỉ vì dùng managed Firebase.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
