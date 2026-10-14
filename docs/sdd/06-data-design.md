# Data design và quyền truy cập

Firestore là document store: quan hệ dưới đây là application references, **không có SQL foreign key**. Collection inventory tự trích từ source được lưu trong evidence/data-path-inventory.json; dynamic templates cần đọc handler tương ứng.

| Aggregate | Canonical / projection | Quyền và invariant |
|---|---|---|
| User learning | users/{uid}, enrollments, topicStatuses, practiceStatuses, learningActivity, learningSummary, learningDays, learningEvents | owner reads; server mutation; self-report khác verified solve |
| Profile | users/{uid}/learnerProfile/current | owner read, callable write và revision/receipt |
| Bookmark | users/{uid}/bookmarks/{slug} | owner SDK write; allowed fields, timestamp, slug existence |
| Code draft | users/{uid}/drafts/{id} | owner SDK read/write với strict shape/revision và legacy allowed revisions trong Rules |
| Editorial | studioContent + publications; studioLive | draft/approved/live tách riêng; grants callable-only |
| Public content | publicStudioContent, publicStudioVersions, publicDsaBindings | public read theo Rules; client write denied; immutable version pin |
| Site | studioSiteConfig/current + versions → publicSiteConfig/current | current pointer khác lịch sử; publish approval |
| Project evidence | own projectWork, studioProjectAttempts/reviews, projectEvidence | pinned assignment/repository commit/artifact; review append-only |
| Interview | organizations/{org}/interviewMaterials + interviewVersions | current member/scope; released version pin |
| Support | studioSupportCases + assignments + notes | dispatch tối thiểu; assignee lease hoặc owner; internal notes filtered |
| Access | studioAccess, studioManagementAccess, organizations/*/members | current/active/unexpired; không suy quyền từ UI |
| Community | companies, publicReviews, companyReviewStats, salaryAggregates | publication/moderation boundary, safe aggregates |
| Protection | protectionAttempts, protectionRate, protectionBudget, protectionTokens | server-only; replay/cost/risk admission |
| Execution | executionOwners/*/jobs/*, executionBudgetDispatches, executionBudgetMonths, executionBudgetAuthority | dormant ledger; trusted proof mới được finalize |

### Versioning và integrity

`expectedRevision` bảo vệ optimistic concurrency; publication pin immutable dependency/version keys; audit và receipts ghi cùng canonical transaction. Fingerprint được dùng cho idempotency, không thay authorization. Public and private projections không được trộn raw sensitive fields.

### Storage

Owner companyUploads read; companyLogos public get chỉ khi metadata published true. Các path khác default deny ở Storage Rules. Studio private bytes do authorized callable đọc, hash kiểm integrity; không dùng token URL để vượt policy.

### Index/retention

`firestore.indexes.json` là nguồn composite indexes; chưa xác minh index build trên cloud. Backup/PITR/retention/TTL/restore thực tế chưa xác minh. Đề xuất owner định nghĩa riêng retention cho audit, receipts, draft, PII và artifacts; không tự xóa dữ liệu. Migration tương lai cần old/new readers và rollback cho schemaVersion.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
