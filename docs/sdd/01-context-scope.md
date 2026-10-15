# Bối cảnh và phạm vi

Feedcode là tên hiển thị; `satsuniccode` vẫn là định danh kỹ thuật Firebase/npm. Đây là SDD mô tả **working tree hiện tại**, không chỉ HEAD. Phạm vi gồm web học tập, roadmap/DSA, AI Builder, project/lab, cộng đồng/công ty/lương, learner profile/progress, Studio nội dung và quản trị, Firebase và module runner/AI.

### Cách đọc bằng chứng

- **SOURCE_VERIFIED**: có source/config và đường gọi được kiểm tra; không có nghĩa đã deploy.
- **DORMANT / IMPLEMENTATION_IN_PROGRESS**: module hoặc callable source đã có nhưng registration/composition/qualification còn chặn kích hoạt.
- **CONFIGURED**: khai báo trong repo; trạng thái cloud thực tế **NOT_VERIFIED**.
- **PROPOSED**: khuyến nghị để vận hành; chưa là cam kết hay hạ tầng hiện hữu.

Người dùng: khách đọc nội dung công khai; learner quản lý dữ liệu của mình; tác giả/reviewer/publisher biên tập; scoped staff quản trị project, hỗ trợ, interview và access. Firebase Auth cung cấp danh tính, không thay thế quyền nghiệp vụ.

### Ranh giới

Không sửa application/config, không deploy, không đọc secret hay dữ liệu người dùng. SDD không tự phê duyệt kích hoạt runner, Gemini, Rules, IAM hoặc dịch vụ trả phí. Các thay đổi ứng dụng trong tương lai cần impact plan và approval riêng.

### Giới hạn khảo sát

Repo đang dirty và có WIP đồng thời. Mốc commit và hash từng source nằm trong evidence/source-manifest.json. Index ban đầu stale, đã thử refresh; kết luận trọng yếu kiểm tra lại source. Cloud IAM, billing, region Firestore/Storage, backup, TTL, alert, domain/DNS và active feature flags chưa được đọc trực tiếp. Không gọi kiến trúc cloud dưới đây là deployed inventory.

Tài liệu `docs/architecture.md` cũ nói chỉ có emulator; `apps/web/src/firebase.ts` hiện có nhánh production. Khi mâu thuẫn, source được ưu tiên. Các báo cáo QA cũ là lịch sử, không được tính thành lần chạy mới.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
