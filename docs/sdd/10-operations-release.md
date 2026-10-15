# Vận hành, CI/CD và reliability

### CI hiện có

`.github/workflows/release.yml` là current workflow: policy/verification, candidate preparation, explicit closed-bootstrap qualification và ordered deploy/provider readback stages. It uses Node22.22.2 and pinned actions. prepare, qualify-bootstrap and deploy-bootstrap have separate authorization/evidence boundaries; qualified closed bootstrap is not full DSA acceptance.

`scripts/release-gate.mjs` now verifies candidate and signed admission, writes admission evidence, and reports SIGNED_READINESS_PASSED or PREPARED_NOT_RELEASED; catch emits NOT_READY and exitCode1. It is not an unconditional intentional-failure stub anymore. A script/source declaration is not a executed CI pass, deployed Functions/Rules or provider qualification. No deployment action is performed in this documentation lane.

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
