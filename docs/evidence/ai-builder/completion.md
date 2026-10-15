# AI Builder — bàn giao local

Đã hoàn tất phạm vi được duyệt: chỉ giữ map, bỏ List và toàn bộ About/kinh nghiệm; chọn Claude Code hoặc Codex bằng hai nút thẳng hàng. Nội dung tiếng Việt ngắn, tự nhiên. Chặng 01–04 có 12 bài học gốc song ngữ, bài thực hành, prompt và tự kiểm tra. Chặng 05–14 ghi rõ là đề cương.

Tiến độ: **4/4 tiêu chí, trọng số bằng nhau, 100% đã xác minh** trong runtime ledger.

| Tiêu chí | Kết quả | Bằng chứng |
| --- | --- | --- |
| AI Builder và map tương tác | VERIFIED | 14 chặng, 6 giai đoạn, tìm/lọc/zoom/pan; Tool đổi prompt |
| Nội dung gốc VI/EN 01–04 | VERIFIED | 12 bài, 4 thực hành/template/prompt/self-check, nguồn chính thức |
| Giữ dự án cũ | VERIFIED trong phạm vi source | ProjectDetail/ProjectWorkPanel/OwnProject, domain/store/rules không đổi so baseline; PublicContent do luồng DSA sửa trước QA, không phải AI Builder |
| UI/UX desktop/mobile, VI/EN | VERIFIED trong kiểm tra đã chạy | 40 browser pass, 2 clipboard skip có chủ ý, thêm 33 ca layout sau sửa CSS cuối; 26 unit pass; typecheck, formatter, web build pass |

Kiểm tra Chromium/Firefox/WebKit, VI/EN, 1440/390px, sáng/tối; kiểm tra bổ sung 320px và chữ 200%. Cả 14 chặng được đưa vào vùng nhìn bằng bàn phím, giữ zoom 72%, rồi reset về 60%. Native keyboard WebKit dùng Option-Tab theo mặc định macOS. Sau lượt behavior 40/42, sửa riêng CSS display:flow-root để giữ đúng khung map khi dùng overflow:clip; 33 ca bố cục, gesture, keyboard và chữ phóng to bị ảnh hưởng đã pass trên candidate cuối. Không có kết quả flaky hoặc retry được tính là pass.

Review: **PASSED — vòng 3 mới nhất**, bảy chiều: yêu cầu, bảo mật, chất lượng mã, đường lỗi, xử lý lỗi, đánh giá readiness và trade-off. Vòng 1 BLOCKED vì contrast/bằng chứng chưa đủ; đã sửa contrast, copy cũ, mật độ nội dung và type. Vòng 2 BLOCKED vì focus nhánh map ngoài khung; đã thêm pan focus trong adapter riêng, giữ nguyên hook DSA. Trong verify vòng 2, ba ca WebKit lộ timing fade/native focus/default Tab; đã đợi opacity hoàn tất, sửa focus cleanup và kiểm tra Option-Tab. Sau đó, một ca Firefox cho thấy focus chuột cũng làm map dịch; đã giới hạn auto-pan vào focus bàn phím và kiểm tra map đứng yên khi mouse-down. Vòng 3 kiểm tra lại toàn bộ candidate, không còn finding mở trong phạm vi đã thực thi. Đây là fresh serial review của implementation agent, không phải một reviewer agent riêng.

Dự án cũ được giữ qua exact-tail/hash và unit/domain regression. **Chưa chạy lại E2E nộp bài dự án có đăng nhập**. WebKit ghi nhận hai lỗi Firestore Listen local access-control mỗi ca matrix; các lỗi được ghi riêng, không phải bằng chứng backend/provider đã đạt. Không reset/reseed emulator hay ghi dữ liệu.

Production: **NOT_READY; chưa deploy, commit hoặc push**. Worktree đang DIRTY với WIP từ nhiều luồng; commit nền `d72dfb0605416752da8590206e33a932a673e9c0`. Ledger được tạo sau implementation để ghi bằng chứng, vẫn DISCOVER; không giả lập lịch sử approval/workcell độc lập. Giới hạn khác: index optional DEGRADED; chưa kiểm tra thiết bị thật, VoiceOver/NVDA đầy đủ, provider/Google OAuth thật, crawler/indexing. Các cảnh báo bundle editor/Firebase cũ còn tồn tại.

Còn lại ngoài scope: bài đầy đủ 05–14, sản phẩm Helpdesk chạy được, lưu tiến độ, nhận/chấm bài, backend/provider và triển khai.

Token usage: **Unavailable**. Actual billed cost: **Unavailable**. API-equivalent estimate: **Unavailable**. Memory candidates: **None**.

Chi tiết: [checks](checks.json), [candidate](candidate.json), [preservation](preservation.json), [product review](product-content-review.md), [quality review](quality-review.md), [final review](final-review.json), [browser results](browser-results.json), [final layout results](layout-results.json). Runtime report được render sau khi ghi vòng 3 tại `.ai-agent-kit/runtime/reports/AI-BUILDER-v1.txt`; trạng thái production trong ledger giữ fail-closed.

Tin đồng bộ sang chat khác đã bị bộ duyệt tự động từ chối vì chưa công nhận quyền nhắn đến các chat đó. Không gửi thành công; phần việc local tiếp tục độc lập.
