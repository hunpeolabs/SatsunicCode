# AI Builder thực hành trong workspace riêng

Ngày nghiên cứu: 2026-10-14. Plan ID: AI-BUILDER-HANDS-ON-WORKSPACE-v1.
Trạng thái: bản đề xuất sản phẩm và kế hoạch kỹ thuật để review; chưa phê duyệt triển khai phạm vi mới.

AI Builder trở thành nơi ứng viên luyện giao việc, xây dựng, kiểm tra và giải thích sản phẩm với AI. Mỗi node có bài thực hành trong workspace riêng, có project, file, agent, khả năng kiểm tra và bằng chứng đầu ra. Roadmap giúp học có trình tự; workspace giúp làm thật; bài có thời gian giúp luyện phỏng vấn.

Bổ sung nghiên cứu 2026-10-14: [kế hoạch infra cụ thể](ai-builder-workspace-infrastructure-v1.md) và [nguồn doanh nghiệp cùng quality gates](../research/ai-builder-interview-evidence-v1.md). Coverage 14 node không phải chứng nhận hiệu quả học hoặc năng lực tuyển dụng; cần kiểm định executable bank, learner và reviewer trước khi đưa ra claim thương mại.

## Định vị và bằng chứng thị trường

Đối tượng đầu tiên: developer đang chuẩn bị ứng tuyển vai trò cần dùng AI để làm phần mềm. Sản phẩm giúp họ luyện một quy trình hoàn chỉnh, biết phần còn yếu và lưu lại sản phẩm cùng bằng chứng kiểm tra.

CodeSignal đã công bố bài đánh giá và phỏng vấn có AI trong IDE, với mức hỗ trợ cấu hình được, transcript và session replay. Probe mô tả bài có thời gian như thêm tính năng, sửa code và hoàn thiện code có lỗi. Đây là bằng chứng loại hình đánh giá tồn tại, chưa chứng minh quy mô thị trường, mức sẵn sàng trả tiền hoặc mọi nhà tuyển dụng đều có cùng yêu cầu thời gian.

- [CodeSignal AI assisted assessments](https://codesignal.com/blog/introducing-ai-assisted-coding-assessments-interviews/)
- [Probe technical interview platform](https://www.probeinterview.com/)

Nguồn doanh nghiệp được kiểm tra trong lượt bổ sung: [Canva công bố AI-assisted interview](https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews/), [Canva interviewer guide](https://www.canva.dev/blog/engineering/ai-interview-success/), [Anthropic take-home cho phép AI theo ngoại lệ](https://www.anthropic.com/engineering/AI-resistant-technical-evaluations), [OpenAI luật AI tùy vòng](https://openai.com/interview-guide/). Không nguồn nào xác nhận đề Mini Helpdesk hoặc thời gian/production certification của Feedcode. Xem evidence matrix và giới hạn trong tài liệu bổ sung.

Khác biệt đề xuất: cùng một dự án được phát triển xuyên roadmap; lỗi trong bài thực hành liên kết lại bài học; kết quả gắn với phiên bản code, kiểm thử và phần giải thích của người học. Không bán lời hứa đậu phỏng vấn hoặc chứng chỉ được doanh nghiệp công nhận khi chưa có đối tác xác nhận.

## Repository intelligence brief

Commit khảo sát: `6af34c133f01e566d25f0cd0142cc2e4c3eea3df`. Worktree có nhiều WIP ngoài phạm vi, cần kiểm tra lại trước triển khai.

Gate ban đầu DEGRADED do hai index stale; một lần incremental refresh đã thành công, gate kiểm tra lại READY. CodeGraph được query trước CocoIndex sau khi refresh. Kết quả graph xác nhận roadmap render WorkshopPractice; semantic search tìm được review nội dung và giới hạn lab hiện tại. Các kết luận quan trọng dưới đây được kiểm tra trực tiếp trong source; không phải kiểm chứng provider hoặc production.

| Nền hiện tại | Quan sát từ source | Ý nghĩa thiết kế |
| --- | --- | --- |
| `packages/domain/src/ai-builder-catalog.ts` | 14 stage; có lab, artifact, checks, prompt và sources; catalog mang version v3 | Giữ ID và cấu trúc roadmap; bổ sung assignment riêng có phiên bản |
| `apps/web/src/features/AiBuilderRoadmap.tsx` | Tab lab tải bộ thực hành và hướng dẫn chạy trên máy; hiển thị chưa nhận bài hoặc lưu tiến độ | Cần thêm workspace, persistence và assessment thực sự |
| `apps/web/src/features/Practice.tsx` | Editor, draft recovery, tab đề/bài nộp, Run/Submit và trạng thái khả dụng | Tái sử dụng mẫu tương tác và bảo vệ draft; không coi nó là IDE nhiều file |
| `apps/web/src/App.tsx` | Nhận diện code workspace bằng `/practice/:challengeSlug` | Route Builder mới cần layout workspace riêng |
| `functions/src/index.ts` | Assistant export fail closed; các legacy execution callable chưa khả dụng | UI chat hiện có chưa chứng minh agent chạy thật |
| `functions/src/execution/` | DSA đang chuyển sang Vercel; workspace dài hạn cần policy riêng | Không nới policy DSA để chạy project |
| `functions/src/execution/proofs.ts` | Qualification, identity và receipt cho DSA | Có mẫu admission và evidence để tham khảo; chưa phải provider workspace |
| `packages/domain/src/studio-projects.ts`, `functions/src/studio-projects.ts` | Identity theo publication/revision, projectWork và evidence/review | Giữ identity cũ, không gộp dữ liệu Builder vào legacy projectWork một cách mặc định |

Stack hiện tại: React/TypeScript/Vite, Firebase Functions Node 22, Firestore/Storage, npm workspaces, Zod, Vitest và Playwright. Context architecture/ownership của repo còn placeholder; chưa có owner doanh nghiệp được xác minh.

## Luồng sử dụng

1. Chọn node trên roadmap, đọc mục tiêu và xem bài thực hành.
2. Chọn Học có hướng dẫn, Luyện có thời gian hoặc Phỏng vấn thử; xem luật AI và tiêu chí trước khi bắt đầu.
3. Tạo project từ template đã kiểm tra, hoặc tiếp tục project cá nhân trong roadmap.
4. Mở workspace của lần làm bài. File và lịch sử được lưu theo chủ sở hữu; runtime chỉ khởi động khi cần chạy.
5. Đọc đề, giao việc cho agent, xem thay đổi, sửa tay, chạy preview và public checks.
6. Nộp một snapshot bất biến. Grader đánh giá đúng snapshot đó; bản chỉnh sửa sau khi nộp không đổi kết quả cũ.
7. Xem đạt/chưa đạt/chưa kiểm chứng theo từng tiêu chí, trả lời câu hỏi giải thích và nhận bài luyện tiếp theo.

Mỗi node có một assignment riêng, không bắt người học tạo 14 project không liên quan. Một project có thể đi xuyên các node bằng checkpoint. Luyện lại hoặc thi dùng bản fork riêng; mở thẳng node sau có starter checkpoint đã biết để không phụ thuộc bài trước chưa hoàn thành. Kết quả starter checkpoint không được tính là người học tự hoàn thành node trước.

## Nội dung thực hành cho 14 node

Các ID dưới đây giữ đúng catalog hiện tại. Nội dung là đề xuất; tiêu chí và thời gian cần thử nghiệm trước khi phát hành.

| Node | Bài thực hành đề xuất | Đầu ra và cách kiểm tra |
| --- | --- | --- |
| 01 foundations | Chia một yêu cầu thành việc tự làm, việc giao AI và cách kiểm chứng | delegation note; rubric và câu hỏi tình huống |
| 02 idea | Viết yêu cầu Mini Helpdesk, làm rõ người dùng và phạm vi | product brief; kiểm tra tính nhất quán, tiêu chí nghiệm thu |
| 03 setup | Tạo project, đọc cấu trúc, chạy baseline, sửa một lỗi môi trường được cài sẵn | project + setup note; baseline do runner quan sát |
| 04 prompt | Giao một task nhỏ với đủ context, ràng buộc và đầu ra | task brief + patch; so sánh nghiệm thu, giải thích prompt |
| 05 rules | Viết AGENTS.md hoặc CLAUDE.md, thử chỉ dẫn và bàn giao | rule file + handoff; kiểm tra phạm vi và tình huống xung đột |
| 06 design | Hoàn thiện một luồng UI có empty/loading/error/success | UI + ui-check; browser checks và rubric trải nghiệm |
| 07 build | Hoàn thiện luồng tạo và xem ticket trong starter project | patch + public/hidden checks |
| 08 security | Sửa lỗi truy cập dữ liệu giữa hai tài khoản mẫu | patch + access matrix; negative authorization checks |
| 09 review | Tìm và sửa lỗi trong patch AI tạo sẵn | bug note + patch; reproducer và regression checks |
| 10 quality | Bổ sung test cho edge case và tình huống thất bại | test + quality cases; private mutation/behavior checks |
| 11 release | Tạo bản build, hướng dẫn phát hành và rollback, chạy ở môi trường thử | artifact + release note; smoke checks, không gọi đây là production thật |
| 12 operate | Đọc log sự cố mẫu, tái hiện lỗi và sửa | incident note + patch; reproducer và recovery checks |
| 13 tools optional | Viết tool contract và xử lý input/timeout/failure | tool + contract; fixtures cô lập, không cấp connector production |
| 14 team optional | Tiếp tục từ handoff của đồng đội mẫu và giải quyết thay đổi xung đột | integration note + patch; kiểm tra không mất việc trước đó |

Các node đầu không cần agent sửa code: công cụ được giới hạn theo bài. Học delegation hoặc prompt cần người học tự viết và giải thích; agent không tự hoàn thành toàn bộ bài rồi tự đánh dấu người học đạt.

## UI workspace

Giữ phong cách Feedcode nền tối, mint, viền mảnh và mật độ gọn. Đây là đặc tả bố cục, chưa phải mockup đã kiểm chứng.

- Sidebar hẹp: danh sách project, tạo project, node hiện tại và lịch sử lần làm.
- Khu vực chính: tab Agent, Files, Preview và Checks; cho phép xem agent cùng editor hoặc preview trên desktop.
- Agent: chat streaming, task đang thực hiện, file đã đọc/sửa, diff, kết quả lệnh và nguồn tham khảo. Hiển thị sự kiện công cụ có thể kiểm tra, không hiển thị chain-of-thought.
- Editor: cây file, nhiều tab file, chỉnh sửa tay, diff và khôi phục checkpoint.
- Panel đề: mục tiêu, phạm vi, tiêu chí, luật AI và thời gian; đóng/mở được để nhường diện tích.
- Thanh hành động: Chạy, Kiểm tra, Nộp bài, Dừng. Trạng thái lưu và runtime hiển thị ngắn gọn ở cạnh hành động liên quan.
- Mobile: một panel mỗi lần; ưu tiên đọc, chat, xem kết quả và chỉnh sửa nhỏ. Trải nghiệm terminal/editor đầy đủ ưu tiên desktop.

Tạo project chỉ cần tên và template; node và chế độ kế thừa từ nơi bắt đầu. MVP chưa hỗ trợ clone repo bất kỳ, tải zip tùy ý, kết nối tài khoản cloud cá nhân hoặc marketplace tool.

Trạng thái phải phân biệt: đang tạo project; đã tạo nhưng runtime chưa sẵn sàng; đang lưu; lưu thất bại; runtime hết phiên; đang chạy; bị dừng; chờ chấm; grader không khả dụng; snapshot đã chấm nhưng code hiện tại đã đổi. Mất mạng không được làm mất draft hoặc biến thao tác chưa xác nhận thành thành công.

Product Language Gate và bằng chứng VI/EN, keyboard, focus, screen reader, responsive phải hoàn thành khi triển khai UI; tài liệu đề xuất không phải bằng chứng acceptance UI.

## Agent và RAG

Agent có hai hành vi dùng chung nền công cụ: mentor ở chế độ học, coding partner theo luật đề ở chế độ thi. Chế độ học có thể gợi ý từng bước; thi có mức hỗ trợ cố định và ghi nhận rõ. Việc dùng AI đầy đủ là hợp lệ khi đề cho phép; chất lượng năng lực không được suy ra chỉ từ số prompt hoặc lượng code AI viết.

Công cụ MVP dự kiến: list/read file, patch file theo revision, chạy lệnh trong project sandbox, chạy public checks, quản lý preview, đọc tài liệu và lưu checkpoint. Server kiểm tra owner, attempt, quyền công cụ, deadline, quota và revision cho từng thao tác. Chỉ một writer lease trong một workspace; chỉnh sửa tay/agent cạnh tranh phải báo conflict, không ghi đè âm thầm.

RAG lấy từ bài học, rubric công khai, tài liệu chính thức theo phiên bản và file thuộc project hiện tại. File đang sửa đọc trực tiếp theo revision; không dựa vào embedding cũ để quyết định patch. Mỗi kết quả retrieval mang source/version và phạm vi truy cập. Đáp án, expected outputs và private suite nằm ngoài corpus mà mentor hoặc coding agent có quyền đọc. Chặn quyền truy cập ở server, không chỉ nhắc trong prompt.

Project instructions do ứng viên sửa là dữ liệu trong sandbox, không thể đổi owner, quota, quyền network hay policy nền tảng. File/tài liệu có prompt injection cũng không được cấp thêm quyền. Tách session học và thi, không mang lời giải từ lần học sang context thi. Tài liệu đã cấp cho thi được đóng băng phiên bản; web tự do có thể dành cho chế độ học ở giai đoạn sau.

Hai hướng tích hợp agent có thể thử nghiệm:

- Agents SDK: ứng dụng sở hữu tool, state và policy; phù hợp kiểm soát sư phạm và phạm vi thao tác. Đây là hướng MVP đề xuất, model/provider còn cần lựa chọn bằng bài eval và chi phí.
- Codex SDK hoặc app server: phù hợp khi muốn agent coding có sẵn và giao thức client phong phú. SDK chạy server-side; cần đánh giá runtime, quyền, chi phí và cách cô lập trước khi lựa chọn.

[Agents SDK](https://developers.openai.com/api/docs/guides/agents/sdk), [Codex SDK](https://learn.chatgpt.com/docs/codex-sdk), [File search và metadata filtering](https://developers.openai.com/api/docs/guides/tools-file-search).

Không mặc định gói ChatGPT/Codex cá nhân là quyền sử dụng API của sản phẩm bán lại. Nghiên cứu này chưa lựa chọn model, cài SDK, dùng credential hoặc gọi model trả phí.

## Workspace và runtime

Chọn Firebase cho identity, metadata, progress và artifact storage; Vercel Sandbox cho code execution. Agent orchestrator và runtime worker cần tác vụ durable, admission ngắn và stream có reconnect; không giữ một callable mở suốt bài 60–90 phút. Workspace triển khai sau release DSA, không nằm trong approval migration hiện tại.

Project là dữ liệu bền vững. Workspace là context làm bài. Sandbox là tiến trình tạm thời có thể hết hạn hoặc dừng. Không đánh đồng ba thứ này. MVP runtime Node một stack, template/dependencies pin sẵn; Mini Helpdesk là điểm khởi đầu phù hợp. Mô phỏng account/database trong sandbox không chứng minh tích hợp Firebase production.

Mỗi attempt chạy trong sandbox riêng với filesystem/data riêng; credentials model/provider nằm trong control plane tin cậy, không cấp vào learner shell. Backend mediation thực hiện model call và tool authorization. Preview đi qua access gateway có owner/session checks, short-lived authorization và origin riêng; iframe không được dùng cùng origin với app. Public tunnel URL không mặc định được coi là private.

Network mặc định chặn cho learner code. MVP dùng dependency có sẵn trong image; không npm install tùy ý. Preview inbound và model call qua control plane cần PoC riêng xác nhận hoạt động trong policy này. Khi cần package registry hoặc web bên ngoài, bổ sung policy egress đã kiểm chứng, không mở Internet toàn bộ để sửa lỗi tiện tay.

File/checkpoint lưu về artifact storage có hash và generation manifest; chỉ chuyển pointer sau khi đủ artifact. Snapshot filesystem của provider là phương tiện tối ưu nếu đủ tin cậy, không phải nguồn dữ liệu duy nhất. Sau resume, process và preview cần health check/khởi động lại; không hứa resume RAM nguyên vẹn.

Vercel Sandbox là runtime được chọn để PoC code không tin cậy, network policy và preview. Lưu project bằng artifact generation riêng, không dựa vào filesystem transient làm durable storage. WebContainers có thể dùng cho học frontend sau này nhưng không chọn làm grader tin cậy. Private preview, immutable grading và restore phải được kiểm chứng trước pilot.

[Vercel Sandbox](https://vercel.com/docs/sandbox), [Vercel firewall](https://vercel.com/docs/sandbox/concepts/firewall), [WebContainers introduction](https://webcontainers.io/guides/introduction).

## Chấm bài và bằng chứng

Public checks giúp sửa bài. Submit chạy grader riêng từ snapshot bất biến và suite phiên bản cố định. Không mount private test code/đáp án vào learner workspace; observer và verdict authority nằm ngoài tiến trình do ứng viên kiểm soát. Không chấp nhận learner stdout hoặc file báo cáo tự ghi là bằng chứng đã đạt.

Kiểm tra thực thi đánh giá hành vi, build, quyền truy cập và failure paths. Rubric đánh giá yêu cầu, quyết định kỹ thuật và phần giải thích; AI hỗ trợ nhận xét nhưng không tự chứng nhận production readiness. Với tài liệu không có oracle đầy đủ, kết quả phải nêu rõ AI reviewed hoặc human reviewed, không dùng nhãn runtime verified.

Lưu evidence cùng assignment/suite/runtime revision, snapshot hash, thời gian, public verdict và loại reviewer. Lỗi hạ tầng là chưa chấm được, không phải sai bài. Kết quả cũ không còn đại diện cho code đã đổi. Không dùng một điểm tổng cao để bỏ qua lỗi phân quyền nghiêm trọng; critical checks có điều kiện đạt riêng.

Phỏng vấn thử có deadline server, bắt đầu sau khi baseline workspace sẵn sàng; learner tự bấm bắt đầu. Reload hoặc đổi đồng hồ máy không reset deadline. Chấm snapshot đã nộp trước deadline, không tính queue/grading latency vào thời gian làm bài. Grace period cho đồng bộ và chính sách sự cố hạ tầng phải công bố trước khi bắt đầu; không sửa timer âm thầm. Thi v1 không hỗ trợ pause; học có thể dừng và tiếp tục.

AI permission, template, runtime, resource cap và rubric phải giống nhau trong các lượt đem so sánh. Chưa có benchmark đối chiếu ứng viên nên không phát hành percentile, chứng nhận tuyển dụng hoặc bảng xếp hạng năng lực tuyệt đối. MVP gọi đây là luyện tập, chưa phải thi có chống gian lận ngoài nền tảng.

## Dữ liệu và failure paths

Các model mới đề xuất: BuilderAssignment, BuilderProject, BuilderAttempt, WorkspaceSession, AgentRun, ProjectSnapshot, AssessmentResult và EntitlementUsage. Project/snapshot mỗi người là private mặc định; kết quả chia sẻ cần hành động rõ của chủ sở hữu. Quy định retention, export/delete và consent đối với transcript trước pilot.

Mỗi command mutation có request ID và server-derived owner; replay giống trả cùng kết quả, replay khác payload bị từ chối. Agent run có resource lease, cancellation và fencing token. Không cấp filesystem path, shell command policy, sandbox ID hoặc billing authority từ browser.

- Tạo sandbox mất acknowledgement: chuyển trạng thái cần reconcile; không blind retry tạo máy trả phí.
- Stop hoặc mất kết nối: dừng work mới; không ghi nhận đã dừng tính phí cho đến khi provider xác nhận.
- Hết quota: giữ file, cho đọc/export, không tạo thêm agent run hoặc runtime.
- Lưu lỗi: giữ draft và báo chưa lưu; không chuyển checkpoint pointer sang artifact thiếu.
- Worker crash: lease expiration và readback; không thực thi lại mutation đã commit.
- Account switch: tách cache/session, không hiển thị project người trước; token preview cũ bị thu hồi/hết hạn.
- Lời giải/hidden suite lộ qua retrieval/log: chặn rollout và thay bộ đề bị lộ; không đánh dấu learner đạt từ bằng chứng bị compromise.

## Mô hình bán và đo giá trị

Mua một lần: quyền nội dung/template theo phiên bản và số lượt chấm/AI/runtime hữu hạn được công bố. Thuê bao năm: thư viện cập nhật, lưu project và quota bổ sung theo kỳ. Tách quyền nội dung khỏi credit hạ tầng. Không bán cloud AI không giới hạn trọn đời.

Chưa chốt giá. Đo chi phí mỗi completed attempt: model tokens + sandbox runtime + storage/retrieval + grading + retry/reconciliation overhead. Đo cả các lượt thất bại, bỏ dở và idle, không chỉ happy path. Theo dõi quota reserved/consumed/refunded để không double charge; xử lý cost UNKNOWN bằng readback, không release hold theo timeout browser.

Pilot đề xuất 10–20 người có ý định ứng tuyển, ưu tiên phỏng vấn quan sát và một vòng paid pilot. Đo tỷ lệ hoàn thành lần đầu, thời gian đến kết quả đầu, phần lỗi được sửa ở lần tiếp theo, chất lượng giải thích, chi phí/lượt và willingness to pay. Lượt chat nhiều không tự chứng minh học tốt; muốn kết luận hiệu quả cần baseline hoặc nhóm so sánh.

## Kế hoạch triển khai và impact

Risk HIGH cho thực thi code không tin cậy, tenant isolation, private grading, usage/billing và model tools. Bản nghiên cứu chỉ viết tài liệu; không sửa app, Rules, dependency, CI, dữ liệu hoặc kích hoạt provider. Sự đồng ý về hướng sản phẩm không được ghi thành approval cho các contract/runtime/schema mới.

| Phase | Phạm vi đề xuất | Điều kiện hoàn thành |
| --- | --- | --- |
| 1 | Spec assignment 14 node, prototype UI và project lifecycle local, adapter interface | Review layout/luồng, VI/EN và identity; prototype ghi rõ chức năng chưa chạy |
| 2 | PoC workspace Node, save/resume, preview, tool policy và agent trên một template | Chạy thật, owner isolation, stop/recovery, đo cost/latency theo phase |
| 3 | Pilot node 01, 07, 10 để chứng minh tài liệu + build + test; liên kết roadmap | Mỗi bài có nghiệm thu và evidence; không quảng cáo 14 node chạy khi chỉ có 3 |
| 4 | Hoàn thiện assignment/grader cho đủ 14 node, capstone và timed mock interview | Coverage theo từng node; node optional giữ optional; reliability/cost đạt bar đã thống nhất |
| 5 | Entitlements, paid pilot và chia sẻ portfolio có consent | Checkout/provider readback, quota, privacy và willingness to pay được kiểm chứng |

Các file mới dưới đây là dự kiến, không khẳng định đã tồn tại:

| File hoặc module | Thay đổi dự kiến |
| --- | --- |
| `packages/domain/src/ai-builder-assignments.ts` mới | Assignment theo stage ID, version, starter checkpoint, tool policy và public checks |
| `packages/domain/src/ai-builder-workspace.ts` mới | Project/attempt/session lifecycle và rubric semantics |
| `packages/contracts/src/ai-builder-workspace.ts` mới | Zod command/event/result schemas, bounds, revision, idempotency |
| `apps/web/src/features/AiBuilderRoadmap.tsx` | CTA mở thực hành theo stage, hiển thị progress đã xác nhận |
| `apps/web/src/features/builder-workspace/` mới | Project picker, agent panel, file editor, preview, checks, recovery |
| `apps/web/src/App.tsx` | Route dự kiến `/builder/workspaces/:workspaceId`, workspace chrome và lazy loading |
| `functions/src/builder-workspace/` mới | Auth admission, project persistence, agent tools, durable jobs, grader và usage |
| `functions/src/index.ts` | Export callable mới sau review; không thay assistant/DSA cũ ngoài scope |
| `firestore.rules`, `storage.rules`, `firestore.indexes.json` nếu cần | Owner-only collections/artifacts và query được xét riêng trước edit |
| Runner source và image recipe mới | Template Node riêng; không nới timeout/network của DSA image |
| `tests/unit/`, `tests/integration/`, `tests/rules/`, `tests/e2e/` | Contracts/lifecycle, isolation, recovery, revision và flow thực tế |

Trước edit phải kiểm tra nested instructions, freeze source hashes, chọn owner/hunk và runtime riêng. Kiểm tra file Rules thực tế trước khi ghi approval chính xác. Không merge/rename legacy publication IDs, projectWork, DSA attempt hoặc progress data. Thư viện draft/editor chỉ được tái sử dụng nếu semantics tương thích.

Validation cần có: cross-owner denial; malformed command/path traversal/symlink; artifact partial write; duplicate create; worker crash; wrong snapshot; tampered verdict; hidden suite leakage; stale agent patch; cancel/timeout/quota; preview access/expiry; prompt injection; VI/EN/mobile/keyboard; full flow create → edit → run → save → resume → submit → feedback. Pin Vercel SDK và kiểm chứng API/version thực; tài liệu vendor không thay runtime qualification.

Rollout theo feature flag, bắt đầu nội bộ; rollback đóng admission mới và cho đọc/export/reconcile job cũ. Không xóa project, evidence hoặc usage ledger để rollback UI.

## Quyết định mở

1. Chọn model/provider bằng eval của các bài pilot, chưa chọn theo tên thương hiệu.
2. Chốt retention, hạn mức và chính sách outage sau đo PoC.
3. Xác nhận mô hình app worker/stream và preview gateway với Firebase hiện tại.
4. Chọn tiêu chí human review cho bài tài liệu và thời điểm public portfolio.
5. Giá và quota chỉ chốt sau paid pilot; phase 5 không tự bao gồm tích hợp payment mới.

## Review và trạng thái hoàn thành

Research acceptance: định vị, 14 node, workspace/agent, RAG, grader, monetization và implementation impact đã được tổng hợp. Đây là kế hoạch có thể review, không phải implementation đã được approve.

Planning review cycle 1: tìm thấy ba nguy cơ trong hướng ban đầu: dùng runner DSA 60 giây cho IDE; để AI tự chấm năng lực; tạo project mới không liên quan ở mọi node. Đề xuất đã sửa bằng runtime policy riêng, grader/evidence riêng và checkpoint trên project xuyên roadmap. Bổ sung immutable submission, server deadline, private preview và conflict handling để không biến bản đề xuất thành cam kết thiếu kiểm chứng.

Planning review cycle 2: đọc lại scope và nguồn; đảm bảo các 14 stage ID khớp catalog, future file paths được ghi rõ đề xuất, nguồn external có link, không khẳng định runtime/UI/provider đã chạy. Review tài liệu PASSED trong phạm vi nghiên cứu. Final implementation review NOT_APPLICABLE vì không có production-relevant implementation; review của code tương lai NOT_RUN.

App tests/build/browser/provider benchmark: NOT_RUN, không có application edit trong task này. Production readiness: NOT_READY cho tính năng mới. Token usage và billed cost: Unavailable. Worktree WIP ngoài phạm vi được giữ nguyên; chỉ thêm tài liệu này. Memory candidates: None; không ghi memory.

Khi bắt đầu triển khai, cần approval theo phase và exact scope của kế hoạch này; approval triển khai local không tự bao gồm model/provider trả phí, deploy, thay dependency hoặc payment integration.
