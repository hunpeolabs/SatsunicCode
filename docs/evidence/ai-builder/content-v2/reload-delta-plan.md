# AI Builder — bổ sung phạm vi sửa tải lại

Hiện trạng đã kiểm chứng: Chromium/Firefox phục hồi sau khi chunk AI Builder không tải được. WebKit giữ cache của modulepreload lỗi và nút tải lại vẫn hiện fallback. Tái hiện cả khi abort mạng và HTTP503 thật/no-store. Nội dung 14 chặng mở bình thường trên ba engine; lỗi ở luồng phục hồi tải file.

Nguồn chính thức: https://bugs.webkit.org/show_bug.cgi?id=270357. Không khẳng định bản Safari trên máy người dùng đã có bản vá.

Delta đề xuất: chỉ sửa fallback tải AI Builder trong apps/web/src/features/Projects.tsx và tests/e2e/ai-builder.spec.ts. Không đụng ProjectWorkPanel/OwnProject, dự án cũ, dữ liệu, Firebase/auth, global UI, DSA hay cấu hình build. Phối hợp owner Projects.tsx trước khi ghi file.

Cách xử lý đầu tiên để kiểm chứng: bỏ link modulepreload liên quan đã lỗi trước khi tải lại; nếu WebKit vẫn giữ lỗi, dùng cách retry chunk có URL mới trong phạm vi loader của AI Builder. Không retry vòng lặp, không tự tải lại vô hạn; giữ lựa chọn của người dùng. Chỉ chọn phương án sau khi prototype local chứng minh phục hồi được. Không thay đổi build/dependency hoặc bỏ assertion phục hồi để lấy màu xanh.

Kiểm tra: giả lập chunk lỗi → vẫn thấy dự án cũ/fallback → khôi phục dịch vụ → bấm tải lại → map trở lại, giữ query; VI/EN,320/1280px, ba engine. Chặn mọi HTTP ngoài localhost; ghi riêng các yêu cầu helper Google do Firebase SDK thử nhưng đã bị chặn. Không gọi provider, ghi DB hay deploy.

Rủi ro thấp: hành vi phục hồi và tài nguyên preload trong riêng AI Builder; cần bảo đảm không ảnh hưởng loader khác và không mất query. Rollback chỉ phần diff fallback và test của delta; không reset WIP.

Phê duyệt cần có vì plan AI-BUILDER-CONTENT-v2 đã loại Projects.tsx khỏi phạm vi sửa. Nội dung/lab v2 đã tích hợp; gate bàn giao còn chờ luồng phục hồi và lượt review mới.
