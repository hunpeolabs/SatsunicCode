# Schema, authority và dữ liệu chi tiết

## Contract dictionary

Các symbol và dòng source hiện tại ở [schema-inventory.json](evidence/schema-inventory.json). Dictionary dưới đây giữ các invariant quan trọng; không thay thế Zod schema và runtime handler.

| Contract | Shape / invariant | Source |
|---|---|---|
| enrollSchema | trackSlug, roadmapVersion, requestId UUID; strict; handler chỉ nhận dsa/dsa-v1 đã published | packages/contracts/src/index.ts; functions/src/index.ts |
| draftSchema / Rules draft valid() | source, language, challengeRevision, context, revision, audit fields; owner + server timestamp + CAS; **Rules vẫn allowlist hai legacy challengeRevision** | packages/contracts/src/index.ts; firestore.rules |
| studioCommand | requestId UUID, action save/submit/approve/return/publish/restore, id, expectedRevision≥0; input/reason/restoreRevision/expectedDependencyKeys tùy action | packages/domain/src/studio.ts |
| StudioRecord | input, status draft/review/approved, revision; liveRevision/publication flags độc lập | packages/domain/src/studio.ts |
| managementGrant | active, permissions, tracks, orgs, expiresAtMs, revision; strict | packages/domain/src/studio-management.ts |
| workCommand | requestId + expectedRevision + id; begin/save/submit; versionKey/milestones/submission tùy action | functions/src/studio-projects.ts |
| ProjectSubmission | published assignment + HTTPS repo + full commit + milestone evidence + assets; không chạy repo | packages/domain/src/studio-projects.ts |
| assetInput | id/scope/scopeId/name/mime/rights/base64; MIME text/plain, image/png, application/pdf; max bytes 2 MiB được handler kiểm | packages/domain/src/studio-management.ts; functions/src/studio-assets.ts |
| supportInput | category content/progress/technical, track, versionKey, message 5–3000 ký tự; strict | packages/domain/src/studio-management.ts |
| ExecutionBinding | sourceHash/problemRevision/testRevision/runtimeRevision; owner/request identity bổ sung ở ledger | packages/contracts/src/execution.ts |
| ProtectionEnvelope | stage score/challenge và bound attempt; token không được log/export | packages/contracts/src/protection.ts; functions/src/protection.ts |

**Published không phải trạng thái thứ tư của StudioStatus.** Một approved draft có thể có liveRevision; sửa draft không thay published snapshot. `verifiedProgress` của execution là dormant projection và không tự được public/owner Rules mở quyền; wildcard deny vẫn áp dụng nếu không có match cụ thể.

## Authority matrix

| Actor / surface | Read | Mutate | Điều kiện |
|---|---|---|---|
| Guest public SDK | Public projections theo Rules, catalog published | Không | Query bounded tại các list Rules yêu cầu |
| Learner own SDK | Owner profile/progress/drafts/bookmarks theo Rules | Chỉ owner drafts/bookmarks allowlisted | Owner UID + strict fields + timestamp/revision |
| Learner callable | Own profile/activity/work/support mediated | Theo handler và activation riêng | Google/Auth + App Check; five profile-progress APIs support approved closed/pilot/public; legacy remains pilot |
| Editorial staff | Scoped private content qua callable | Soạn/duyệt/publish theo role | studioAccess active/expiry/track; independent authority được kiểm ở handler |
| Management staff | Scoped private management qua callable | Permission đúng module | studioManagementAccess + current org membership nếu scope org |
| Project reviewer | Assigned attempt/evidence qua callable | Append review/correction | Không tự-review; current assignment + project-review permission |
| Support dispatcher | Minimal triage queue | Assign theo scope | Không được suy quyền xem toàn bộ case từ queue |
| Support assignee / owner | Case và notes allowlist | Note/state theo handler | Lease/current assignment; internal notes không trả owner |
| Community moderator | Moderation qua callable | Allowed transitions | Community moderator policy; management grant không tự mở salary raw |
| Provider | Untrusted bytes/artifacts | Không ghi trực tiếp verified solve | Trusted verifier/grader và ledger mới commit |

## Storage, indexing, retention

PNG/PDF signature và UTF-8 checks là kiểm định format bounded, không phải malware scan. Studio assets có staging/ready; metadata ready chỉ sau byte/hash readback. Direct SDK private asset access denied; callable đọc bytes phải kiểm scope. Collection query indexes được khai báo trong firestore.indexes.json; index readiness, TTL, backup và retention thực tế chưa được readback.

Schema evolution đề xuất: giữ schemaVersion và readers backward-compatible trước khi chuyển writer; không sửa immutable publication/evidence; migration/backfill phải có approval và rollback riêng. Đây là PROPOSED, không phải migration đã thực hiện.
