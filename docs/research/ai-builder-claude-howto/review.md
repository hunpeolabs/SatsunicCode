# Review và báo cáo nghiên cứu

Task: `AI-BUILDER-CLAUDE-HOWTO-RESEARCH-v1`. Phạm vi: nghiên cứu, biên tập đề xuất và lưu tài liệu. Không thực hiện application implementation, deploy, publish, provider call hoặc database operation.

## Bằng chứng repo hiện tại

- Repository Intelligence Gate: READY ở đầu lượt; CodeGraph/CocoIndex healthy/current, CodeGraph được query trước CocoIndex. Kết luận quan trọng kiểm lại bằng source.
- AI Builder đã tích hợp nội dung v2: catalog version `ai-builder-content-v2`; 14 node, 42 bài trong builderPilot. Approval v2 tồn tại, nhưng user mới yêu cầu chỉ nghiên cứu; không dùng approval đó để chỉnh code.
- Published source là `content/original/ai-builder/pilot.ts`; design v2 cũ là bản lưu. Starter model vẫn cố ý chưa hoàn thiện; các tests hiện hành mô tả contract, không được nói chức năng đã được sửa chỉ vì đã có bài học.
- Map hiện chỉ có map, hai tool buttons và 5 tabs; self-check nằm trong state phiên trang. Research không thay persisted progress hoặc nhận điểm/certification.
- Backend repo dùng Firebase Functions/Admin và Node 22 theo functions/package.json; R3 chỉ là đề xuất lab giáo dục riêng, không reuse production resources.
- Commit workspace tại thời điểm lập báo cáo: `d72dfb0605416752da8590206e33a932a673e9c0`; worktree có nhiều WIP của các task khác. Baseline AI Builder hashes nằm trong matrix.json để người triển khai đọc lại, không để reset những thay đổi mới hơn.

## Các vòng đọc–review–sửa–kiểm

### Vòng 1 · Kiểm nguồn và giá trị học

Kết quả ban đầu: không chấp nhận nhập nguyên repo vào giáo trình. Ghi 18 import cautions trong findings.json: skills precedence/permission semantics; JSON parser/audit; warning-allow; runner/scanner missing; notification side effect; plugin registration/provenance; health/smoke; CLI envelope/bypass; metrics/self-report; translation/model/time claims; setup permissions và slide provenance.

Sửa trong đề xuất: original Mini Helpdesk tasks, nguồn official theo claim, không copy setup/bundle/question bank; node mapping giữ 14, phần sâu tùy chọn. Các finding được `ADDRESSED_IN_RESEARCH_PLAN`, không nói upstream đã được vá.

### Vòng 2 · Review nội dung, luồng và khả năng triển khai

Các điểm phát hiện và sửa:

| ID | Vấn đề bản nháp | Sửa / kiểm lại |
| --- | --- | --- |
| D01 | Một số nguồn có line end ngoài chiều dài file | Assertions path/line phát hiện; sửa 130/54/9 theo source thật; validator kiểm toàn bộ references |
| D02 | Dễ đọc coverage thành đã đọc từng dòng mọi file | Tách FULL_SOURCE, targeted/structured, translation sample, inventory và binary; hash không được tính full reading |
| D03 | “Học trước” có thể bị import đè map parents | Lưu existing_graph_parents riêng; prerequisite_semantics ghi chỉ gợi ý bài, không khóa node/đổi graph |
| D04 | Rubric quá chung, negative cases chưa đủ falsifiable | Thêm 57 input→expected contracts cho 19 lab, đối chiếu model/test contract hiện tại |
| D05 | Bài giấy có thể bị tính như đã chạy agent | Thêm offline_variant_limit và NOT_RUN cho phần observation; không làm giả provider evidence |
| D06 | Thiếu hands-on headless/JSON riêng | Thêm A05; 19 lab tổng cộng, 25 nguồn gồm official Claude headless |
| D07 | Có thể gọi cả phần lab là bilingual đầy đủ | Nêu rõ titles/concept drafts VI/EN; steps hiện VI, bản EN đầy đủ là acceptance R1 |
| D08 | Backend/DB chỉ còn lời hứa production | Thêm R3 capstone tách scope với 8 work packages, UI→Auth→API→transaction→DB/readback, concurrency/migration/restore |
| D09 | Bài build mô tả như hàm starter đã sửa | Đổi thành “đã có bài sửa”; đọc source/tests, không chạy hay thay starter |
| D10 | README trỏ review/validation khi file chưa được tạo | Lượt validation đầu 23/24, giữ failure này; tạo review và output rồi chạy lại toàn bộ |
| D11 | Extract ảnh PDF SDK bị lỗi màu | Không dùng ảnh lỗi làm evidence; native render 15 trang và đọc; xác định watermark NotebookLM |

### Vòng 3 · Đọc lại gói hoàn chỉnh và kiểm liên kết

Quyết định cuối dùng validation.json và final-review.json của candidate đã lưu; không dùng kết quả lượt đầu. Kiểm yêu cầu mới, nguồn pinned, node/lab/source links, prerequisites, optional tracks, nội dung VI/EN draft, expected/negative/recovery/transfer, HTML anchors trong Markdown, CSV/JSON parity, capstone scope, và giới hạn evidence.

Đây là các lượt review tuần tự của cùng root agent. Không có subagent, independent human reviewer, learner pilot hay external certification; không gọi self-review là audit độc lập. Cần reviewer/người học thật trong triển khai R1/R2 trước khi công bố claim về hiệu quả học.

## Quality gates cho scope nghiên cứu

| Gate | Kết quả / phạm vi |
| --- | --- |
| Repository intelligence | PASSED tại discovery, source conclusions verified; publication refresh có receipt riêng nếu thực hiện |
| Compilation/unit/integration của ứng dụng | NOT_APPLICABLE: không đổi app/source/test/runtime; không re-run suite rộng của task khác |
| Static/data/document analysis | Theo validation.json; IDs/refs/hash/bounds/parity/link/contract checks |
| Architecture/API compatibility | PASSED cho plan: R1/R2 không backend/schema/public API; R3 tách scope, không implement |
| Language/platform quality profiles | Internal research/data; product-content constraints dùng để review proposed copy và acceptance sau này |
| Public SEO/motion/visual UI changes | NOT_APPLICABLE: tài liệu nội bộ, không public route hoặc motion change |
| Product Language Gate của app | NOT_APPLICABLE cho thay đổi hiện tại; chưa có UI strings được đưa vào app. Gate triển khai future NOT_RUN, không dùng Markdown thay drawer evidence |
| Security/privacy/provenance | PASSED trong scope: không chạy upstream code, không secrets/production data, không notification; setup side effects và MIT/provenance được ghi rõ |
| Database migration/restore | NOT_APPLICABLE hiện tại; capstone drill là proposal NOT_RUN |
| API/observability impact | PASSED plan boundary; không live integration, metrics hoặc logs mới trong app |
| Diff/self-review/final review | Theo final-review.json và runtime receipt mới nhất, chỉ gói research |
| Provider/runtime tool labs | NOT_RUN: 19 specs chưa chạy; không sử dụng test v2 cũ để lấy pass |
| Desktop/mobile/keyboard/screen reader/physical device | NOT_RUN: không UI implementation; matrix acceptance ghi rõ cho R1/R2 |

## Product language trong kế hoạch

| Principle | Ràng buộc đã review trong draft/plan; chưa phải UI pass |
| --- | --- |
| Purpose | Mỗi node có một objective và artifact, không tăng command inventory cho đẹp |
| Agency | 13/14 và tool labs tùy chọn; không khóa đường học hoặc ép account |
| Responsibility | Quyền/cost/unknown/local–production và NOT_RUN nói rõ; không cert/mastery giả |
| Familiarity | Dùng phiếu hỗ trợ, quán ăn, bàn giao; định nghĩa jargon ở lúc dùng |
| Flexibility | VI/EN concept drafts, offline variant có giới hạn; responsive/input checks được liệt kê để thực hiện sau |
| Simplicity | Giữ map/tabs; replace/extend bài hiện có, detail trong bài/lab docs |
| Craft | Source links, version boundaries, expected/error/recovery/transfer; full EN lab/UI wrapping còn phải kiểm |
| Delight | Học qua việc nhỏ và hồi phục rõ; không gamification/điểm số gây hiểu nhầm |

Platform: cross-platform web + local terminal, giữ identity Feedcode/DSA. Không Apple-platform change, không claim HIG compliance. Product UI in-context evidence và đủ 8 principles phải được làm lại trong drawer thật khi R1 triển khai.

## Kết luận bàn giao

Research package có thể dùng để review scope và soạn delta plan triển khai. R1/R2/R3 **chưa được thực hiện hoặc tự duyệt** trong lượt này. Không kết luận ứng dụng hay hệ thống production đã sẵn sàng từ việc tài liệu pass.

Acceptance 5 mục và gate evidence được ghi vào ledger riêng; xem `.ai-agent-kit/runtime/reports/AI-BUILDER-CLAUDE-HOWTO-RESEARCH-v1.txt` của bản cuối. Production readiness của task nghiên cứu là NOT_APPLICABLE; ứng dụng không được chứng nhận ready từ report này. Đây không phải finding mới về production đang chạy.

Token usage: Unavailable. Actual billed cost/API-equivalent cost: Unavailable. Không gọi provider AI tính phí cho bài lab. Memory candidates: None; không cập nhật memory.
