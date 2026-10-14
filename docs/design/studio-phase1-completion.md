# Studio phase 1 — bàn giao local

Ngày 2026-10-10. Approval: docs/plans/studio-phase1-approval.md. Base commit d72dfb0605416752da8590206e33a932a673e9c0. Candidate source hash: 7c18dff0d834155c9df11f7651687bcb248b77c132b96c020947dc2f9d2b2589; danh sách 26 file tại ../evidence/studio-phase1-candidate.json. Worktree chưa commit, có thay đổi cũ và 34 ảnh ngoài phạm vi được giữ nguyên. Không tạo PR, không cập nhật Jira, không deploy, không cấp quyền production.

## Tiêu chí nghiệm thu

| Tiêu chí | Trọng số | Kết quả / bằng chứng |
| --- | --- | --- |
| Quyền hiện tại, role/track/expiry, không tự duyệt/xuất bản, private DB | 20 | PASSED: integration + rules |
| Bài học/đề/roadmap thực: tạo/lưu/tải lại/sửa/gửi duyệt | 20 | PASSED: ba luồng browser và integration |
| Duyệt/xuất bản độc lập, bản công khai/ghim liên kết/phục hồi | 20 | PASSED: browser ba tài khoản và integration |
| Tổng quan chart/bảng/sơ đồ/nhật ký, dữ liệu scoped thật | 10 | PASSED: screenshots, counters atomic/replay và unknown >500 |
| Thư viện cũ đúng nguồn, URL/tiến độ không bị chiếm | 10 | PASSED:453 metadata readback, reserved URLs, legacy browser smoke |
| Form clean, stepper/tabs/table, VI/EN, keyboard/mobile | 10 | PASSED trong kiểm tra đã chạy: content review và ảnh desktop/mobile |
| Typecheck/build/unit/integration/rules, review và tài liệu | 10 | Checks PASSED; quyết định final review ghi riêng tại ../evidence/studio-phase1-final-review.json |

Chức năng local đã có đầy đủ trong phạm vi revised phase1. Final review là gate độc lập; xem trạng thái chính xác trong bản ghi cuối, không suy ra từ phần trăm chức năng. Các module quản trị mở rộng trong V2 thuộc giai đoạn2/3.

## Quality gates

| Gate | Trạng thái | Bằng chứng / giới hạn |
| --- | --- | --- |
| Compilation | PASSED | npm run verify:local; web + functions build |
| Unit | PASSED |16 files,60 tests |
| Integration | PASSED |18 callable tests, Firebase local, separate identities |
| Rules/security | PASSED |2 tests, private reads/writes denied including staff claims; public bounds |
| Static/language analysis | PASSED | strict TS web/functions; scoped git diff --check |
| Architecture/API compatibility | PASSED | source review, shared schema/renderer, reserved legacy routes; smoke legacy graph/workspace/lesson |
| Language/version profiles | PASSED | universal, TypeScript/JavaScript, API, concurrency, database; actual project tooling |
| Platform/UI profiles | PASSED | frontend HTML/CSS, visual design, product content; responsive local evidence |
| SEO/GEO | Reviewed; production effectiveness NOT_VERIFIED | Existing SPA metadata inherited; no indexability, crawler/provider or search-performance claim; no fabricated structured data |
| Motion | NOT_APPLICABLE | No new animation |
| Database migration | PASSED local |453 source metadata;3 bundled/450 reference; full readback and guarded local-only batch |
| Observability | PASSED review | atomic audit/daily counters; provider alerts not configured |
| Diff/source review | PASSED within reviewed scope | independent review cycles, source hash manifest; final decision separate |
| Product Language Gate | PASSED local | studio-phase1-content-review.md + inventory + current screenshots |
| Full E2E/all-service rules suite | NOT_RUN | scoped callable/rules and CUA browser used; storage/database broader suite not exercised |
| Screen reader/axe/tablet | NOT_RUN | DOM/keyboard and390/1280 measured; no accessibility certification |
| Production | NOT_READY | target deployment/indexes/grants/App Check attestation/target acceptance not verified |

Existing build warning: large Monaco/Firebase-related chunks. Studio is lazy loaded; no dependencies added. Performance field metrics/load test NOT_RUN; bounded reads/writes reviewed and tested, no scalability promise beyond declared limits.

## Review cycles and corrections

1. Medium: uncertain create could duplicate; dirty browser Back; review pagination filtered client-side; missing related links. Fixed request reuse, router blocker, server queue query, shared pinned links. Verified callable/browser.
2. Medium: failed auth stuck loading; history20 without paging; reviewer preview lacked linked versions; public challenge lacked navigation. Fixed ordering, history cursor, preview dependencies, reader nav. Verified SSR/integration/browser.
3. Medium: UI/schema node and total-link limits inconsistent. Shared10-per-node/20-total limits and boundary tests added; browser picker and unit passed.
4. Medium: migration could use stale compiled catalog; picker could display unpublished title. Migration builds from verified source/signature and compares full readback; public title persisted separately and pinned labels prioritized. New integration cases passed.
5. Final source pass: no unresolved findings in inspected current source; evidence review verified26 hashes and60/18/2 tests. Product/browser evidence and production boundaries reviewed. Final formal decision is stored with candidate binding in final-review JSON.

Visual self-review also removed inherited public-header padding and corrected catalog breadcrumb/public-nav label. Relevant typecheck/build/unit rerun, UI re-observed. No critical/high issue identified in executed checks; no claim that all possible issues are absent.

## Remaining release gates and limits

Production activation is not included. Follow studio-phase1-architecture.md for config, least-privilege grants, deployment/readback and rollback. Real App Check attestation and target acceptance remain required. Existing library is metadata-only and readonly; new authored content supports plain text/examples/starters/roadmap links. Runner, rich text/media, archive/delete, scheduling, full staff/admin governance and other navbar modules remain later phases. Charts larger than declared bounds show unavailable totals, not invented zeros. Source import has no production-write path.

Intelligence: initial READY; during edits both indexes became stale. Current-source CodeGraph and CocoIndex queries plus bounded source/compiler/tests used; final index gate result and limitations recorded in final-review evidence. No stale index is claimed as fresh. ai-agent-kit CLI unavailable: native evidence reports used, no fabricated runtime ledger/receipt.

Token usage: Unavailable (provider did not expose per-task metadata). Actual billed cost and API-equivalent cost: Unavailable; no estimate invented. Memory candidates: None. No memory changes made.

Evidence: ../evidence/studio-phase1-local-checks.log; studio-phase1-integration.log; studio-phase1-rules.log; studio-phase1-catalog.json; studio-phase1-browser.json; candidate manifest; overview/mobile/flow/public screenshots. Browser dataset is synthetic, including integration fixtures, and is not business analytics.
