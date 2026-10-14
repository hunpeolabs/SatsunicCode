# Studio giai đoạn 1

Phạm vi: biên soạn bài học, đề lập trình và roadmap; duyệt, xuất bản, phục hồi; tổng quan và nhật ký. Người học đọc các bản công khai đã lưu. Các mục quản trị cộng đồng, tài chính, AI và vận hành mở rộng thuộc giai đoạn sau; liên kết kiểm duyệt cộng đồng hiện tại được giữ.

## Luồng công việc

```mermaid
flowchart LR
 A[Người soạn: 5 bước] --> B[Lưu nháp]
 B --> C[Gửi duyệt]
 C --> D[Người khác kiểm tra]
 D -->|Yêu cầu sửa có lý do| B
 D --> E[Đã duyệt]
 E --> F[Người có quyền xuất bản]
 F --> G[Bản công khai bất biến]
 G --> H[Người học]
 G -->|Phục hồi| B
```

Người soạn chỉ sửa/phục hồi nội dung mình tạo. Người duyệt và người xuất bản không được là tác giả. Một tài khoản có thể có nhiều vai trò, nhưng vẫn không được tự duyệt hoặc tự xuất bản bài mình. Sửa sau duyệt sẽ bỏ kết quả duyệt. Phục hồi tạo bản nháp mới, không đổi bản công khai. Đường dẫn, hướng học và ngôn ngữ bị khóa sau lần xuất bản đầu.

## UI → backend → DB

```mermaid
sequenceDiagram
 participant UI as Form Studio
 participant API as Callable
 participant TX as Firestore transaction
 participant Public as Trang người học
 UI->>API: command + requestId + expectedRevision
 API->>TX: Đọc quyền hiện tại, phạm vi, vai trò
 TX->>TX: Kiểm tra receipt, revision, giới hạn ghi
 TX->>TX: Kiểm tra schema, trạng thái, nguồn, liên kết
 alt Duyệt
 TX->>TX: So phiên bản liên kết đã xem với phiên bản hiện tại
 TX->>TX: Lưu hash nội dung và liên kết đã duyệt
 else Xuất bản
 TX->>TX: Xác minh hash, quyền sở hữu URL, liên kết bất biến
 TX->>TX: Ghi bản riêng + bản công khai + audit + receipt + bộ đếm ngày
 end
 TX-->>UI: revision và trạng thái đã ghi
 Public->>TX: Chỉ đọc projection công khai
```

Mọi đọc/ghi Studio đi qua callable và kiểm tra grant từ DB. Không dùng custom claim hay việc ẩn nút làm quyền hạn. Transaction đọc trước khi ghi; replay kiểm tra quyền hiện tại rồi trả cùng kết quả; request trùng ID nhưng khác payload bị từ chối. Hai người ghi cùng revision chỉ một người thành công. Form giữ bản đang sửa để so với bản mới; kết quả mạng chưa rõ được thử lại cùng request.

## Dữ liệu

| Collection | Nội dung | Quyền client SDK |
| --- | --- | --- |
| studioAccess | active, roles, tracks, expiresAtMs | Không đọc/ghi |
| studioContent + publications | Nháp, revision, hash duyệt, metadata lịch sử | Không đọc/ghi |
| studioLive | Con trỏ bản công khai theo content ID | Không đọc/ghi |
| studioReceipts / studioRate | Chống ghi lặp, giới hạn 120 lệnh/người/phút | Không đọc/ghi |
| studioAudit | Hành động, thời điểm, revision | Không đọc/ghi |
| studioDaily | Số phiên bản xuất bản theo track và ngày UTC | Không đọc/ghi |
| studioCatalog | Metadata thư viện nguồn, chỉ đọc qua callable | Không đọc/ghi |
| publicStudioContent | Bản đang công khai theo kind/slug/locale | Get; list tối đa 50 |
| publicStudioVersions | Bản công khai bất biến theo ID/revision | Chỉ get |

Schema chung Zod dùng ở form và server. Không có hidden tests, lời giải bí mật hoặc quyền hạn trong payload người soạn. Nội dung hiển thị bằng React text, không thực thi HTML hoặc mã khởi đầu. Đề giai đoạn 1 là nội dung để tự luyện; chưa có runner/chấm bài.

Danh sách phân trang phía server 20 mục, cursor theo tên/ID. Tìm kiếm tiền tố, không quảng cáo là tìm toàn văn. Bộ chọn dùng tên bản công khai, không dùng tên nháp chưa xuất bản. Roadmap tối đa 60 bước, 10 liên kết/bước, 20 nội dung liên kết duy nhất toàn bài; kiểm tra mã trùng, liên kết thiếu và vòng phụ thuộc. Khi duyệt, liên kết được ghim vào phiên bản người duyệt đã xem.

Tổng quan chỉ tổng hợp tối đa 500 nội dung và 500 bộ đếm ngày trong cửa sổ 30 ngày. Vượt giới hạn hiển thị chưa đủ dữ liệu, không giả số 0. Nháp/chờ duyệt/đã duyệt là trạng thái biên tập; đã xuất bản là có bản công khai nên có thể chồng với nháp. Biểu đồ đếm phiên bản xuất bản/ngày UTC, không phải người học hay lượt xem. Nhật ký hiển thị 20 hoạt động gần nhất, không lộ danh tính nhân viên.

## Thư viện hiện có

Script import chỉ metadata: 3 mục có sẵn trong mã và 450 đề tham khảo từ JSON hiện tại. Giữ URL, nguồn và phân biệt đề tham khảo với bài tự biên soạn. Không sao chép đề bên ngoài, không đổi nhãn thành nội dung sở hữu và không đụng tiến độ người học. Metadata hiện tại chỉ đọc; nội dung mới tạo trong Nội dung. Các URL có sẵn được bảo lưu để Studio không chiếm đường dẫn.

## Vận hành và bàn giao

Local: Node >=22.12, Java cho Firestore emulator. `npm run verify:local`; khởi động auth/firestore/functions với project `demo-satsuniccode`; chạy fixture local; chạy `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/studio-import-catalog.mjs --apply-local`; chạy integration với cả FIRESTORE_EMULATOR_HOST và FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099; chạy riêng rules Studio. Script import mặc định dry-run, tự build và kiểm tra nguồn trước/sau, ghi batch 400, đọc lại toàn metadata. Không có đường ghi production trong script.

Production chưa triển khai. Trước activation: review artifact, triển khai indexes/rules/functions/Hosting theo quy trình repo; đăng ký App Check reCAPTCHA Enterprise và cấu hình `VITE_FIREBASE_APPCHECK_SITE_KEY`; xác minh attestation thật; cấu hình `STUDIO_ENABLED=true`; cấp grant tối thiểu qua quy trình quản trị được duyệt (active/roles/tracks/expiry); kiểm tra ba tài khoản riêng trên môi trường đích. Grant không được tự cấp từ client. Fixture email/password chỉ dành cho emulator, file `studio-test.html` không nằm trong output build.

Rollback: tắt STUDIO_ENABLED để dừng callable, giữ dữ liệu nháp/audit/publications và bản công khai; không xóa lịch sử hay tiến độ. Rà soát Functions errors, failed-precondition/aborted/resource-exhausted và studioAudit theo phạm vi quyền; bộ đếm publication tăng cùng transaction. Chưa có cảnh báo provider hoặc dashboard vận hành ngoài hệ thống được cấu hình trong pha này. Dữ liệu lịch sử trước activation không được giả lập thành publication counters.

Giới hạn: bảng tổng quan lớn cần aggregate mở rộng ở giai đoạn sau; nguồn hiện có chỉ quản lý metadata; bài/đề công khai kế thừa SPA và metadata chung của ứng dụng, chưa xác nhận khả năng index/SEO theo bài. Chưa có rich text/media, archive/delete, lịch xuất bản, runner hay quyền sửa bài người khác. Không tuyên bố production-ready từ bằng chứng emulator.

App Check tham chiếu: https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider (đối chiếu 2026-10-10).
