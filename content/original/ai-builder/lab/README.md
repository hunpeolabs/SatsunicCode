# Mini Helpdesk — learning starter

Việt: Bộ bài tập có lỗi có chủ ý. Dùng Node 22.12 trở lên, không cần `npm install`. Mọi dữ liệu là giả; thay đổi chỉ trong bộ nhớ và mất khi tải lại. Đây chưa phải app có đăng nhập, database hoặc backend kiểm tra quyền.

English: This starter has deliberate exercise bugs. Use Node 22.12 or newer; no `npm install` needed. Data is synthetic and in memory; reloading clears changes. This is not an app with authentication, a database or server authorization.

From this folder / Chạy trong thư mục này:

```sh
node --version
node server.mjs
```

Open / Mở `http://127.0.0.1:5194`. Keep this terminal open. To stop / Dừng server: Ctrl+C. If the port is occupied / Nếu cổng đang dùng: `LAB_PORT=5195 node server.mjs` (macOS/Linux), then open that port. On Windows PowerShell: `$env:LAB_PORT=5195; node server.mjs`.

Run only the current stage's tests in a second terminal / Mở terminal thứ hai, chạy đúng chặng đang học:

| Stage / Chặng          | Command / Lệnh                       |
| ---------------------- | ------------------------------------ |
| 07                     | `node --test tests/build.test.mjs`   |
| 08                     | `node --test tests/access.test.mjs`  |
| 09                     | `node --test tests/search.test.mjs`  |
| 10                     | `node --test tests/quality.test.mjs` |
| 12                     | `node --test tests/operate.test.mjs` |
| 13                     | `node --test tests/tools.test.mjs`   |
| After all / Sau tất cả | `node --test tests/*.test.mjs`       |

Before solving, some tests must fail. Fix `model.mjs` according to its contracts and the roadmap; do not weaken the tests. Browser refresh loads your edits. Passing tests validates only this local model, not production readiness or real AI-agent reliability.

Ban đầu có test lỗi là đúng. Sửa `model.mjs` theo mô tả và roadmap; không xóa kiểm tra để có màu xanh. Tải lại trình duyệt để dùng mã mới. Test đạt chỉ chứng minh mô hình local này, chưa chứng minh production hay độ tin cậy của AI thật.

The app uses no AI service. If you use Claude Code or Codex to help, your tool/account's usage terms and costs apply. Check permissions before granting access. Keep real customer data and secrets out of this folder.

App không gọi dịch vụ AI. Nếu nhờ Claude Code/Codex giúp làm bài, lượt dùng và chi phí theo công cụ/tài khoản của bạn. Kiểm tra quyền trước khi dùng; không đưa dữ liệu khách hàng thật hay khóa bí mật vào thư mục này.

Before editing, save a copy of `model.mjs` as `model.before.mjs` using your editor. Compare the two files after the change. If you already use Git in your separate lab repository, `git status --short` lists changed files and `git diff` shows tracked edits. Untracked files need to be opened separately. These read-only commands do not commit or publish your work.

Trước khi sửa, dùng editor lưu một bản `model.mjs` thành `model.before.mjs`. So hai file sau khi sửa. Nếu đã dùng Git trong repo lab riêng, `git status --short` liệt kê file thay đổi; `git diff` cho xem phần đổi của file đã được Git theo dõi. File mới chưa được theo dõi cần mở riêng để đọc. Hai lệnh này chỉ xem, không commit hay đưa bài lên mạng.

Field names / Tên trường: `title` = tiêu đề, `owner` = người phụ trách, `status` = trạng thái, `id` = mã phiếu, `requestId` = mã lần gửi. `seed` is the supplied sample data / là dữ liệu mẫu ban đầu. The function contracts are the comments above each function / Mô tả ngay trên mỗi hàm là quy tắc hàm cần đáp ứng.

## Bài tập mở rộng / Workshops and capstone

Mở `workshops/README.md` để làm 19 bài (L01–L14 và A01–A05). Dùng `workshops/scenarios.json`, ghi dự đoán trước khi đối chiếu. Các test workshop chạy độc lập với model starter còn lỗi.

Open `workshops/README.md` for 19 exercises (L01–L14 and A01–A05). Use the supplied scenarios and write predictions before checking expected outcomes. Workshop tests run independently of the incomplete starter.

Sau chặng 06, mở `capstone/README.md` để thử bài mẫu UI → API → SQLite với tám bài về quyền, gửi lại, hồi phục và phát hành local. Capstone dùng **Node 22.22.2**, có database riêng; khác starter chỉ giữ dữ liệu trong bộ nhớ. Đây là ví dụ đã làm để học và thay đổi trong bản riêng, không phải đáp án được giấu trong starter và không phải gói deploy.

After stage 06, open `capstone/README.md` for the worked UI → API → SQLite example and eight access/retry/recovery/release exercises. It uses **Node 22.22.2** and its own database, separate from the in-memory starter. It is explicitly a worked teaching example, not a hidden starter solution or deployment package.
