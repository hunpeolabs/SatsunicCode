# Luồng nghiệp vụ chi tiết

### Đọc nội dung và enrollment

Browser đọc public/current pointer và immutable version. Missing projection không biến preview bundled thành published approval. Enrollment callable kiểm learner + published catalog; transaction tạo enrollment nếu chưa có và set activePlan. requireLearner hiện gọi learnerActor với legacy pilot scope; SDD không mô tả là production flow đã sẵn sàng.

### Editorial publication

Author save → submit → reviewer approve → publisher publish. Handler kiểm grant, track, expected revision, separation và dependency keys ở từng bước. Publish tạo immutable public version, cập nhật public pointer/studioLive, publication history, daily projection, receipt/audit atomically. Chỉnh draft không đổi live. Restore tạo draft để duyệt lại, không sửa lịch sử immutable.

### Project review

Learner nộp work theo published assignment version, HTTPS repository + full commit identity và artifact hashes. Đây là evidence submission, không clone/chạy repository. Assigned reviewer khác learner; rubric từng criterion và required evidence quyết định attainment. Correction append history và supersede/revoke current projection, không ghi đè evidence cũ.

### Community moderation và compensation

Learner gửi contribution; moderator đi transition hợp lệ. Public company/review/aggregate chỉ đổi theo approved transition. Salary raw không đi vào generic management response. Compensation policy có distinct-contributor/cohort/rounding và differencing trong domain/compensation.ts; xem hàm thật trước khi thay threshold. Report upheld nghĩa handled, không tự nghĩa published.

### Support/access/import

Dispatch queue không chứa learner identity rộng. Current assignee/lease hoặc case owner mới đọc case; reassignment vô hiệu người cũ. Access yêu cầu độc lập proposer/decider/target, recent sign-in, scope và ít nhất hai admin theo policy hiện có. Link digest recipient-bound/expiry/single use. Import JSON bounded, dry-run và dependency hash; batch drafts only; resume theo receipts.

### Risk protection

Normal path có thể silent. Khi mode enforced cần assessment envelope, attempt reservation/token replay check/budget trước external assessment; challenge khi policy yêu cầu. Observe không được hiểu là enforce. Attempt/operation/actor/digest phải khớp khi consume; timeout không refund external uncertain cost một cách mù quáng.

### Runner và Ask

Legacy run/submit callable hiện unavailable. Sáu DSA V1 exports hiện có reader, capabilities, run, submit, status và cancel; runtime registration rỗng giữ Run/Submit closed. Execution modules đang được tích hợp; registration hiện rỗng nên intended safe path chưa public active:: bind owner + exact revision/language → reserve quota/money → one dispatch claim → bounded provider boundary → authenticated receipt/outcome/cost → hidden grader → verified Submit projection. Run không award solve; UNKNOWN không redispatch. Ask exported Genkit flow chưa gọi provider; retrieval/history/assessment/quota/model approval là acceptance gates còn thiếu.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
