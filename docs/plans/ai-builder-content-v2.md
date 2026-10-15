# AI Builder: nội dung và thực hành cho 14 chặng

Plan ID: AI-BUILDER-CONTENT-v2. Status: APPROVED_FOR_INTEGRATION on 2026-10-13, human user message “approved” in response to the reviewed plan and preview at localhost:5193. No deployment. Exact scope/constraints: `docs/plans/ai-builder-content-v2-approval.md`.

## Kết quả cần có

Người mới hiểu cách làm việc với coding agent và tự làm được một Mini Helpdesk chạy trên máy: nhận yêu cầu, viết tính năng, tìm lỗi, kiểm tra và bàn giao. Mỗi node có ba bài ngắn, ví dụ cụ thể, bài thực hành, đầu ra và cách đối chiếu. Chặng 13–14 vẫn là lựa chọn thêm. Không hứa học xong là sản phẩm đủ điều kiện production.

Giữ map-only, bố cục DSA, hai nút Claude Code / Codex, năm tab trong drawer và toàn bộ dự án cũ. Không thêm khối giải thích trên map. Nội dung Việt/Anh viết riêng, ngắn và tự nhiên.

## Intelligence brief và hiện trạng đã kiểm chứng

- Repository intelligence gate: DEGRADED. CodeGraph 1.5 installed/healthy/stale; CocoIndex installed/unhealthy/stale. Đã query structural trước, semantic sau rồi đọc source. Không coi kết quả index là hiện trạng đã xác thực.
- Source commit: `d72dfb0605416752da8590206e33a932a673e9c0`; nhiều WIP của các task khác. Baseline 12 đường dẫn tại `/private/tmp/ai-builder-content-v2-baseline.json`.
- Luồng: `Projects.tsx` → `AiBuilderRoadmap` → `builderStages` + `builderPilot`. Chọn node mở dialog; nội dung local; self-check chỉ nằm trong phiên. Không có backend nhận bài, đánh giá hoặc lưu tiến độ.
- Chỉ 01–04 có bài; 05–14 là outline. Practice hiện là các file Markdown. `builderTaskPrompt` cấm sửa file ở mọi chặng: không phù hợp khi tới chặng xây dựng.
- Approval v1 chỉ bao gồm đầy đủ 01–04 và preview 05–14; full 05–14 là phần mở rộng. Yêu cầu mới xác định mục tiêu, không phải bằng chứng đã duyệt bản kế hoạch mở rộng này.
- React 19.3, TypeScript 7, Vite 8.3; Node >=22.12; Vitest 5, Playwright 1.63, Prettier 3.9. Profile: universal, web-app, product-content, visual-design, human-writing. Không đổi dependency/toolchain.

## Học bằng cách làm

| Chặng                   | Việc người học làm                                    | Kết quả đối chiếu                                          |
| ----------------------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| 01 Hiểu agent           | Chia ba việc, tìm một báo cáo kết luận quá mức        | Bảng việc/quyền/bằng chứng                                 |
| 02 Chốt ý tưởng         | Phỏng vấn giả định, viết một luồng, bỏ tính năng thừa | Brief một trang + ba tình huống chấp nhận                  |
| 03 Chuẩn bị             | Chạy starter local, đọc cấu trúc, xem quyền công cụ   | Mở được app; phân biệt lỗi cố ý với lỗi setup              |
| 04 Giao việc rõ         | Viết task thêm phiếu; đối chiếu prompt mơ hồ/rõ       | Mục tiêu, file, giới hạn, ca thử                           |
| 05 Quy tắc & ngữ cảnh   | Viết hướng dẫn ngắn, thử bàn giao sang phiên mới      | AGENTS.md hoặc CLAUDE.md + ghi chú tiếp việc               |
| 06 Thiết kế             | Thử rỗng/lỗi/đang xử lý, bàn phím, màn hình hẹp       | Biểu mẫu dùng được và không mất nội dung khi lỗi           |
| 07 Xây tính năng        | Hoàn thiện tạo phiếu và kiểm tra đầu vào              | Phiếu hợp lệ được thêm; dữ liệu sai bị từ chối             |
| 08 Kiểm tra quyền       | Sửa chính sách owner/admin trong hàm mô phỏng         | Mai không đọc phiếu Nam; không nhầm UI với auth thật       |
| 09 Tìm & sửa lỗi        | Tái hiện tìm kiếm tiếng Việt, sửa và thêm ca hồi quy  | `may in` tìm được `Máy in`; fixture cũ không đổi           |
| 10 Kiểm tra chất lượng  | Gửi cùng request hai lần, thử request ID xung đột     | Một phiếu cho một yêu cầu; không giấu xung đột             |
| 11 Chuẩn bị phát hành   | Soát bản local, lập checklist trước staging           | Phân biệt local pass với các điều kiện chưa thử            |
| 12 Vận hành             | Đọc log giả, tính lỗi, viết incident note             | Có cửa sổ đo, tác động, phần chưa biết, cách xác minh      |
| 13 Công cụ (thêm)       | Viết contract tìm phiếu, thử input sai/lệnh lạ        | Tool trả đúng phạm vi, không hành động theo nội dung phiếu |
| 14 Làm việc nhóm (thêm) | Chia ownership, review hai thay đổi xung đột          | Handoff rõ ràng + kiểm tra sau ghép                        |

Ba bài/node: một khái niệm gần gũi, cách áp dụng, cách kiểm tra. Không thêm định nghĩa dài. Ví dụ và bài tập Mini Helpdesk tự viết, không sao chép đề/quiz hoặc transcript của khóa học.

Starter đề xuất: JavaScript ES modules, Node built-in test, HTTP server chỉ bind `127.0.0.1`, không dependency, không API AI, không account/cloud/email/payment, dữ liệu giả trong bộ nhớ. Starter có lỗi có chủ ý; reference dành cho tác giả chứng minh bài giải được. Server chỉ phục vụ danh sách file cho phép. Policy owner/admin là mô hình học; không đại diện cho backend authorization thực tế.

## Nguồn nghiên cứu đã đọc

Checked 2026-10-13 UTC. Đọc phần văn bản công khai của các trang dưới đây. Không tuyên bố đã xem hết video, làm quiz hay đạt chứng chỉ. Các clip trong collection/timestamps chỉ là đọc thêm; không dùng làm bằng chứng đã xem workshop.

| ID   | Tác giả / nguồn chính thức                                                                                                                                 | Điều đưa vào bài                                                   | Node  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----- |
| F    | [AI Fluency foundations](https://academy.claude.com/courses/ai-fluency-framework-foundations), Rick Dakan/Joseph Feller + Anthropic                        | Giao việc và tự đánh giá; người dùng giữ quyết định                | 01–02 |
| C101 | [Claude Code 101](https://academy.claude.com/courses/claude-code-101), Claude Academy                                                                      | Tổng quan công cụ, quyền, ngữ cảnh                                 | 01,03 |
| CW   | [Explore → plan → code → commit](https://academy.claude.com/courses/claude-code-101/the-explore-plan-code-commit-workflow), public lesson summary          | Đọc chỗ liên quan và thống nhất kết quả trước khi sửa              | 04,07 |
| CB   | [Claude Code best practices](https://code.claude.com/docs/en/best-practices)                                                                               | Task có kiểm tra thực thi được                                     | 04,07 |
| CS   | [Claude Code security](https://code.claude.com/docs/en/security)                                                                                           | Kiểm tra mode thực tế; prompt không thay thế sandbox               | 03,08 |
| CV   | [Verifying unsupervised runs](https://academy.claude.com/courses/claude-code-in-action/trust-it-verifying-unsupervised-runs), public lesson summary        | Đọc diff/lệnh/kết quả; mức kiểm tra tương ứng quyền đã giao        | 09,11 |
| CC   | [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), Anthropic Engineering                            | Chọn thông tin cần cho việc hiện tại; ghi chú khi tiếp việc        | 05    |
| LH   | [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), Justin Young, 2025-11-26 | Hoàn thành từng phần nhỏ; kiểm tra luồng trong trình duyệt         | 07,12 |
| HD   | [Harness design for long-running apps](https://www.anthropic.com/engineering/harness-design-long-running-apps), Prithvi Rajasekaran, 2026-03-24            | Tiêu chí cụ thể và reviewer không tự chấm theo cảm giác            | 06,14 |
| EV   | [Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), 2026-01-09                                                   | Kết quả thật, ca đúng/sai và bài có lời giải đối chiếu             | 10    |
| BA   | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), 2024-12-19                                                   | Bắt đầu đơn giản; chỉ thêm agent/tool khi có nhu cầu               | 13    |
| WT   | [Writing effective tools](https://www.anthropic.com/engineering/writing-tools-for-agents), 2025-09-11                                                      | Tool rõ việc, input/output rõ, ít dữ liệu thừa                     | 13    |
| MCP  | [Introduction to MCP](https://academy.claude.com/courses/introduction-to-model-context-protocol), public course overview                                   | MCP là phần nối công cụ, không phải quyền tự động                  | 13    |
| OB   | [Codex best practices](https://learn.chatgpt.com/guides/best-practices)                                                                                    | Mục tiêu, ngữ cảnh, giới hạn, điều kiện xong                       | 02,04 |
| OA   | [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                                                                                  | Hướng dẫn theo phạm vi; tránh ghi lặp hoặc mâu thuẫn               | 05    |
| OS   | [Agent approvals & security](https://learn.chatgpt.com/docs/agent-approvals-security)                                                                      | Phân biệt sandbox/approval/network; kiểm tra môi trường cụ thể     | 03,08 |
| OL   | [Run long horizon tasks](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex), Derrick Choi, 2026-02-23                                   | Chặng nhỏ + ghi trạng thái; thử nghiệm không đồng nghĩa production | 11–12 |
| OE   | [Testing Agent Skills with Evals](https://developers.openai.com/blog/eval-skills), Dominik Kundel/Gabriel Chua, 2026-01-22                                 | Đặt kết quả mong đợi trước; biến lỗi gặp lại thành ca thử          | 10,14 |
| OP   | [Rethinking skills and prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra), Eric Provencher, 2026-09-11             | Hướng dẫn đúng lúc, ngắn, tránh checklist phình to                 | 05    |

Các nguồn là căn cứ cho nguyên tắc làm việc, không phải chứng nhận của khóa AI Builder. Phần bài tập/dữ liệu/rubric tự biên soạn. Không biến benchmark, thời lượng chạy agent hay số token trong thí nghiệm thành lời hứa học tập. Dùng tài liệu hiện hành cho thiết lập quyền; không bê lệnh bypass hoặc cấu hình đã nghỉ hỗ trợ từ bài cũ.

## Phạm vi tác động và kế hoạch tích hợp sau duyệt

| File / symbol                                                                   | Thay đổi                                                                    | Bảo toàn / kiểm tra                                                     |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `content/original/ai-builder/pilot.ts` / `BuilderPilot`, `builderPilot`         | 14 bộ bài Việt/Anh; lab có đầu vào, bước làm, lệnh, kết quả, lỗi thử, gợi ý | Không transcript/quiz copy; mỗi bài có đầu ra kiểm chứng                |
| `packages/domain/src/ai-builder-catalog.ts` / `builderStages`, `builderSources` | Tên/ngắn gọn, criteria/source map khớp bài; version/date cập nhật           | ID, vị trí, parents, phases, optional giữ nguyên                        |
| `pilot.ts` / `builderTaskPrompt`                                                | Giới hạn theo chặng: planning ở đầu, sửa đúng file lab về sau               | Copy chỉ copy; không chạy lệnh hay gọi provider trong app               |
| `AiBuilderRoadmap.tsx` / Practice, legend, available set                        | Hiển thị lab theo bước, lệnh + expected result; 14 node có bài              | Năm tab, focus/dialog/gesture, self-check phiên vẫn nguyên              |
| `AiBuilderRoadmap.css`                                                          | Chỉ style lab/code nếu cần                                                  | Không đổi map/DSA/global styles                                         |
| `content/original/ai-builder/lab/**` (new, nếu duyệt)                           | Starter và test không dependency, artifact zip tạo từ source                | Zip không chứa reference/credentials; không sửa generated zip trực tiếp |
| `scripts/build-ai-builder-lab.mjs` (new, nếu duyệt)                             | Tạo gói download từ allowlist source                                        | Không build backend; zip path cố định; deterministic contents           |
| `apps/web/public/downloads/ai-builder-lab.zip` (generated)                      | Download starter trên tab Practice                                          | Validate archive/hash/extract/run; không nhận bài lên server            |
| `tests/unit/ai-builder.test.ts`                                                 | Test contract tất cả node, source/reference, stage-aware limits             | Bỏ test độ dài prose cứng; giữ navigation semantics                     |
| `tests/e2e/ai-builder.spec.ts`                                                  | Bài 14 node, lab downloads, VI/EN/mobile và input/clipboard                 | Giữ gesture, keyboard, history, recovery trước đây                      |

Không đổi: DSA, shared viewport, `ProjectDetail`/`OwnProject`, App/navigation/global styles, auth, database/storage/rules, cloud/provider/runtime/CI. Không lưu tiến độ, chấm bài, chứng chỉ, thanh toán hay gửi thông báo.

Risks: bài dài gây quá tải → chia bài ngắn + gợi ý đóng; test xanh giả → kiểm tra starter thất bại đúng chỗ và reference qua cùng ca thử; policy mô phỏng gây hiểu sai → ghi giới hạn ngay bài quyền; prompt read-only mâu thuẫn → contract từng chặng; source drift → ngày kiểm tra và link hiện hành; concurrency WIP → hash file mình sở hữu, không revert người khác.

Validation: schema/VI-EN/source/flow checks; Node test red→green; static server allowlist+method+CSP; extract download rồi chạy lệnh đúng như hướng dẫn; typecheck/Vitest/web build sau tích hợp; drawer/map regression Chromium/Firefox/WebKit; desktop/mobile320/390, VI/EN, light/dark, text expansion, keyboard, contrast/state checks. Product Language Gate đủ tám nguyên tắc; fresh review→fix→verify→review. Browser lab là local teaching evidence, không production/provider proof.

Rollback: chỉ khôi phục các thay đổi AI Builder của task này từ baseline đã lưu; không reset shared worktree. Bỏ link/download/lab v2 và giữ lại v1 nếu cần. Không deploy/commit/push/reset emulator/restart shared runtime.

## Bằng chứng duyệt

Human user approved this reviewed delta plan on 2026-10-13 with “approved”, while the reviewed content preview at localhost:5193 was visible. Scope: all 14 original VI/EN nodes, downloadable local lab, stage-aware prompts and actual-app QA. Map-only/DSA styling, legacy projects and no-deploy constraints remain. V1 approval is preserved separately; this record supersedes only its 01–04 content limit. Repository intelligence refresh before integration: READY (both indexes current/healthy), then critical source verification.
