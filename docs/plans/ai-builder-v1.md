# AI-BUILDER-v1 — nghiên cứu và thiết kế để duyệt

Ngày nghiên cứu: 2026-10-12. Trạng thái: **APPROVED** — xem `ai-builder-v1-approval.md`; kết quả triển khai và kiểm tra hiện tại ở `../evidence/ai-builder/completion.md`. Phạm vi đã làm: nghiên cứu nguồn chính thức, phân tích source, curriculum đề xuất, prototype độc lập. Chưa thay ứng dụng, dữ liệu, quyền, cấu hình live hoặc deploy. “AI Builder” là tên đề xuất cho item Project; VI/EN dùng cùng tên ngắn, mô tả VI “Từ ý tưởng đến sản phẩm”.

## 1. Kết quả sản phẩm cần tạo ra

Người học chọn vấn đề thật, giao việc cho Claude Code hoặc Codex, kiểm tra thay đổi và vận hành một sản phẩm có người dùng. Roadmap dạy **kỹ năng làm sản phẩm cùng coding agent**. Việc xây agent chạy trong sản phẩm là một nhánh nâng cao riêng; ứng dụng không cần AI vẫn là capstone hợp lệ.

Giả định chưa được user xác nhận: phục vụ cả người mới và developer. Người mới có nhánh nền tảng Git, terminal, HTTP, UI, dữ liệu và đọc lỗi. Developer được thử bài đầu vào để bỏ qua nội dung đã biết. Việc bỏ qua bài học không tạo evidence kỹ năng. Không hứa số tuần từ zero đến production; effort chỉ công bố sau pilot.

Định vị: học ngắn → xem ví dụ có chú giải → sửa ví dụ sai → tự thực hành → nộp artifact → nhận review → sửa và nộp lại. “Zero to hero” là hướng học, không phải cam kết thành thạo hay chứng nhận production.

## 2. Repository Intelligence Brief

Gate chạy trước nghiên cứu source: READY; CodeGraph 1.5.0 health passed; CocoIndex health passed; commit `d72dfb0605416752da8590206e33a932a673e9c0`, metadata cùng commit. Đã query CodeGraph trước CocoIndex và đối chiếu phần quan trọng với source. Không sửa hoặc nâng cấp index tools.

Source xác minh:

| Đường dẫn                                | Quan sát và hệ quả                                                                                                                                                                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/features/DsaRoadmap.tsx`   | Node/edge graph, URL `?topic=`, native dialog, prerequisites, zoom/reset, keyboard/pan qua hook. Dùng interaction này làm nền. Tiến độ DSA hiện chưa xác minh; không sao chép thành verified progress.                        |
| `apps/web/src/hooks/useGraphViewport.ts` | Pan/pinch/keyboard, rAF và scale bounds; kích thước/initial viewport hiện gắn với DSA. Nếu dùng lại cần tham số geometry, kiểm tra hồi quy DSA.                                                                               |
| `apps/web/src/features/Projects.tsx`     | `/projects` hiển thị published project/lab. ProjectDetail/OwnProject có bài làm, milestones tự khai báo, repo+commit, minh chứng, nộp bài và review. Giữ luồng này.                                                           |
| `packages/domain/src/studio-projects.ts` | ProjectDefinition có milestones, rubric/policy version, criteria, outcomes; attainedOutcomes đòi mapping tiêu chí đầy đủ và artifact khi cần. Có thể tái sử dụng cho lab/capstone, không phải bằng chứng đã có curriculum AI. |
| `functions/src/studio-projects.ts`       | changeOwnProjectWork, getOwnProjectWork, assignProjectReviewer, reviewProjectAttempt; transaction/receipt, revision, scope và reviewer độc lập. Không thay hoặc bypass.                                                       |
| `apps/web/src/components/SiteChrome.tsx` | Header/mobile lấy `publicSiteConfig` nếu có; fallback labels riêng. Footer label riêng. Sửa fallback một nơi chưa bảo đảm navbar live đổi.                                                                                    |
| `packages/domain/src/studio-site.ts`     | defaultSiteConfig có `/projects`; navigation enum không có `/ai-builder`. Giữ URL `/projects` giúp tránh schema/route migration ở v1.                                                                                         |
| `apps/web/src/studio/PublicContent.tsx`  | Publication có version/locale; catalog có pagination. Phase 1 giữ catalog truy cập được, không overwrite publication.                                                                                                         |
| `package.json`, `apps/web/package.json`  | React 19.3, TS 7.0.2, Vite 8.3.2, Firebase 12.19, npm workspaces; Node >=22.12. Dùng tooling hiện có.                                                                                                                         |
| Master spec §§7,13                       | Graph/list, deep links, version pin, review evidence, optional branches; self-assessment/automated/human review riêng. Nội dung thiết kế tuân theo các nghĩa này.                                                             |

`.ai/context/{architecture,repository-map,build-test-commands}.md` là placeholder. `docs/architecture.md`/requirements matrix có thông tin lịch sử; khi khác nhau dùng source hiện tại. Working tree rất nhiều WIP, có Projects/Studio chưa tracked. Không reset, format diện rộng, chạy seed hoặc restart shared runtime. `docs/evidence/roadmap-graph.png` được xem làm reference, không coi là ảnh mới của ứng dụng.

## 3. Nghiên cứu nguồn chính thức và cách đưa vào bài học

Mỗi hàng là bản tổng hợp ngắn từ trang đã mở. Phần chương trình/UX bên dưới là đề xuất SatsunicCode, không phải curriculum được nhà cung cấp phê duyệt. Không sao chép video, slides, câu hỏi assessment hay nguyên khóa. Metadata/diễn giải gốc và link ra nguồn là mặc định.

| ID  | Nguồn đã mở                                                                                                                        | Điều rút ra / đưa vào chặng                                                                                                                           | Giới hạn                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| A1  | [AI Fluency: Framework and foundations](https://academy.claude.com/courses/ai-fluency-framework-foundations)                       | Delegation, Description, Discernment, Diligence; dạy chọn việc, mô tả, đánh giá và trách nhiệm ở 01/04/09. Trang nêu completion badge sau assessment. | Badge của nguồn; không cấp thay hoặc coi là năng lực production.                                                  |
| A2  | [Claude Code 101](https://academy.claude.com/courses/claude-code-101)                                                              | Setup, agent loop, context, Explore→Plan→Code→Commit, CLAUDE.md, skills/MCP/hooks; gắn 01/03/05/13. Trang hiện 12 lessons, 1 quiz, completion badge.  | Số bài có thể đổi. Chưa làm assessment hoặc xác minh badge tài khoản.                                             |
| A3  | [Claude Code best practices](https://code.claude.com/docs/en/best-practices)                                                       | Việc giao phải có phép kiểm tra được; context và kế hoạch tương xứng độ khó. Gắn prompt thực hành 04 và debugging 09.                                 | Hướng dẫn tool thay đổi theo version; không biến mọi task nhỏ thành quy trình nặng.                               |
| A4  | [Claude Code security](https://code.claude.com/docs/en/security)                                                                   | Permission/sandbox và rủi ro từ nội dung không tin cậy; bài lab kiểm tra quyền ở 03/08/13.                                                            | Prompt/rules không thay authorization server.                                                                     |
| A5  | [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)   | Chia feature, lưu trạng thái công việc, kiểm thử browser; bài resume từ phiên mới ở 07/14.                                                            | Mô tả một harness thử nghiệm; không mặc định mọi dự án cần nó.                                                    |
| A6  | [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)  | Generator/evaluator với tiêu chí rõ, đánh giá trong ứng dụng; reviewer cũng có giới hạn. Gắn 09/10/14.                                                | Chi phí/độ phức tạp chỉ đáng khi phù hợp; không tự chấm là production-ready.                                      |
| A7  | [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)                         | Phân biệt task/trial/grader; kết hợp deterministic, model, human theo mục đích. Gắn 10/13.                                                            | Model grader phải hiệu chỉnh; không thay security tests.                                                          |
| A8  | [Code with Claude: Extended Tokyo](https://claude.com/code-with-claude/tokyo-extended)                                             | Agenda xác minh “How we Claude Code” — Jason Schwartz; “Tool, skill, or subagent?” — Karan Sampath; dùng làm nguồn workshop bổ sung cho 05/13.        | Mới xác minh agenda/tên người nói; chưa xem toàn bộ recording/transcript, chưa dùng nội dung chưa mở làm luận cứ. |
| A9  | [Long-Running Agents workshop take-home](https://github.com/anthropics/cwc-long-running-agents)                                    | Repo chính thức cho station Code with Claude 2026; tình huống học hooks/harness ở 14.                                                                 | Repo ghi event demo, không maintained, không turnkey; chỉ đọc, không chạy hoặc cài.                               |
| O1  | [Codex best practices](https://learn.chatgpt.com/guides/best-practices)                                                            | Goal/context/constraints/done-when; hướng dẫn bền trong AGENTS.md, workflow lặp thành skill; gắn 04/05/13.                                            | Trang cũ developers.openai.com redirect sang ChatGPT Learn.                                                       |
| O2  | [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                                 | Phạm vi global/repo/subdirectory và override; lab tìm rule áp dụng ở 05.                                                                              | Không giả định CLAUDE.md và AGENTS.md tự đọc chéo.                                                                |
| O3  | [Codex Prompting Guide — Noah MacCallum, Brian Fioca](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) | Nguồn tác giả OpenAI cho phần cách harness/tool/prompt phối hợp; đọc bổ sung 04/13.                                                                   | Guide nằm trong GPT-5; không bê system prompt/model tuning cũ vào client hiện tại.                                |
| O4  | [Testing Agent Skills Systematically with Evals](https://developers.openai.com/blog/eval-skills)                                   | Viết tiêu chí trước skill, kiểm trigger và output; lab positive/negative examples 13.                                                                 | Ví dụ CLI cần đối chiếu hiện tại trước dùng; không chạy API trả phí trong prototype.                              |
| O5  | [How Codex ran OpenAI DevDay 2025](https://developers.openai.com/blog/codex-at-devday)                                             | Bài kỹ thuật chính thức dẫn demo keynote Romain Huet và case MCP/iteration; nguồn case study 07/13.                                                   | Đã đọc bài, chưa xem toàn bộ video dẫn ra; demo không chứng minh sản phẩm bất kỳ đã production.                   |

Khảo sát Skilljar cũ gặp robots.txt; không suy diễn syllabus từ snippet. Dùng Claude Academy hiện tại đã mở. OpenAI Academy/video library tìm được nhưng chưa xác minh một khóa Codex có certificate tương đương; không quảng bá chứng chỉ OpenAI. Muốn ingest workshop sâu hơn: lấy recording/transcript được phép, lưu đoạn thời gian, diễn giả, ngày, claim kiểm chứng, lab riêng; review trước publish.

## 4. Roadmap và đầu ra từng chặng

12 chặng chính, mỗi chặng đề xuất 3 bài ngắn + 1 lab. Hai nhánh nâng cao 13/14 tùy chọn. 42 tên bài và 14 brief lab trong `docs/design/ai-builder-v1.data.js` là outline, chưa phải 42 bài đã biên soạn hoặc 14 lab đã được chấm.

| Chặng                   | Học và thực hành                                                                          | Artifact / điều kiện qua chặng                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 01 Hiểu AI agent        | Agent vs chat; tool/context; giới hạn và trách nhiệm. Beginner bổ sung Git/HTTP/đọc code. | Task delegation note; chỉ ra một output sai và cách xác minh.                     |
| 02 Chọn vấn đề          | Người dùng, pain point, phạm vi MVP, tiêu chí nghiệm thu.                                 | Brief một trang, 3 user journeys, out-of-scope, giả định cần xác minh.            |
| 03 Setup an toàn        | Git/workspace, cài client từ docs hiện tại, quyền, sandbox, ngân sách.                    | Clone và chạy starter, commit/rollback trên branch riêng, inventory quyền.        |
| 04 Giao việc rõ         | Goal/context/constraints/done-when; exploration vs execution; feedback.                   | Sửa prompt mơ hồ thành task có acceptance tests; không lộ secret.                 |
| 05 Context & rules      | AGENTS.md/CLAUDE.md, scope, skills, docs ngắn, precedence.                                | Rule file và test task chứng minh agent đọc rule; hook/CI cho ràng buộc bắt buộc. |
| 06 Thiết kế sản phẩm    | Journey, wireframe, schema, API, auth boundaries, failure states.                         | 3 màn hình và flow API/data; loading/empty/error/denied/mobile đầy đủ.            |
| 07 Xây lát cắt đầu tiên | Một hành trình UI→server→store, diff nhỏ, đọc patch, feedback.                            | Một feature dùng được từ đầu tới cuối, test và demo trên đúng commit.             |
| 08 Dữ liệu & bảo mật    | Server ownership, validation, secret handling, transactions/idempotency.                  | Test user A không đọc/sửa user B; retry không nhân đôi thao tác; phục hồi lỗi.    |
| 09 Debug & review       | Reproduce→hypothesis→fix→regression; review chéo, context recovery.                       | Bug report trước/sau, regression test, review có location/evidence.               |
| 10 Quality gates        | Unit/integration/E2E, a11y, performance budget, dependency checks.                        | Evidence manifest theo commit/environment; NOT_RUN không thành pass.              |
| 11 Phát hành            | Staging, config/secrets, immutable build, smoke, approve, rollback/restore.               | Release dossier; rehearsal rollback và restore trên môi trường được phép.         |
| 12 Vận hành             | Logs không PII, monitoring, cost/limits, incident, feedback, update.                      | Runbook và drill incident; error/cost/availability có chủ sở hữu.                 |
| 13 Tools, skills & MCP  | Chọn abstraction, scope tool, injection, eval, agent trong sản phẩm.                      | Read-only tool với denied/timeout/injection cases; AI feature optional.           |
| 14 Làm việc theo nhóm   | Worktree, ownership, handoff, merge/review, agent dài hạn.                                | Hai task độc lập, integration check và resume; chỉ thêm agent khi có nhu cầu.     |

Đồ thị prerequisite trong prototype: 01→02→03→04→05→06→07→08→09→10→11→12; 05→13, 09→14. Đây là thứ tự học khuyến nghị, được xem mọi node. Trong course thật, chặn hành động deploy/mutating tool bằng authorization cụ thể thay vì khóa xem tài liệu.

Capstone đề xuất: **Mini Helpdesk** cho nhóm nhỏ, có tạo ticket, phân công, trạng thái, owner/admin, tìm kiếm và audit phù hợp. Không thêm billing/chatbot vào MVP. Mỗi chặng bổ sung cùng repo: brief → wireframe → create ticket → persistence/authorization → regression → staging → runbook. Người học có thể dùng ý tưởng riêng nếu rubric quan sát được tương đương và không đưa code/dữ liệu nội bộ công ty lên public.

## 5. Bài học mẫu và bộ prompt/rules

Lab 04: đề bài cố ý mơ hồ “làm app quản lý việc thật đẹp”. Người học phải hỏi đủ để xác định người dùng, một journey, dữ liệu/quyền, failure state và phép kiểm tra. Sau đó viết task cho feature tạo ticket; kiểm tra kết quả bằng thao tác browser và test, giải thích chỗ agent suy đoán sai.

Prompt khung gốc SatsunicCode, không cần nhồi vai trò hoặc yêu cầu chain-of-thought:

```text
Mục tiêu: [một thay đổi và người dùng được lợi gì].
Ngữ cảnh: [repo/đường dẫn, hành vi hiện tại, ví dụ hoặc lỗi].
Ràng buộc: [phạm vi, dữ liệu, quyền, chi phí, convention].
Hoàn tất khi: [kết quả quan sát được + cách kiểm tra].
Nếu thiếu dữ kiện làm thay đổi phạm vi/quyền, hỏi trước phần phụ thuộc.
Báo file đổi, check đã chạy, kết quả và phần chưa xác minh.
```

Bộ mẫu riêng theo chặng: interview ý tưởng; repository discovery; impact plan; implementation task; bug reproduction; code review; security review; test plan; release/rollback; incident; handoff. Mỗi mẫu có đầu vào cần điền, khi dùng, ví dụ tốt/sai, tiêu chí kiểm tra và chi phí/quyền liên quan. Mẫu có placeholder không thể gửi tự động.

Rules starter phải chỉ rõ lệnh build/test thật, architecture/domain constraints, allowed scope, secrets, dữ liệu không tin cậy, definition of done. Tách **instruction** khỏi **enforcement**: rule nói giữ quyền, server kiểm quyền; rule nói test, CI/hook thực thi; rule nói budget, quota/service limit thực thi. Không dạy tắt sandbox, auto-approve toàn bộ, đánh dấu test pass bằng lời hay sửa test để che bug. Mẫu AGENTS.md và CLAUDE.md riêng; dùng shared reference nếu cần, giải thích cách từng client nạp context.

## 6. UX cụ thể, tương tác như DSA

Trang `/projects` trở thành AI Builder, giữ `/projects/:projectSlug` và catalog cũ ở phần “Dự án & bài thực hành”. URL không đổi v1. Desktop: navbar cũ, heading ngắn, filter/tool và graph chiếm phần chính; side panel chỉ kết quả học, dự án và việc tiếp theo. Bỏ streak/calendar khi không giúp làm sản phẩm. Blue `#163cff`, navy `#111c35`, nền `#f8f9fc`, Inter/system, đường nối nhẹ theo DSA. Density 7/10, layout variance 2/10, motion 1/10.

Node mở drawer/dialog có 5 mục: **Học · Thực hành · Prompt · Tự kiểm tra · Nguồn**. Header có prerequisite/đầu ra; close/Escape/back trả focus về node. Tool selector Claude Code/Codex chỉ đổi phần hướng dẫn tương ứng, không tự mở agent, gửi prompt hoặc tốn token. Search và graph/list có cùng nodes; query node lưu trên URL. List mặc định mobile; graph vẫn có thể chọn, zoom/reset/pan và keyboard. Đổi locale/theme không mất node đang xem. Browser back đóng drawer, không mất filter/viewport.

Trạng thái học cần tách: đã xem / đang làm / đã nộp / cần sửa / đã được xác minh. Checkbox là tự đánh giá; bằng chứng review lấy server. Không cộng badge nguồn vào mastery của SatsunicCode. Production status là kết luận về một artifact ở một environment/time, không phải phần trăm khóa học.

Prototype tách riêng có graph/list, search, lựa chọn đầu vào/client, VI/EN, light/dark, dialog 5 mục, copy prompt có fallback và checklist session. Không lưu tài khoản, gửi bài, gọi model, fetch repo, upload, grant quyền hoặc deploy. Nhãn “Bản thiết kế” và “Tự đánh dấu, chưa được chấm” hiển thị rõ.

State contract khi triển khai: load hiện trạng thái; lỗi load có retry; empty dùng “Chưa có bài được xuất bản”; phiên hết hạn yêu cầu đăng nhập khi lưu, giữ draft an toàn; revision conflict cho reload/compare; offline cho đọc phần có sẵn nhưng không báo đã lưu; reviewer chưa có thì “Chưa có kết quả chấm”; resource cũ gắn ngày/tool version. Không tạo điểm 0 từ missing data.

## 7. Rubric capstone và production checks

Rubric gợi ý bốn mức: `met`, `partial`, `not-met`, `not-observed` theo domain hiện có. Tiêu chí công khai trước khi làm; không chấm bằng việc nhớ cú pháp prompt. AI feedback chỉ là gợi ý, reviewer/validator có authority mới tạo evidence. Assessment cuối: feature mới + bug không báo trước + giải thích threat boundary bằng lời của người học.

| Gate                    | Bằng chứng bắt buộc cho capstone                                                 | Chặn release khi                                            |
| ----------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Product/UX              | Journey thật, dữ liệu đúng, error/recovery, mobile/keyboard                      | CTA dead end, dữ liệu giả gây hiểu sai, flow chính lỗi      |
| Correctness/data        | Unit/integration/E2E, migration compatibility, concurrency/idempotency           | Mất/nhân đôi dữ liệu, test bắt buộc fail                    |
| Security/privacy        | Authz server cross-user/cross-tenant, injection, upload/dependency/secret checks | Bypass quyền, lộ secret/PII, issue critical/high chưa xử lý |
| Reliability/performance | Timeout/retry/cancel, limit và tải đại diện, budget có phép đo                   | Không có giới hạn hoặc không đáp ứng mục tiêu đã thống nhất |
| Release/recovery        | Staging smoke theo hash, config, rollback và backup restore rehearsal            | Chưa biết artifact/environment hoặc recovery chưa chạy      |
| Operations              | Logs redacted, alerts, cost cap, on-call/owner, runbook                          | Không quan sát được lỗi hoặc không có người xử lý           |

Các gate là đề xuất engineering cho capstone web thông thường, không phải tiêu chuẩn chứng nhận pháp lý hoặc đủ cho mọi ngành. Không yêu cầu paid API ở core course. Nếu learner xây AI trong sản phẩm, thêm budget reservation, usage caps, tool authorization, evals VI/EN, prompt injection, provider failure/unknown outcomes và data retention.

## 8. Kế hoạch thay đổi tối thiểu để duyệt

**Phase 1 đề xuất duyệt:** learner UI và curriculum có thật, read-only, giữ routes/catalog/Studio. Có 12+2 node outline, nhưng chỉ công bố các bài đã được author/reviewer duyệt; node thiếu nội dung hiện preview. Chặng 01–04 là pilot cần biên soạn đủ bài/lab trước khi gọi là học được. Không quảng bá full 42 bài. Không paid AI, không auto-grading, không chứng chỉ, không cloud write hoặc deploy.

| File/function dự kiến                                    | Thay đổi Phase 1                                                                        | Risk / kiểm tra                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `apps/web/src/features/Projects.tsx` default Projects    | Gắn roadmap phía trên, catalog cũ vẫn tới được; không sửa OwnProject/ProjectDetail      | Medium UI; route, catalog/locale regression                    |
| `apps/web/src/features/AiBuilderRoadmap.tsx` mới         | Graph/list, deep-link, dialog, source/availability, next suggested lesson               | Keyboard, back/forward, mobile, invalid node                   |
| `packages/domain/src/ai-builder-catalog.ts` mới          | Versioned nodes/edges/resources, validation, availability; không chứa private/user data | Detect cycle/dangling/duplicate; source and locale checks      |
| `content/original/ai-builder/` mới                       | Nội dung gốc pilot, lesson/lab/prompt/rubric/resource metadata                          | Author review, citation/license, no fake completion            |
| `apps/web/src/components/SiteChrome.tsx`                 | Header/mobile/footer đề xuất AI Builder cho `/projects`                                 | VI/EN, responsive; config override test                        |
| `packages/domain/src/studio-site.ts` defaultSiteConfig   | Đổi default label, giữ path/schema                                                      | Existing config không tự đổi; không migration live             |
| `apps/web/src/App.tsx`                                   | Rà loading label/route title nếu dùng; giữ lazy boundary và path                        | Shared shell regression                                        |
| `apps/web/src/styles.css` hoặc stylesheet riêng scope AI | Tokens DSA, graph/list/drawer/media/reduced motion                                      | Không sửa global DSA CSS; dark/light/text scaling              |
| `apps/web/src/hooks/useGraphViewport.ts` nếu cần         | Optional dimensions với DSA defaults giữ nguyên, chỉ khi source fit không đủ            | Unit zoom + DSA pan/pinch regression; xem delta nếu scope tăng |
| `tests/unit/ai-builder-catalog.test.ts` mới              | Graph/version/availability invariant, meaningful checks                                 | Không viết tests chỉ lặp implementation                        |
| `tests/e2e/ai-builder.spec.ts` mới                       | Keyboard/deep-link/search/empty/locale/theme/failure + old catalog                      | Existing DSA/shared-layout/Projects regressions                |

Public site config được publish có thể override navbar. Phase 1 chỉ sửa source fallback/default và chứng minh configured label trong môi trường local; đổi label production qua Studio review/publish cần phê duyệt hành động riêng, không âm thầm ghi live. Nếu config cũ vẫn ghi Projects thì release phải báo rõ, không gọi rename live hoàn thành.

**Phase 2 cần plan riêng:** persistent enrollment/progress, published lessons, nối artifact/rubric với changeOwnProjectWork/reviewProjectAttempt và Progress; xác minh schema phù hợp, auth/rules/transactions, version pin/revisions, source freshness. Không tạo hệ thống completion song song. Không nhét dữ liệu course vào client-owned verified fields. Cần QA đa tài khoản và emulator disposable; giữ historical work.

**Phase 3 cần scope riêng:** workshop đã xem/đối chiếu transcript, cohort/team tasks, calibrated assisted feedback, optional product agents. Mọi provider call/cost/certificate claim hoặc runner mới cần impact và authority riêng.

Regression plan sau approval: typecheck, focused unit/content checks, build web; browser VI/EN, 360/390/768/1280, light/dark, text expansion/200%, keyboard/focus, axe, back/deep link, search no result, old project access, DSA gestures. Với Phase 2 thêm isolated integration/rules, owner/reviewer/revision/idempotency/failure tests. Không chạy production hoặc shared emulator mutation để chứng minh local.

Rollback Phase 1 bằng revert riêng candidate và restore previous UI; không xóa bài làm/publication. Deployment không nằm trong approval này. Acceptance: user từ navbar mở roadmap, chọn node, thấy bài có nguồn/đầu ra, làm lab pilot và truy cập lại project cũ; dữ liệu chưa được review không hiển thị verified.

## 9. Những gì cần quyết định

Đề xuất chốt **AI Builder** và Phase 1 ở trên. Audience mặc định cả hai nhóm; lựa chọn beginner/developer là cách trình bày, không cơ chế cấp chứng nhận. Cần người duyệt course/editor trước publication; chưa biết staffing reviewer/SLA, access pricing, credential policy nên không hứa trong UI. Lịch và effort phải đo ở pilot. Approval record chưa tồn tại cho thay đổi này; các approval Studio trước đây không bao phủ AI Builder.
