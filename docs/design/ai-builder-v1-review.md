# AI Builder v1 — Product Content Review và completion report

Ngày: 2026-10-12. Phạm vi: tài liệu nghiên cứu, curriculum outline và HTML/JS prototype riêng. **AWAITING_PLAN_APPROVAL**. Application implementation/release chưa bắt đầu. Prototype là proxy dự kiến của UX, chưa được render trong lượt này.

## Scope và context

- Surface: Project navbar destination → AI Builder graph/list → node dialog → learning/practice/prompt/self-check/sources.
- Audience: giả định cả beginner và developer, chưa có trả lời câu hỏi đầu vào.
- Business outcome: học giao việc, đánh giá output và xây sản phẩm có evidence; không cam kết thành thạo/production/chứng chỉ từ việc xem bài.
- Locale/platform: VI/EN, responsive web, HTML controls/native dialog. Tokens theo source DSA; không áp dụng Apple-only trade dress. Apple HIG compliance: NOT_APPLICABLE; dùng tám human-centered principles làm quality reference.
- Reviewer: Codex, tự rà source/artifact; không có independent human review hoặc browser review.
- Verified: 14 nodes (12 core + 2 optional), 42 lesson outlines, 14 lab briefs, 42 self-check items, 14 official references. Đây là số outline, không phải số bài hoàn chỉnh hoặc bài đã pass.
- Source/plan: `../plans/ai-builder-v1.md`; bản kiểm tra `ai-builder-v1-static-checks.json`; inventory `ai-builder-v1-content-inventory.json`.

## Content inventory

Inventory máy trích xuất gồm 198 entries: shell/localized attributes/static text, từng node title/outcome/lessons/lab/checks/prompt, phase/section labels, source metadata và dynamic localized messages. Các field lặp và thông điệp template được giữ nguyên context. Số entries không phải số chuỗi duy nhất.

| Location/state     | Current → proposed content                        | User job                               | Behavior/data evidence                                                                               |
| ------------------ | ------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Navbar/default     | Dự án & bài thực hành → AI Builder                | Tìm hành trình làm sản phẩm            | Source SiteChrome có public config override; kế hoạch bao gồm default/fallback, không có live rename |
| Page/default       | Catalog-only → Từ ý tưởng đến sản phẩm            | Chọn chặng/đọc đầu ra                  | 14 node outlines; catalog cũ được giữ trong kế hoạch                                                 |
| Design context     | Bản thiết kế; chưa lưu vào tài khoản              | Hiểu mức độ khả dụng                   | Prototype không có backend/account writes                                                            |
| Search/empty       | Chưa tìm thấy chặng phù hợp. Thử từ khác.         | Đổi từ tìm kiếm                        | Predicate lọc title/outcome/number; render chưa chạy                                                 |
| Lessons/default    | Outline đề xuất; chưa xuất bản bài học            | Phân biệt outline với lesson dùng được | Không có authored full lessons trong candidate                                                       |
| Practice/default   | Mockup này chưa nhận bài nộp                      | Biết đầu ra cần có                     | Chỉ hiển thị artifact name; submission workflow chưa tích hợp                                        |
| Prompt/action      | Sao chép mẫu                                      | Mang mẫu sang agent theo chủ ý         | Clipboard.writeText, chỉ text; không tự gửi/run/API                                                  |
| Prompt/success     | Đã sao chép mẫu                                   | Biết copy đã hoàn tất                  | Message sau clipboard promise; chưa thực thi browser                                                 |
| Prompt/error       | Mẫu đã được chọn. Dùng Ctrl/Cmd+C để sao chép.    | Copy thủ công khi clipboard bị từ chối | catch selects textarea; chưa thực thi browser                                                        |
| Checklist/default  | Tự đánh giá trước khi nộp                         | Rà bài làm                             | Set trong phiên; mất khi reload, không gọi server                                                    |
| Review/unavailable | —; Chưa có kết quả chấm                           | Không nhầm missing thành 0/pass        | Không có review backend trong prototype                                                              |
| Sources/default    | Official references, checked date                 | Kiểm tra nguồn                         | Links đến source đã mở, ngày 2026-10-12; không chứng nhận tài khoản                                  |
| Course badge       | Nguồn có badge riêng, SatsunicCode không cấp thay | Phân biệt thành tích                   | Claude Academy pages nêu completion badge; chưa làm assessment                                       |

## State coverage

| State                     | Applicable                                     | Content/rationale                                              | Evidence                                        |
| ------------------------- | ---------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| Default/action            | Có                                             | Navigation/view selectors/node dialog/copy                     | Static source reviewed; runtime NOT_RUN         |
| Loading/pending/disabled  | Course tích hợp có; prototype không data fetch | Kế hoạch có loading; chưa xây persistence, không fake spinner  | Plan §6; no model/backend calls                 |
| Empty/no result/true zero | Có                                             | Search empty, self-check 0 thật, review unavailable —          | Static predicate/Set, browser NOT_RUN           |
| Success                   | Có ở copy                                      | Sau promise mới xác nhận                                       | Static try/await; runtime NOT_RUN               |
| Error/recovery            | Có ở clipboard                                 | Select text fallback                                           | Static catch; browser NOT_RUN                   |
| Offline/stale/partial     | Course thật có; prototype static               | Checked date; outline availability; chưa hứa sync/offline save | Plan/data; actual network/asset failure NOT_RUN |
| Unauthorized/forbidden    | NOT_APPLICABLE prototype                       | Không tài khoản/protected data/action; Phase 2 phải kiểm authz | No backend I/O; server flow plan                |
| Confirmation/destructive  | NOT_APPLICABLE prototype                       | Không có delete/deploy/payment/upload                          | Static code and planned scope                   |

## Data semantics

- Self-check count = số mục đang được tick trong Set của phiên prototype; zero có nghĩa thật, không phải thiếu dữ liệu.
- Reviewed outcomes = unavailable, không được đổi thành 0 hoặc earned badge.
- Số bài/lab = outline đề xuất, chưa authored/published/validated; tổng 42/14 có kiểm cấu trúc.
- Source checked date = ngày mở/đối chiếu trang; không xác minh toàn bộ recording, quyền embed, assessment hoặc tài khoản.
- Progress/version pin/policy/rubric/commit/environment sẽ dùng luồng domain/Studio; chưa có implementation.
- Prototype không lưu storage cá nhân, không gửi PII, không grant quyền hoặc auto-run prompt. Links ngoài mở khi người dùng chọn, noopener/noreferrer.

## Mandatory Human Interface Principles

| Principle      | Status  | Evidence/rationale                                                                                       |
| -------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| Purpose        | PASSED  | Journey idea→product, mỗi node có outcome/lab/artifact/checks; outline không lẫn với kết quả học         |
| Agency         | NOT_RUN | Có graph/list, close/Escape, preview all nodes; keyboard/history/focus chưa thực thi                     |
| Responsibility | PASSED  | Draft labels, self-report vs review, cost/permissions lesson, badge boundaries và production evidence rõ |
| Familiarity    | NOT_RUN | DSA conventions/native controls có source; rendered interaction chưa xác minh                            |
| Flexibility    | NOT_RUN | VI/EN, mobile list, theme/reduced motion có code; mobile/text expansion/AT chưa chạy                     |
| Simplicity     | PASSED  | Một roadmap, cùng capstone, chi tiết progressive disclosure, không streak/calendar giả                   |
| Craft          | NOT_RUN | Syntax/data invariant đạt; layout, focus, failure recovery và browser compatibility chưa chạy            |
| Delight        | NOT_RUN | Có considerate recovery/source disclosure; chưa có evidence trải nghiệm để pass                          |

## Platform fit và pattern checks

Web native buttons/select/search/textarea/dialog/landmarks, không Apple-specific components. Rà source xác minh không remote script, không innerHTML từ user/model, giới hạn zoom và mọi text được gán qua textContent. Không chứng minh browser/assistive technology từ static source.

| Pattern                              | Result         | Evidence/rationale                                                         |
| ------------------------------------ | -------------- | -------------------------------------------------------------------------- |
| Writing/labels/controls              | NOT_RUN        | VI/EN inventory và tone review có; accessible name/layout chưa thử         |
| Feedback/interruption                | NOT_RUN        | Clipboard live status, native modal có source; runtime chưa thử            |
| Alerts/consequential choices         | NOT_APPLICABLE | Không live consequential actions                                           |
| Onboarding/contextual help           | PASSED         | Beginner/developer suggestion ghi self-assessment; prereq không khóa xem   |
| Permission/privacy/accounts          | PASSED         | Prototype không thu account hoặc gọi backend; chỉ link ra nguồn theo click |
| Inclusion/accessibility/localization | NOT_RUN        | Chưa keyboard/AT/zoom/browser/multi-viewport                               |

## Product Language Gate

**BLOCKED cho visual/interaction handoff.** Không được suy từ syntax/graph pass sang UI/UX hoặc production pass. Những dimension về data meaning, audience assumptions, tone, brevity, terminology đã rà từ source; accessibility, localization in-context, platform rendering, state behavior và năm principle ở trên chưa đủ evidence. Không có screenshot mới.

Browser attempt: CUA từ chối URL `file://` bởi security policy, chỉ cho HTTP/HTTPS và cấm workaround. Không dùng HTTP server, browser khác, Playwright hay raw browser execution để vòng qua. Codex file-panel open trả `queued`, không phải bằng chứng file đã hiển thị hoặc render thành công.

## Review cycles

1. Static cycle 1: tìm Low finding tại prototype renderGraph: connector trái→phải được dùng cả ở hàng phải→trái, làm đường nối đi xuyên node. Sửa chọn cạnh bắt đầu/kết thúc theo hướng. Có source evidence và syntax/graph validation sau sửa; visual correction **NOT_VERIFIED**. Không production impact vì prototype chưa tích hợp.
2. Fresh static cycle 2 sau format: JS parse, DAG/reference integrity, DOM IDs/anchors, outline VI/EN, local-only assets và không backend I/O đều PASSED. Không thấy finding mới trong checks đã chạy. **BLOCKED** cho in-context/browser/independent reviewer evidence, không ghi PASSED final implementation review.

Validation harness đầu tiên fail vì giả định TypeScript có `lib/typescript.js`; package hiện dùng cấu trúc khác. Đổi sang Acorn/parse5 đã cài sẵn; lần chạy tiếp pass. Không cài dependency hoặc thay package. Harness `/private/tmp/validate-ai-builder-design.mjs` đọc candidate và viết hai JSON evidence; không chạy UI. Không coi lần fail là pass.

## Quality gates và completion report

| Gate                               | Status         | Evidence/rationale                                                                                                                                                                                                               |
| ---------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository intelligence đầu lượt   | PASSED         | READY, CodeGraph trước CocoIndex, source verification                                                                                                                                                                            |
| Repository intelligence cuối lượt  | NOT_RUN        | Current gate DEGRADED do indexes stale sau các artifact mới/concurrent WIP. Đã thử refresh một lần, command exit 0; recheck vẫn stale. Không claim current complete graph; final review dùng bounded source và candidate checks. |
| Compilation/JS syntax              | PASSED         | node --check data; vm.Script inline; Acorn parse                                                                                                                                                                                 |
| Catalog/data static checks         | PASSED         | 14 nodes, acyclic/parents/resources, VI/EN counts, DOM anchors                                                                                                                                                                   |
| Unit/integration application tests | NOT_APPLICABLE | Không application/backend change; Phase 1 plan có tests sau approval                                                                                                                                                             |
| App build                          | NOT_APPLICABLE | Candidate không import vào web build                                                                                                                                                                                             |
| Profiles                           | PASSED         | universal, typescript-javascript, frontend-html-css, web-app, visual-design, product-content selected; bắt buộc browser evidence còn thiếu                                                                                       |
| Security surface review            | PASSED         | Local data/text rendering, HTTPS source links, no remote executable or backend calls; phạm vi static prototype                                                                                                                   |
| API/database/migration             | NOT_APPLICABLE | Chưa đổi public contract, schema hoặc data                                                                                                                                                                                       |
| Visual/keyboard/axe/mobile         | NOT_RUN        | Browser URL policy block; không tạo screenshot giả                                                                                                                                                                               |
| Product language                   | NOT_RUN        | BLOCKED do in-context evidence còn thiếu                                                                                                                                                                                         |
| Final implementation review        | NOT_RUN        | Review cycles trên là design artifact review; implementation chưa có approval                                                                                                                                                    |
| Deploy/provider/production         | NOT_RUN        | Ngoài scope, không thực hiện                                                                                                                                                                                                     |

Acceptance weights đề xuất cho task thiết kế, mỗi mục 20: research 20/20, curriculum outline 20/20, concrete impact plan 20/20, prototype source 20/20, in-context verification 0/20. **80/100 của bộ deliverables thiết kế**, không phải độ hoàn thành khóa học hay sản phẩm. Còn lại: rendered checks/AT/locale/viewport, human approval, authored pilot 01–04, implementation và toàn bộ release evidence. Không ghi task implementation thành completed.

Git: base commit `d72dfb0605416752da8590206e33a932a673e9c0`; worktree dirty/concurrent từ trước, có cập nhật ngoài task xuất hiện trong lúc làm. Candidate chỉ các file mới `docs/plans/ai-builder-v1.md`, `docs/design/ai-builder-v1*`; không commit/push. Không quy các app/Studio changes có trước cho task này. Không claim byte-preservation toàn worktree khi không có baseline hashes cho WIP.

Production readiness: **NOT_READY**. Approval: **AWAITING_PLAN_APPROVAL**. Token usage: **Unavailable**. Actual billed cost/API-equivalent estimate: **Unavailable**; không suy ra zero. Memory candidates: **None**; không sửa memory.

Kế hoạch cần duyệt là Phase 1 trong `../plans/ai-builder-v1.md`, không phải deploy hoặc current UI certification. Repository workflow yêu cầu “Do not implement until explicit approval evidence exists.” Quy định nằm tại `.ai/workflows/plan-existing-system-change.md` và `.ai/guards/implementation-approval-gate.yaml` theo AGENTS.md do user cung cấp.
