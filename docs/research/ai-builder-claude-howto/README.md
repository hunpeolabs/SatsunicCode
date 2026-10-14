# AI Builder · Nghiên cứu claude-howto

**Đề xuất:** nâng chất lượng bài trong 14 chặng đang có; thêm thực hành có ca sai và bằng chứng; giữ map sạch, dự án cũ và nhánh 13/14 tùy chọn. Chưa chỉnh code, chưa deploy.

Nguồn được ghim tại [commit 065ab373](https://github.com/luongnv89/claude-howto/tree/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a), ngày commit 2026-10-11. Đối chiếu tài liệu chính thức ngày 2026-10-13. Repo cộng đồng có nhiều mẫu hữu ích nhưng không nên nhập nguyên vào giáo trình: có cấu hình tự mâu thuẫn, hook báo cảnh báo nhưng vẫn cho qua, plugin thiếu registration và ví dụ parser CLI chưa đúng envelope.

## Đọc theo nhu cầu

| Tài liệu | Dùng để làm gì |
| --- | --- |
| [Đọc và nhận xét từng phần](section-review.md) | 10 module, quiz/progress, scripts/CI, bản dịch và slides; phần nên giữ, sửa, bỏ hoặc để tra cứu |
| [Ma trận 14 chặng](learning-matrix.md) | 28 ý biên tập, khoảng trống so với v2, mục tiêu, ví dụ, bản nháp VI/EN, bài thực hành và nguồn |
| [19 đặc tả thực hành](lab-specs.md) | 57 tình huống đầu vào–kết quả, fixture cần viết, bước làm, bài nộp, rubric, gợi ý, recovery và bài tự làm tiếp |
| [Kế hoạch tích hợp](integration-plan.md) | Ba đợt, tác động UI/biz/backend/DB, compatibility Claude/Codex và kiểm tra trước bàn giao |
| [18 điểm cần kiểm trước khi nhập nội dung](findings.md) | Bằng chứng path/line, mức rủi ro với curriculum và cách xử lý |
| [25 nguồn chính thức](sources.md) | Claim đã kiểm, ngày kiểm, phạm vi chưa chứng minh |
| [Matrix JSON](matrix.json) / [CSV](matrix.csv) | Dùng làm backlog/traceability khi triển khai; chưa phải data được import vào app |
| [Capstone CSV](capstone-matrix.csv) | 8 gói công việc backend/DB cho đợt R3 riêng |
| [Section map CSV](section-map.csv) / [coverage JSON](coverage.json) | Liên kết section/file đến commit bất biến và độ sâu đọc thực tế |
| [Review và bàn giao](review.md) / [validation](validation.json) | Các lượt review, sửa tài liệu, checks và giới hạn evidence |

## Năm nâng cấp đáng làm trước

1. **Rule được đọc thế nào:** người học dự đoán rồi quan sát, thay vì chép CLAUDE/AGENTS mẫu.
2. **Review có phản biện:** finding phải tái hiện được, gắn đúng bản; test chưa chạy phải nói rõ.
3. **Test bộ chặn:** cảnh báo khác chặn, scanner vắng khác đạt, hook hỏng cần trạng thái rõ.
4. **CLI có kiểm chứng:** phân biệt envelope, schema, execution status và kết quả thật.
5. **Quyết định phát hành:** nối bằng chứng với revision, environment và đường quay lại; HTTP 200 chưa đủ.

Mỗi bài đi theo một vòng ngắn: xem mẫu → dự đoán → làm → so kết quả → sửa → thử tình huống mới. Người học cần chứng minh mình làm được; việc đã cài một tính năng không được gọi là mastery. Cách thiết kế này tham khảo [CMU về căn chỉnh mục tiêu, hoạt động và đánh giá](https://www.cmu.edu/teaching/assessment/basics/alignment.html); chưa có nghiên cứu người học xác nhận hiệu quả curriculum này.

## Triển khai theo ba đợt

| Đợt | Kết quả | Ranh giới |
| --- | --- | --- |
| R1 | Biên tập bài hiện có và mở rộng lab v2 | Không đổi map, backend, DB hoặc tiến độ lưu trên cloud |
| R2 | 5 bài tùy chọn: skill, hook, MCP, plugin, headless | Chạy trong môi trường lab riêng; version/config/negative/cleanup có evidence |
| R3 | Capstone auth → API → transaction → DB → UI | Kế hoạch riêng, synthetic/emulator; migration/restore/concurrency thực chất; chưa nằm trong 19 lab |

19 bài mới hiện là **đặc tả chưa chạy**: 14 bài mở rộng và 5 bài tool tùy chọn. Không dùng kết quả lab v2 cũ làm bằng chứng cho bài mới. R3 giải quyết khoảng trống backend/DB; local/emulator vẫn không chứng minh release production.

## Phạm vi đã đọc

Kiểm kê 669 file tại commit đã ghim. Rà cấu trúc toàn bộ 10 README chính và đọc sâu các phần ảnh hưởng curriculum; đọc/kiểm tĩnh mẫu liên quan. Đã đọc text 18 trang Coding with AI và render đọc 15 trang Agent SDK. Bản SDK có watermark NotebookLM, không được xem là slide workshop Anthropic gốc.

Bản dịch VI lấy mẫu memory/skills/plugins; ja/uk/zh, nhiều tài nguyên build và assets chỉ kiểm kê. Không tuyên bố đọc từng dòng mọi file. Chi tiết độ sâu và hash nằm trong coverage.json; section-map.csv là bản đồ cấu trúc, không tự chứng minh từng section đã được xác minh runtime.

Tài liệu kỹ thuật đối chiếu với Claude/Codex chính thức; code của repo ngoài không được chạy. Không tải plugin/skill vào workspace, sửa global config, gửi thông báo, đọc dữ liệu production hoặc cập nhật memory.

## Bàn giao

Research review chỉ đánh giá bộ tài liệu này. UI desktop/mobile, accessibility trong drawer thật, bilingual lab đầy đủ, tool/provider runtime và backend/DB capstone cần kiểm ở đợt triển khai; hôm nay chưa chạy. Người triển khai đọc lại source/ownership hiện tại trước khi sửa vì workspace có các chat khác cùng làm.

Token usage và chi phí thực tế: **Unavailable** từ adapter; không suy ra bằng 0. Memory candidates: **None**.
