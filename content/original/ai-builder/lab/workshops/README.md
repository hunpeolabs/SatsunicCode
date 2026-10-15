# Workshops · Học bằng việc làm / Learn by doing

Chạy lệnh từ thư mục `mini-helpdesk`, dùng Node **22.22.2**. Không cần cài thư viện, tài khoản AI hay khóa API cho các test local. Bộ mẫu không gửi dữ liệu ra ngoài.

Run commands from `mini-helpdesk` with Node **22.22.2**. Local tests need no packages, AI account or API key and make no external requests.

```sh
node --test workshops/tests/*.test.mjs
node --test capstone/tests/*.test.mjs
```

L01–L14 mở rộng từng chặng. Dùng dữ liệu thật của bài trong `scenarios.json`, không chỉ đọc đáp án. Tạo `Lxx-evidence.md`: dự đoán trước, làm thử, ghi kết quả quan sát, bản mã, lệnh, phần chưa thử và câu trả lời cho ca mới. `fixtures.json` chứa tiêu chí đối chiếu; đây là tự học, chưa có người chấm.

L01–L14 extend the stages. Use `scenarios.json` and create `Lxx-evidence.md`: prediction first, actual observation, revision, command, untested work and a transfer-case answer. `fixtures.json` contains comparison criteria; these are self-study exercises, not graded credentials.

## A01 · Skill

Claude: gói mẫu có `bundle/skills/bounded-review/SKILL.md`. Codex: mẫu dự án ở `codex/.agents/skills/bounded-review/SKILL.md`. Để quan sát thật, tạo dự án lab riêng có bản sao `model.mjs` và test, rồi chép **một** skill vào đường dẫn dự án theo tài liệu client đang dùng. Không chép vào HOME hoặc repo công việc. Đọc mô tả trước, gọi skill thủ công, thử sáu yêu cầu trong `tests/skills.test.mjs`. Ghi bản client, cách gọi, file đã nạp và kết quả. Test chọn route ở đây là quy tắc mẫu xác định sẵn, không chứng minh model tự chọn skill đúng.

Claude's sample is `bundle/skills/bounded-review/SKILL.md`; Codex's project sample is `codex/.agents/skills/bounded-review/SKILL.md`. For real observation, create a separate project containing a copy of `model.mjs` and its tests, and copy **one** skill into that client's documented project path. Read the description, invoke manually, then try the six routing cases. Record client version, invocation, loaded file and output. The deterministic router does not prove model skill selection. Configure effective read-only permissions separately; frontmatter is not a sandbox.

## A02 · Hook

`hooks.mjs` nhận JSON qua stdin, chỉ so hai lệnh vô hại, **không chạy** lệnh trong payload. `bundle/hooks/pretool.mjs` là adapter Claude PreToolUse. Dữ liệu lỗi trả exit 2 và không báo đạt. Test quá giờ/crash là lỗi tiến trình mô phỏng; cần quan sát riêng cách client xử lý lỗi. Không dùng adapter Claude làm cấu hình Codex.

`hooks.mjs` parses stdin and compares two harmless command strings; it **never executes** the payload. `bundle/hooks/pretool.mjs` implements the Claude PreToolUse contract. Invalid input exits 2 without a pass. Timeout/crash fixtures simulate process failure; native client handling must be observed separately. The Claude adapter is not a Codex configuration.

Đọc [Claude hooks](https://code.claude.com/docs/en/hooks) hoặc [Codex hooks](https://learn.chatgpt.com/docs/hooks) trước khi đăng ký trong dự án lab. Ghi event, đường dẫn, phiên bản, expected/observed và cách gỡ cấu hình. Không tự thêm `bypassPermissions` khi bị từ chối.

Read the current linked client documentation before project-local registration. Record event, path, version, expected/observed behavior and cleanup. A deny must not be “fixed” by bypassing permissions.

Với Codex, mở `/hooks`, đọc rồi duyệt riêng hook lab trước khi thử. `enabled` chưa có nghĩa là hook đã chạy: hook chưa được trust có thể bị bỏ qua trong lượt CLI. Kiểm bằng cả lần gọi quan sát được và lệnh vô hại bị chặn; không dùng cờ bypass. Lỗi hoặc quá giờ của hook cũng chưa chắc chặn tool, nên quyền sandbox vẫn cần bật.

In Codex, open `/hooks`, review and trust only the lab hook before testing. `enabled` does not prove invocation: an untrusted hook may be skipped in a CLI run. Verify both an observed invocation and a harmless denied command; do not bypass trust. Hook errors or timeouts may let the tool continue, so keep the sandbox enabled.

## A03 · MCP

Server `mcp.mjs` dùng JSON-RPC stdio, phiên bản giao thức **2025-06-18**, một tool chỉ đọc dữ liệu giả. Test tạo tiến trình con thật, khởi tạo, discovery, gọi tool, kiểm lỗi và đóng tiến trình. `silent-peer.mjs` là fixture mất phản hồi. Server không có tool shell, filesystem hoặc network. stdout chỉ dành cho JSON-RPC. Đây là ví dụ nhỏ để học giao thức, không thay SDK cho hệ thống lớn.

`mcp.mjs` is a bounded JSON-RPC stdio example pinned to protocol **2025-06-18**, with one read-only synthetic tool. Tests launch an actual child, initialize, discover, call and close it. `silent-peer.mjs` simulates an unresponsive transport. There are no shell, filesystem or network tools. Only JSON-RPC goes to stdout. This small protocol example is not a general SDK replacement.

Nếu nối client thật, dùng `node` và đường dẫn tuyệt đối tới `workshops/mcp.mjs` làm command/args trong cấu hình dự án theo docs client. Kiểm đường dẫn, giao thức tương thích và quyền tool trước; không cần token. Hành vi client thật còn NOT_RUN cho đến khi bạn thử và ghi lại.

For native-client observation, use `node` plus the absolute path to `workshops/mcp.mjs` as command/args in the client's documented project configuration. Verify protocol compatibility and tool access first. No token is needed. Native behavior remains NOT_RUN until observed.

## A04 · Gói quy trình / Workflow bundle

Claude bundle có manifest `.claude-plugin/plugin.json`, đăng ký `hooks/hooks.json`, script trong bundle và skill ở đường dẫn mặc định. Trong lab riêng, kiểm docs phiên bản hiện tại rồi dùng chế độ nạp plugin local của client; gọi skill, thử `node --version`, ghi observation, tắt gói và thử lại. Không cài vào dự án đang làm. Bộ test kiểm đủ file và cấu hình; việc client thực sự nạp plugin phải quan sát riêng.

The self-contained Claude bundle has a manifest, default hook registration, local hook script and skill. In an isolated lab, check the client's current local-plugin loading instructions, invoke the skill and try `node --version`; record the result, disable the bundle and repeat. Do not install it in a working project. The harness validates registration files; native loading remains a separate observation.

Codex dùng skill dự án A01 và cấu hình hook theo docs riêng. Không dùng manifest Claude cho Codex. Mục tiêu là đóng gói quy trình đã kiểm, không thêm plugin chỉ để đủ tính năng. Khi gỡ, chỉ xóa bản sao cấu hình lab bạn vừa tạo; giữ skill khác.

For Codex, use the A01 project skill and its own documented hook configuration. Do not reuse the Claude manifest. Remove only the lab configuration you created and preserve other skills. The learning goal is a verified reusable workflow, not unnecessary plugin complexity.

## A05 · CLI

`contracts.mjs` kiểm riêng exit/timeout, envelope và nội dung review. Claude fixture dùng `structured_output`; Codex fixture lấy agent-message cuối trong JSONL, yêu cầu turn completed. Không xem JSON hợp lệ là báo cáo đúng. Bằng chứng cần khớp revision và hash artifact. Chuỗi evidence chỉ là chỉ mục; người nhận vẫn cần mở artifact đó để kiểm thật.

`contracts.mjs` separates execution status, envelope and review semantics. Claude fixtures use `structured_output`; Codex fixtures select the final agent message from JSONL and require a completed turn. Valid JSON alone is insufficient. Revision and artifact hash must match; evidence strings are references that still need actual readback.

Nếu tự chạy client thật, dùng file giả, quyền chỉ đọc, timeout và giới hạn lượt theo docs phiên bản của bạn. Không gửi log riêng tư, không bật CI thật, không dùng chế độ bỏ qua quyền. Ghi rõ chi phí/lượt dùng theo tài khoản; bộ này chưa thực hiện request trả phí.

For real-client runs, use synthetic files, read-only permissions and version-appropriate timeout/turn limits. Keep private logs out, do not enable live CI and do not bypass permissions. Usage costs depend on your account; this kit makes no paid requests.

## Nguồn / Attribution

Bài học do Feedcode biên soạn riêng, tham khảo và phản biện [claude-howto](https://github.com/luongnv89/claude-howto/tree/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a) của luongnv89 (MIT), đối chiếu tài liệu chính thức trong từng bài. Không chép scripts hay tuyên bố tác giả của repo là Anthropic. Không cấp chứng chỉ của nhà cung cấp.

Original Feedcode lessons critically adapt ideas from the pinned MIT community guide, checked against official sources linked in each workshop. Upstream scripts are not imported; the community author is not represented as Anthropic. No provider certification is awarded.

## Từ cần biết / Small glossary

- **Revision/hash**: bản mã và dấu nhận diện để so đúng file. / A version and fingerprint used to identify the checked files.
- **Idempotency/request key**: gửi lại cùng việc mà không tạo thêm kết quả. / Retrying the same operation without creating another result.
- **Readback**: đọc kết quả đã lưu để đối chiếu. / Reading the stored result back for comparison.
- **Dry-run**: xem sẽ đổi gì trước khi cho phép ghi. / Previewing intended changes before allowing writes.
- **Envelope**: lớp bọc kết quả CLI; chưa phải nội dung review. / The CLI result wrapper, separate from the review content.
- **Unknown**: chưa đủ bằng chứng để biết đã thành công hay chưa. / Insufficient evidence to know whether the operation completed.

Server trả phiên bản giao thức nó hỗ trợ khi client đề xuất bản khác; client phải dừng nếu không tương thích. Test dùng một phiên bản tương lai giả để kiểm bước thương lượng, không khẳng định hỗ trợ client tương lai. / The server responds with its supported protocol when a client proposes another version. An incompatible client must disconnect. The future-version fixture tests negotiation, not future-client support. See [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle).
