# Validation, gaps và quyết định

### Coverage mapping

| Thiết kế | Source | Verification lane phù hợp |
|---|---|---|
| Contracts/domain invariants | packages/contracts, packages/domain | tests/unit |
| Transactions/callables | functions/src | tests/integration + demo emulators |
| Client access boundaries | Rules files | tests/rules |
| UX/session/localization | apps/web/src | tests/e2e + browser screenshots |
| Execution proof/budget | functions/src/execution | DSA unit/integration suites; provider lane riêng |
| Production readiness | release-gate.mjs | signed candidate/admission gate + provider/readback evidence |

Không chạy lại toàn bộ app tests cho thay đổi tài liệu. Chỉ kiểm artifact/links/schema/diagram rendering cho package này. Các suite kể trên là mapping, không phải kết quả mới.

### Decision register (source-observed, không phải ADR approval mới)

D01: Firebase managed backend + SPA, không tự quản cluster. D02: Direct public/own SDK access có Rules, sensitive mutation qua callable. D03: Private authoring tách immutable public projection. D04: Domain logic/contract chia sẻ theo source. D05: Fail-closed activation và receipt/CAS. D06: No arbitrary learner execution trên browser/Functions. D07: Consent-only telemetry. Mỗi quyết định truy về chapter/source inventory; thay đổi phải có impact plan.

### Gaps ưu tiên

P0: Provider-authenticated runner receipts/outcome/final cost + exact revision qualification, Ask quota/model activation, live IAM/Rules/App Check evidence. P1: backup/restore drill, complete content acceptance, failure-path cross-browser/performance acceptance và deployment rollback. P2: SLO/capacity/cost/retention ownership và automation.

Đây là backlog từ architecture evidence, không tự authorize implementation. `docs/requirements-matrix.md` vẫn là nguồn đối chiếu acceptance hiện có; SDD bổ sung khả năng truy vết, không thay owner quyết định.

### Documentation freshness

Re-run source manifest comparison sau mọi thay đổi concurrent. File mới/hash drift cần review chapter tương ứng. Source-manifest chứa source/config/test path + SHA256, không chứa contents/secret values. Phạm vi bounded, không khẳng định exhaustive impact analysis.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
