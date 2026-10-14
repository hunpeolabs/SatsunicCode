# Capstone · Mini Helpdesk có lưu dữ liệu / Persistent Mini Helpdesk

## Chạy bài / Run

Đây là **bài mẫu đã làm**, tách khỏi starter `model.mjs` còn lỗi cố ý. Bạn học bằng cách dự đoán, chạy thử, đọc đường đi của dữ liệu, thay đổi nhỏ trong bản riêng rồi thử ca mới. Mọi tài khoản và dữ liệu đều giả. Không nối Firebase/backend Feedcode, không gọi AI, không deploy.

This is a **worked reference**, separate from the intentionally incomplete starter model. Learn by predicting, executing, tracing data, making small changes in your own copy and testing a new case. Accounts and data are synthetic. No Feedcode/Firebase backend, AI requests or deployment is involved.

Use Node **22.22.2**. SQLite is experimental in this Node release; the runtime prints a warning. The kit is pinned and tested on this runtime, not every Node version. No `npm install` is needed.

```sh
node capstone/server.mjs --faults
```

Mở / Open `http://127.0.0.1:5198`. Mai/Nam có mật khẩu mẫu **lab-only**. `--faults` bật riêng ca mất phản hồi sau khi lưu. Bỏ cờ này để dùng bình thường. Mật khẩu công khai chỉ dùng để học ranh giới quyền; đây không phải hệ thống đăng nhập cho production.

Both sample accounts use **lab-only**. `--faults` enables a deliberate response loss after commit. Omit it for normal use. These public credentials teach authorization boundaries; they are not production authentication.

Server chỉ nghe `127.0.0.1`, chỉ chấp nhận Host/Origin đúng, có cookie HttpOnly/SameSite, phiên hết hạn, giới hạn body và lượt gọi. Dữ liệu nằm trong thư mục tạm được in khi chạy. Dừng bằng Ctrl+C; lần khởi động mới có database mới. Chỉ xóa thư mục riêng này khi đã giữ bài làm cần thiết. Tải lại trang giữ database và cookie, nhưng không giữ mã lần gửi chưa rõ kết quả trong bộ nhớ trình duyệt; kiểm tra trước khi tải lại.

The server binds loopback, validates exact Host/Origin and uses opaque expiring HttpOnly/SameSite sessions with body/rate limits. It prints its own temporary database directory. Ctrl+C stops it; a new launch creates a fresh database. Remove only that owned directory after keeping required work. Reload preserves the database and cookie, but not an unresolved request key held in browser memory; reconcile before reloading.

Nếu cổng bận, dùng `CAPSTONE_PORT=5199 node capstone/server.mjs --faults` trên macOS/Linux, hoặc `$env:CAPSTONE_PORT=5199; node capstone/server.mjs --faults` trong PowerShell. Không tắt server của người khác.

If the port is busy, select your own port as above and do not stop someone else's server.

```sh
node --test capstone/tests/*.test.mjs
node capstone/drills.mjs
```

## Đường đi / Trace

`app.mjs` → HTTP request → session → input validation → owner from session → SQLite transaction → receipt/readback → UI. Không nhận owner từ form tạo phiếu. SQL dùng tham số; unique `(owner,key)` giữ một kết quả cho mỗi lần gửi. Các ca ghi dùng transaction ngắn. Bài migration dùng UPDATE theo tập, tối đa 100 hàng mỗi batch. Backup dùng SQLite VACUUM INTO; restore tạo file mới, không ghi đè database đang chạy.

`app.mjs` → HTTP → session → validation → session-derived owner → transaction → receipt/readback → UI. Ticket creation does not accept an owner from the form. Parameterized SQL and unique `(owner,key)` enforce one result per request. Transactions are short; migrations use a set-based UPDATE capped at 100 rows per batch. Backup uses VACUUM INTO; restore writes a fresh file, never overwriting the active database.

## Tám bài / Eight exercises

Mỗi bài tạo `C01.x-evidence.md` có: dự đoán, phiên bản/command, kết quả thực tế, phần chưa thử, ca áp dụng mới. Không chỉ ghi “test xanh”.

Create `C01.x-evidence.md` for each: prediction, version/command, actual outcome, untested work and transfer case. “Tests are green” alone is insufficient.

| Bài / Exercise | Làm và kiểm / Work and checks | Áp dụng lại / Transfer |
| --- | --- | --- |
| C01.1 · UI → DB | Tạo “Máy in”, tải lại trang, đối chiếu một phiếu. Gửi tiêu đề trống: không thêm hàng, giữ nội dung. / Create a ticket, reload and read it back. Blank title creates no row and keeps input. | Thêm giới hạn 40 ký tự trong bản riêng và cập nhật cả UI/server/ca biên. / Change the limit to 40 in your copy; cover UI/server/boundaries. |
| C01.2 · Quyền / Access | Mai tạo phiếu; Nam gọi thẳng GET theo ID phải nhận 404, không nội dung. Anonymous/phiên giả/hết hạn bị 401. / Direct cross-owner GET returns 404 without content; missing/forged/expired sessions get 401. | Bỏ kiểm quyền trong bản riêng: test phải phát hiện, rồi khôi phục. / Remove authorization in your copy, observe a red test, restore. |
| C01.3 · Gửi lại / Retry | Cùng key và nội dung chuẩn hóa: một hàng, replay. Nội dung khác: 409. Chạy race với bốn connection SQLite. / Same canonical input replays one row; changed content conflicts. Exercise four competing SQLite connections. | Hai tài khoản dùng cùng key có ảnh hưởng nhau không? / Should two accounts sharing a key interfere? |
| C01.4 · Chưa rõ kết quả / Unknown | Nhập tiêu đề → “Thử mất phản hồi” → nội dung còn, nút gửi tạm khóa → kiểm lần gửi trước → một phiếu. / Lose the response, keep input, pause resubmission, reconcile, observe one ticket. | Mất mạng trước commit khác sau commit thế nào? / How does failure before commit differ from failure after commit? |
| C01.5 · Migration | `drills.mjs`: dry-run hai hàng cũ, batch 1, lỗi batch sau rollback, resume, chạy lại không đổi. Đây là nâng version hàng, không phải migration DDL production. / Dry-run, one-row batch, failed-batch rollback, resume and idempotence. This migrates row versions, not production DDL. | Dừng sau batch đầu: chứng minh phần nào đã đổi, phần nào chưa. / Stop after batch one and prove the partial state. |
| C01.6 · Restore | Backup → database mới → so count/checksum → thử quyền Mai/Nam → migration lại không đổi. / Restore to a fresh DB; compare count/checksum/access and rerun migration. | Restore vào file đã có phải từ chối; không xóa file để test xanh. / Existing destination must be rejected; do not delete it to force a pass. |
| C01.7 · Vận hành / Operations | Log chỉ event/result. Tổng gồm ok/error/unknown; mẫu rỗng có errorRate=null. Rate limit hồi phục ở cửa sổ sau; lỗi DB trả 503 và không lộ SQL. / Sanitized events; denominator includes unknown; no samples means null. Rate limit recovers; DB failure gives safe 503. | Viết cảnh báo khi unknown > 0; đừng xem unknown là thành công. / Define an unknown-outcome alert without counting unknown as success. |
| C01.8 · Phát hành local / Local release | Hash source và test; chạy suite, restore drill, smoke UI. Hash cũ hoặc recovery chưa thử phải no-go. `drills.mjs` không tự chứng nhận release; lưu evidence từ lần chạy thật. / Bind source/tests, suite, restore and UI smoke. Stale hash or untested recovery is no-go. Drills do not certify release by themselves. | Thay một file sau test: chứng minh evidence đã cũ; chạy lại đúng phần. / Change a file after testing and show evidence is stale. |

## Tự kiểm tra / Rubric

- Có kết quả quan sát đúng cho cả ca hợp lệ và bị từ chối. / Observe both allowed and denied cases.
- Giải thích được chỗ kiểm quyền và transaction, không chỉ tên hàm. / Explain authorization and transaction boundaries, not just function names.
- Có hash/phiên bản và log đã làm sạch; phần chưa chạy vẫn rõ. / Bind versions/hashes and sanitized logs; keep unexecuted work explicit.
- Làm được một ca mới mà không chép kết luận mẫu. / Solve a transfer case without copying the sample conclusion.

## Giới hạn và hướng tiếp / Limits and next steps

SQLite sync phù hợp dữ liệu nhỏ của bài; không đo tải production. Mỗi tài khoản tối đa 100 phiếu; gửi lại yêu cầu cũ vẫn được. List giới hạn 100 phiếu, đây chưa có phân trang. Phiên nằm trong bộ nhớ, mất khi restart. Không có IdP thật, HTTPS, phân quyền nhiều tổ chức, quota AI trả phí, distributed locking, production alert delivery hay restore cloud. Không có thông báo gửi ra ngoài. Gói này không đủ để deploy nguyên trạng.

Synchronous SQLite suits this small exercise; production load is unmeasured. Each owner can create at most 100 tickets; existing request replays remain allowed. Lists cap at 100 and do not implement pagination. In-memory sessions disappear on restart. Real IdP, HTTPS, multi-tenant roles, paid AI budgets, distributed locking, production alert delivery and cloud restore are not implemented. No external notifications are sent. Do not deploy this kit unchanged.

Để chuyển sang Firebase sau này: session fixture → Auth Emulator; owner query → Rules + backend authorization; transaction/receipt → Firestore transaction; row version → collection backfill theo batch; backup → export/restore trên demo project riêng. Phải chạy lại ca direct API, Rules, concurrency và restore thật; test SQLite không chứng minh Firebase. Phần chuyển đổi này chưa chạy và không thay rules/backend của Feedcode.

A future Firebase exercise maps sessions to Auth Emulator, owner checks to Rules plus backend enforcement, receipts to Firestore transactions, versions to bounded backfills and backup to isolated demo export/restore. Rerun direct API, Rules, concurrency and actual restore checks; SQLite tests are not Firebase evidence. This migration is NOT_RUN and changes no Feedcode backend/rules.

References: [Node SQLite](https://nodejs.org/api/sqlite.html), [Claude best practices](https://code.claude.com/docs/en/best-practices), [Codex non-interactive runs](https://learn.chatgpt.com/docs/non-interactive-mode). These are original exercises, not provider certification.

Metrics use the last up to 1,000 request events in this process, not all-time totals. The alert is a local signal, not a delivered notification. / Số đo tính trên tối đa 1.000 sự kiện gần nhất của tiến trình; cảnh báo chỉ là tín hiệu local, chưa gửi thông báo.

Sau khi phiên hết hạn, đăng nhập lại cùng tài khoản giữ bản nháp. Chọn tài khoản khác sẽ bỏ bản nháp và mã gửi cũ trên trang này; giao diện báo trước khi đổi. Danh sách cũ được xóa trước khi đọc dữ liệu tài khoản mới, kể cả lần đọc bị lỗi. / After expiry, signing back into the same account preserves the draft. Choosing another account clears this page’s draft/request key with a visible warning. The previous ticket list is cleared before the new account’s read, even if that read fails.

Nếu tài khoản đổi ở tab khác, thao tác từ tab cũ bị từ chối trước khi ghi. Đăng nhập lại tài khoản cũ để dùng tiếp bản nháp. Header `x-lab-owner` chỉ đối chiếu tài khoản trang đang hiển thị; quyền ghi vẫn lấy từ session của server.

If another tab changes the account, the stale page's operation is rejected before writing. Sign back into the original account to continue with its draft. The `x-lab-owner` header checks page identity; only the server session determines authorization.

Đã lưu nhưng tải danh sách lỗi: chọn **Tải lại phiếu**, không gửi lại phiếu đã lưu. Khi mở trang, chờ kiểm tra đăng nhập xong rồi đăng nhập; mỗi request có thời hạn 8 giây. Số hàng và checksum backup được đọc từ file backup, không lấy từ database còn đang thay đổi.

After a confirmed save with a failed list refresh, choose **Refresh tickets** instead of resubmitting the saved ticket. Sign-in waits for initial session discovery; each request has an 8-second deadline. Backup count/checksum are read from the produced file, not the changing live database.

Trình duyệt có thể tự gửi lại sau khi mất phản hồi. Nhận `429` hoặc `5xx` chưa chứng minh lần gửi trước chưa lưu; giữ mã cũ và kiểm tra receipt sau khi dịch vụ hoạt động lại.

A browser can retry after a lost response. A final `429` or `5xx` does not prove the earlier attempt did not commit; keep the original key and reconcile when the service is available again.
