# Kế hoạch tích hợp vào AI Builder

Trạng thái: **RESEARCH_REVIEWED / IMPLEMENTATION_NOT_STARTED**. User yêu cầu chưa chỉnh code. Đây là kế hoạch để triển khai sau; không mở rộng quyền từ approval content v2 trước đó. Source hiện tại đã có 14 node/42 bài và Mini Helpdesk local; tài liệu design v2 cũ chỉ là bản nháp lưu lại, `content/original/ai-builder/pilot.ts` mới là nguồn đang dùng.

## Quyết định sản phẩm

Giữ map sạch giống DSA, 14 node, phases/IDs/positions/prerequisites hiện có, hai nút Claude Code/Codex và 5 tab. Giữ projects cũ. Không đưa lại List, About, experience dropdown, điểm kỹ năng, badges hay khối giải thích dài lên sidebar/map.

Mỗi node nên giữ ba bài ngắn hiện có sau biên tập. Dùng 28 ý trong matrix để **thay hoặc mở rộng ý tương ứng**, không tự cộng thành 70 bài. Một ý chính dễ hiểu, một ví dụ, một hành động tiếp theo. Các chi tiết version/config/failure case nằm trong bài hoặc README lab. Trong tab Practice, đầu ra và bước làm chính hiện trước; gợi ý, đáp án mẫu và bài khó hơn mở khi cần. Nếu cấu trúc hiện tại không chứa đủ nội dung, tách lesson/lab data nội bộ trước; thay UI cần delta-impact cụ thể, không mặc định đổi component.

Chặng 01–04 vẫn bắt đầu bằng việc ít rủi ro. Hướng dẫn viết file ở chặng 03/05 phải chỉ rõ **bản lab riêng**; agent đọc repo chính không được tự sửa hướng dẫn/global config. Chặng 13/14 vẫn tùy chọn. A01/A02/A05 có thể là bài nâng cao tại 05/10/11 mà không bắt người mới học MCP/plugin trước.

## Cơ sở dạy và đánh giá

[CMU O21/O22](sources.md) dùng làm nguyên tắc thiết kế: mục tiêu phải được quan sát qua bài làm phù hợp. Đây chưa phải khóa học đã kiểm định hiệu quả.

| Mức người học thực sự làm | Hình thức | Bằng chứng cần thấy |
| --- | --- | --- |
| Giải thích/phân loại | 4–6 tình huống và một câu “vì sao” | Phân biệt rule/permission, healthy/unknown, local/production |
| Áp dụng | Worked example → guided lab | Artifact đúng ca nhận bài; expected độc lập implementation |
| Phân tích | Có lỗi cài sẵn và finding sai | Repro, phạm vi, counterexample, phiên bản |
| Đánh giá | Review → fix → verify → review | Từ chối evidence cũ/thiếu; ghi phần chưa kiểm |
| Tự làm | Transfer task không chép prompt mẫu | Áp dụng cho đặt lịch/đơn hàng với thay đổi domain đúng |

Rubric 4 tiêu chí có ví dụ đạt/chưa đạt; không lấy “đã cài”, số command, số agent, test coverage hay self-report làm proficiency. Quiz ngắn giúp phát hiện chỗ chưa hiểu; không khóa đường học, không thu hồ sơ cá nhân và không tạo chứng chỉ. Thời lượng chỉ ghi sau pilot người học, không hứa zero-to-hero trong 11–13 giờ.

## Ma trận tương thích Claude/Codex

Đây là **đối chiếu tài liệu**, chưa kiểm tool/provider runtime. Client/build/version cụ thể phải được chốt và thử khi triển khai. Không gán model, giá, event count hoặc flags mới nhất vào kiến thức lâu dài.

| Năng lực | Claude Code | Codex | Cách dạy chung / điều cần kiểm |
| --- | --- | --- | --- |
| Hướng dẫn repo | CLAUDE/AGENTS có điều kiện; O02 | AGENTS/override chain; O14 | Dự đoán discovery → marker/context observation; không bê precedence |
| Skill | `.claude/skills`; O01 | `.agents/skills`; O13 | Chung objective/template, cấu hình riêng; permission/invocation metadata khác |
| Subagent | Markdown frontmatter; O03 | Cấu hình agent TOML; O15 | Chung contract/ownership/evidence; launch/context/memory kiểm riêng |
| Hook | Event/payload/decision theo O05 | Hook sources/trust theo O18 | Cùng scenarios, hai adapter nếu cần; không chỉ đổi directory |
| MCP | `.mcp.json`/client config; O04 | TOML config; O17 | Cùng server contract synthetic; discovery/permissions/timeouts mỗi client |
| Plugin | Manifest/components; O06 | Package/manifest theo O19 | Phát hành hai gói chỉ khi đáng làm; project skill đủ thì chưa cần plugin |
| Headless | `claude -p`, envelope; O08/O25 | `codex exec`, events/final; O16 | Parse transport + execution status + business schema riêng |
| Recovery | Rewind limits; O07 | Dùng Git/bản copy lab + khả năng client đã kiểm | Không hứa Codex có rewind tương đương; DB/API cần recovery riêng |
| Permission/sandbox | O09 + môi trường thực | Quyền/sandbox client theo tài liệu được chọn | Prompt không nới rào; không dùng bypass làm cách gỡ lỗi mặc định |

Một tính năng không có trên client/version người học → ghi rõ không hỗ trợ/chưa thử và dùng bài phân tích tương đương. Không âm thầm cấp thêm quyền, tải gói khác hoặc chuyển provider.

## Tác động theo lớp

| Lớp | Kế hoạch phase nội dung/lab | Phần cần scope riêng |
| --- | --- | --- |
| UI/UX | Biên tập bài trong drawer; giữ map và tabs | Interactive grading, thêm tab/mode, persistence hoặc reset progress |
| Business | Learn → Practice → Prompt → Self-check → Sources; tự kiểm theo artifact | Chứng chỉ, điểm năng lực, prerequisite bắt buộc, mua tài khoản/tool |
| Frontend/domain | Giữ IDs/search/URL và nguồn data có VI/EN | Data shape mới cho nhiều lab cần impact/approval trước |
| Backend | Phase R1/R2 không thêm API/model runner | Gọi AI, chấm bài server, lưu transcript hoặc tải bài lên cloud |
| Database | Phase R1/R2 không đổi schema/rules/queries | Progress cloud, imports, assessments, certificates, learner evidence uploads |
| Lab | Mở rộng educational lab riêng, synthetic và local | Standalone full-stack capstone R3, khác backend thật của Feedcode |
| Provider/release | Tài liệu và cấu hình lab riêng do người học chủ động chạy | Paid AI runs, external writes, publish/deploy, production data |

Không gộp lỗi identity/legacy ProjectWorkPanel hoặc các hardening khác vào nghiên cứu này. Plan của chat khác và approval của chúng giữ phạm vi riêng. Trước triển khai đọc lại source/hashes vì workspace có nhiều writer.

## Các đợt triển khai đề xuất

### R1 · Cải thiện bài và đánh giá, chưa thêm công cụ

Phạm vi: P0 trong learning matrix (01–05, 07–11), rồi P1 (06/12); biên tập theo Meaning VI/EN chung. Giữ 42 lessons bằng replace/extend có chủ đích. Viết fixtures giấy/log/envelope giả, rubric và transfer tasks. Reuse lab v2; không tạo dự án Mini Helpdesk thứ hai.

Các hunk dự kiến:

- `content/original/ai-builder/pilot.ts`: builderPilot từng node; giữ builderTaskPrompt theo stage/quyền thực; không sửa toàn bộ file nếu chỉ cập nhật vài bài.
- `packages/domain/src/ai-builder-catalog.ts`: learning goals/checks/source registry/version/checkedAt; giữ graph metadata và nhánh tùy chọn.
- `content/original/ai-builder/lab/**`: xác định đường hiện hành trước; thêm exercise docs/fixtures/test variants có expected; không thay default baseline đỏ–xanh một cách khó hiểu.
- `scripts/build-ai-builder-lab.mjs`: chỉ cập nhật include/exclude nếu fixture mới cần phân phối; ZIP tái tạo từ source, không sửa binary trực tiếp.
- `tests/unit/ai-builder.test.ts`, `tests/e2e/ai-builder.spec.ts`: kiểm theo nguy cơ thật, không viết test chỉ so copy với chính copy.
- Evidence/plan/approval riêng R1; không dùng research review làm approval chỉnh source.

Thứ tự: freeze scope/hashes → chốt mục tiêu/expected → viết fixture/reference ở lab riêng → làm red/green/negative → biên tập VI/EN → render drawer thật → review lại. Chỉ thêm files mới có ownership rõ, không sửa shared DSA/global shell/backend/rules.

Chấp nhận R1 khi: người chưa biết agent tìm được bước bắt đầu; mỗi bài có đầu ra và failure case; prompts không vượt quyền theo stage; các starter tests đỏ cố ý được giải thích; answer/reference không vô tình lộ trong starter ZIP; copy/check state giữ đúng semantics; không fake persistence/assessment.

### R2 · Bài tool có quan sát thật, tùy chọn

A01 skill → A02 hook → A05 headless; A03 MCP và A04 plugin chỉ sau prerequisite tương ứng. Mỗi bài có manifest: OS/client/version/runtime/dependencies/config scope, entry/exit/cleanup, tested_at, expected vs observed. Pin dependency/version **sau kiểm chính thức và compatibility smoke test**, không copy gói cũ từ upstream.

Lab harness mới chỉ parse fixtures hoặc chạy code do Feedcode tự viết, không thực thi command lấy từ payload. Đo cả missing config, malformed JSON, permission denied, timeout/crash, cancellation, partial output, out-of-scope file, payload size và cleanup. Không gọi provider thật trong CI mặc định; deterministic contract test trước, provider observation opt-in riêng.

Mỗi tool có entry permission rõ và exit path để disable/remove đúng cấu hình lab. Không chỉnh HOME/global settings mặc định. Run scripts không được tự cài package, gửi Slack/email, gọi DB thật hoặc tắt sandbox. Các bước có thể tiêu tốn tài khoản được nói ngay trước khi chạy; không hứa “free”.

Chấp nhận R2 khi: cùng learning objective đạt ở hai client đã chốt hoặc có fallback trung thực; positive/negative trace đã kiểm; tool lạ/permission failure không nới quyền; JSON schema đúng vẫn phải kiểm artifact; tắt lab không để process/config thừa. Nếu chỉ có evidence docs thì vẫn NOT_RUN, chưa mở nhãn tool lab chạy được.

<a id="capstone-r3"></a>

### R3 · Capstone hệ thống đầy đủ, scope riêng

**Gap còn lại:** Mini Helpdesk hiện là model local/in-memory. Nó không đủ để chứng minh người học biết auth/backend/DB/concurrency/migration/restore/production operations. Repo claude-howto chủ yếu dạy công cụ, cũng không thay thế phần này. Muốn đi đến sản phẩm production phải có capstone riêng sau R1/R2, chưa nằm trong 19 bài hoặc code hiện tại.

Đề xuất một **standalone educational Mini Helpdesk server** dùng stack đã có trong repo (Firebase Auth/Firestore/Functions emulator), synthetic fixtures, ports/project namespace riêng. Chốt kiến trúc/chi phí/cleanup trước khi scaffold; không mở endpoint mới hoặc schema mới trong Feedcode. Provider AI dùng stub theo contract; không đưa LLM vào đường ghi cốt lõi nếu chưa có nhu cầu rõ.

| ID capstone | Flow / lỗi cần cài sẵn | Artifact nhận bài |
| --- | --- | --- |
| C01.1 | UI → Auth → handler validate/authorize → transaction → DB readback → UI | Sequence, executed happy/invalid/unauthenticated cases; UI chỉ báo saved sau write xác nhận |
| C01.2 | Owner A/B, denied direct API và denied Rules path | Contract/rules/integration tests; không lộ nội dung B, không chỉ ẩn nút |
| C01.3 | Double submit, same key/same payload, same key/different payload, concurrent requests | Idempotency contract và transaction tests; conflict rõ, không tạo trùng |
| C01.4 | Timeout sau write và retry/reconcile unknown | Không blind retry; correlation ID + readback/reconciliation trace không có nội dung riêng tư |
| C01.5 | Backfill/schema version với fixtures cũ, partial failure và resume | Dry-run, bounded batch, versioning, idempotency và rollback/forward recovery; không save trong loop lớn |
| C01.6 | Backup/restore drill trên emulator fixture riêng | Before/after counts/checksums và dữ liệu đúng quyền; backup script tồn tại chưa tính là restore đạt |
| C01.7 | Logs/metrics/rate/budget/dependency failure | Logs không ticket body/token; sample sizes, unknown, actionable alert và retry limits |
| C01.8 | Candidate build → CI evidence → release decision | Exact artifact/source match, smoke E2E, rollback limits; publish thật là bước riêng chưa được phép |

R3 học production concepts bằng local evidence. Chỉ dùng nhãn production-ready khi kiểm đủ môi trường release đích: auth/provider config, rules/IAM, secrets, retention/backups/restore, billing/limits, monitoring, artifact identity, rollout/rollback và owner signoff. Emulator PASS không được nâng thành production proof. Thiết kế R3 cần reviewed delta plan mới, không mặc định được duyệt từ nghiên cứu.

## Ma trận kiểm tra trước bàn giao triển khai

| Nhóm | Ca tối thiểu | Bằng chứng |
| --- | --- | --- |
| Nội dung | 14 IDs, objectives ↔ lab ↔ expected ↔ sources; no orphan; rubric/transfer | Manifest/parser + review bài đầy đủ |
| Local lab | Baseline, intended red, reference green, negative, replay, clean extraction | Log command/exit, hash ZIP/source, no answer leakage |
| UI desktop/mobile | 320/390/768/1280, VI/EN, light/dark; zoom/text expansion | Drawer thực, ảnh đại diện và browser assertions; research chưa chạy |
| Navigation/accessibility | Keyboard, focus/restore, Back/forward, deep link, search/filter/empty, tabs | E2E theo client/browser + accessibility check; screen reader/physical device tách evidence |
| Trạng thái | Copy success/denied/retry, tool/locale switch, self-check reset on reload, ZIP missing | Không báo copied/saved khi chưa hoàn tất; fallback thao tác được |
| Legacy regression | Old catalog/detail/OwnProject unaffected; DSA/shared shell unchanged | Scoped diff/hash + E2E theo thay đổi, không gộp bug khác |
| Tool labs | Per-client discovery, config malformed, denied, timeout/crash/partial/cancel, cleanup | Expected/observed matrix gắn versions; không fallback bypass |
| Backend/DB R3 | UI/API/Rules/DB paths, authorization, transaction, concurrency, migration/restore | Chỉ trong isolated emulator; không có production data |
| Ngôn ngữ | VI/EN cùng meaning; giải thích jargon tại bước dùng; ngắn mà giữ hậu quả/quyền | Product Language Gate đủ 8 principles và evidence trong drawer thật |
| Review | Review → fix approved findings → verify → fresh review; giữ các cycle cũ | Review JSON current, candidate hashes và task report |

Không cần chạy build/browser/backend/DB của ứng dụng cho **lượt nghiên cứu chỉ tạo tài liệu này**. Các dòng trên là acceptance của triển khai sau, không phải check đã PASS hôm nay.

## Lộ trình cập nhật nguồn

Ghim upstream commit/path/line + official URL/date; khi biên tập ghi provenance từng ý, tránh chép toàn README. Trước phát hành lesson có cấu hình, đọc lại official docs và chạy contract smoke trên versions được công bố. Link còn sống chưa chứng minh claim đúng. Nếu docs/behavior lệch, giữ bài concept và tạm ẩn lệnh chưa xác minh thay vì đoán.

Review lại khi client payload/schema/permissions/discovery đổi, dependency upgrade, source sửa assertion hoặc learner pilot phát hiện hiểu sai. Không hứa lịch tự động hay cài automation trong scope này. Thu phản hồi người học chỉ khi có kế hoạch consent/privacy riêng; không tự lưu transcript hoặc điểm vào DB.

Ưu tiên R1 vì mang giá trị học trực tiếp và ít thay đổi hệ thống. R2 cung cấp hands-on tool thật sau khi harness an toàn. R3 giải quyết khoảng trống backend/DB để mục tiêu production có nội dung thực chất, thay vì biến chữ “production” thành một checklist.
