# Feedcode / SatsunicCode — System Design Document — migration snapshot 2026-10-14

Bộ SDD được harden từ source/config hiện tại, dùng **màu mặc định sáng của diagram-design**. Mở [bản đọc trực quan](index.html); tải bundle trong output ở repo root. Cloud deployed inventory NOT_VERIFIED; product NOT_READY.

## Nội dung

1. [Bối cảnh và phạm vi](01-context-scope.md)
2. [Thiết kế tổng quan](02-high-level.md)
3. [Hạ tầng cloud và môi trường](03-cloud-infrastructure.md)
4. [Thiết kế frontend](04-frontend-design.md)
5. [Backend, API và transaction](05-backend-api.md)
6. [Data design và quyền truy cập](06-data-design.md)
7. [Luồng nghiệp vụ chi tiết](07-critical-flows.md)
8. [Security và trust boundaries](08-security-design.md)
9. [Execution và AI subsystem](09-execution-ai.md)
10. [Vận hành, CI/CD và reliability](10-operations-release.md)
11. [Validation, gaps và quyết định](11-validation-roadmap.md)
12. [API và state reference từ source](12-api-contract-reference.md)
13. [Schema, authority và dữ liệu chi tiết](13-schema-authority-reference.md)
14. [Cloud và vận hành: contract kiểm chứng](14-cloud-operations-contract.md)
15. [Claim traceability và decision register](15-traceability-decisions.md)
16. [Migration Vercel + Firebase: current SDD boundary](16-migration-status.md)

## Rebuild và verification

Chạy từ repo root: `python3 docs/sdd/tools/build_all.py`. Build đọc source/config công khai trong repo, không import app/đọc env/credential hay gọi provider. Validator fail khi drift, anchor/link/geometry lỗi. Renderer offline dùng Sharp local; không chạy browser hay tải mạng. Xem tools/README.md để dùng runtime path phù hợp.

- [Source snapshot](evidence/source-manifest.json)
- [API inventory](evidence/api-inventory.json)
- [Schemas](evidence/schema-inventory.json)
- [Traceability](evidence/claim-traceability.json)
- [Validation](evidence/validation.json)
- [Final review và remaining limits](evidence/completion.md)

Thay đổi chỉ tài liệu và công cụ tái tạo tài liệu; application/Rules/cloud không đổi. Full HTML browser rendering vẫn là NOT_VERIFIED; offline diagram geometry/raster checks có bằng chứng riêng.
