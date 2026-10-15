# AI Builder · Kết quả kiểm chứng

**Phần sửa bài học đã kiểm ở local. Toàn bộ yêu cầu còn BLOCKED; production chưa đủ bằng chứng để release. Chưa deploy.**

Đã chạy Codex0.155.0 thật, dùng model `gpt-6-astra`. Đã sửa hướng dẫn skill, lỗi tìm kiếm, gửi nhầm tài khoản qua hai tab, khóa form sau khi lưu, thông báo sau receipt, race đăng nhập, backup lệch metadata và kiểm duyệt release lỗi. Ca Firefox tự retry rồi nhận429 cũng đã được tái hiện: DB có một phiếu nhưng UI báo sai; bản sửa giữ mã cũ và kiểm tra receipt.

- Node22.22.2: **15/15 unit**, **35/35 workshop**, **30/30 capstone**, **20/20 reference**, restore drill đạt.
- Starter vẫn có **4 ca đạt, 16 ca lỗi cố ý** để người học sửa.
- Browser: **61 ca đạt, 2 ca bỏ qua có chủ đích**, trên Chromium/Firefox/WebKit, tiếng Việt/Anh, desktop/mobile. Hai ca bỏ qua dành cho hành vi retry riêng của Firefox.
- Git: rollback đúng phần agent sửa, giữ ghi chú người dùng, file WIP và staged baseline; không tạo commit.
- ZIP cuối: 62 file, source parity và byte phục vụ trên preview khớp. SHA256: `f70fb54b25eaa0f556ffc66642632e6bfbe7d16245df2d4a73b17ad0a499f5f6`.
- Giữ nguyên source roadmap, catalog và Projects. Những thay đổi của chat khác được giữ nguyên.

Còn thiếu:

1. Claude Code2.1.81 chưa đăng nhập; request thật trả lỗi xác thực. Chưa có bằng chứng Claude chạy bài.
2. Hook Codex lab còn `untrusted`. Đã xác nhận đăng ký bằng client; chưa kiểm được native allow/deny/crash/timeout sau trust. Người dùng đã nói sẽ duyệt, chưa có bằng chứng bước đó hoàn tất.
3. Script approval yêu cầu chỉ mục READY, trong khi chính sách repo cho phép làm có kiểm soát ở DEGRADED. Script vẫn BLOCKED; không sửa trạng thái để qua gate.
4. Chưa kiểm chứng release toàn Feedcode, provider/Rules/cloud restore/tải production. Capstone là bài mẫu; tài khoản công khai và session local không phải hệ thống production.

Theo [final-implementation-review](/Users/hunpeo97/Desktop/Workspace/Coder/SatsunicCode/.ai/skills-src/final-implementation-review/SKILL.md), “A blocked handoff is not a successful final output.” Review cuối ghi BLOCKED vì còn thiếu bằng chứng bắt buộc, dù các bản sửa trong phạm vi đã qua kiểm tra.

Bằng chứng: [ma trận từng bài](matrix-final.md), [các check](checks-final.json), [review code](code-quality-review.md), [review ngôn ngữ](product-content-review.md), [ZIP/readback](archive-final.json), [browser](regression-isolated-final.json), [hồi quy cũ](legacy-final.json), [diff](source-final.patch), [hash source](owned-source-final.json).

Usage đo được từ 27 lượt CLI: 1.236.520 input tokens, gồm797.568 cached; 11.119 output tokens. Tổng đo được1.247.639 tokens; reasoning đã nằm trong output, không cộng thêm. Các lượt thiếu telemetry và token của chat chính còn Unavailable. Chi phí thực tế Unavailable; đây không phải hóa đơn. Xem [usage.json](usage.json).

Tiến độ ledger dự kiến70%: phần Codex, sửa/kiểm hồi quy và gói bằng chứng đã có; phần Claude/hook còn chặn. Báo cáo runtime ghi kết quả thực tế cuối. Không có memory update; memory candidates: None.
