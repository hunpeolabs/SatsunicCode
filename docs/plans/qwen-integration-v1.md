# Qwen cho Feedcode — nghiên cứu và kế hoạch tích hợp

Plan ID: FEEDCODE-QWEN-v1. Ngày kiểm tra: 2026-10-14.
Status: PLAN_ONLY / AWAITING_PRODUCT_CONFIRMATION. Chưa được duyệt implementation, provider calls hay deployment.

## 1. Quyết định cần làm rõ trước khi nối provider

User muốn dùng Qwen Token Plan Pro cho AI của dự án. Chưa xác nhận edition, region và link gói thực tế; không cần gửi API key trong chat.

- Nếu là **Token Plan Personal Pro**: FAQ Alibaba hiện tại chỉ cho một người dùng phát triển tương tác qua công cụ được chỉ định; cấm production automation và chia sẻ key giữa nhiều người. Không dùng gói này làm backend Ask Feedcode cho người học.
- **Token Plan Team** cấp seat/key cho từng thành viên. Tài liệu đã đọc chưa đủ để kết luận được phép dùng một seat làm API SaaS phục vụ khách hàng; cần xác nhận điều khoản phù hợp trước khi chọn.
- Nếu mục tiêu là AI trong sản phẩm: đề xuất Qwen qua **Model Studio API tính phí theo sử dụng**, hoặc hợp đồng khác xác nhận rõ quyền phục vụ ứng dụng. Quyết định này cần user chốt; không tự chuyển sang API tính phí hay mua gói.
- Token Plan vẫn có thể dùng riêng cho công việc phát triển cá nhân theo điều khoản. Không thiết kế proxy, chia key hoặc chuyển request khách hàng qua CLI để dùng quota cá nhân.

Nguồn kiểm tra trực tiếp:

1. [Personal FAQ](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-faq), mục Usage rules. Trang đang ghi cập nhật 14/10/2026. Pro đang được mô tả 180.000 Credits/tháng, concurrency khuyến nghị 6–8 agent, rate limit động; không phải bảo đảm 6–8 khách hàng đồng thời hay SLA. Quota tài khoản thực tế chưa được readback.
2. [Team FAQ](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-faq), seat assignment và quota riêng.
3. [Qwen OpenAI-compatible API](https://www.alibabacloud.com/help/en/model-studio/compatibility-of-openai-with-dashscope), cấu hình key/base URL/model và key theo region. Endpoint phải lấy đúng workspace/region từ console và kiểm chứng, không hardcode theo ví dụ cũ.
4. Skill local đã đối chiếu: `bailian-docs-llm-wiki/raw/model-user-guide/token-plan-guide/token-plan-personal/token-plan-personal-faq.md`. Bản local còn mô tả quota 7 ngày; không dùng quota đó làm căn cứ cho tài khoản quốc tế hiện tại. Điều khoản personal trong bản này phù hợp với FAQ live đã đọc.

## 2. Repository intelligence brief

- Repository: SatsunicCode / Feedcode. HEAD lúc đọc: `6af34c133f01e566d25f0cd0142cc2e4c3eea3df`.
- Worktree có nhiều thay đổi đồng thời; HEAD không đại diện đầy đủ source đã đọc. Manifest SHA-256 kèm theo ghi các file làm căn cứ, phải kiểm tra lại trước implementation.
- Gate: **DEGRADED**. Đã chạy check, refresh một lần thành công, recheck vẫn stale; CocoIndex health thất bại trong recheck.
- CodeGraph query `sendAssistantMessage` định vị `functions/src/index.ts`; đã mở và kiểm tra source. CocoIndex query assistant/provider/retrieval trả về public artifact không liên quan; không dùng kết quả đó để kết luận coverage.
- Fallback: bounded `rg --files`, `rg`, đọc trực tiếp frontend/backend/contracts/Rules tests và các plan liên quan. Không khẳng định đã phân tích toàn repo.
- Stack quan sát: React/Vite + TypeScript, Firebase Functions Node 22, Auth/App Check/Firestore, Genkit; npm workspaces. Manifest dependencies đang có owner CI sửa.

## 3. Đồng bộ các phiên và phạm vi đang có

Đã đọc phiên liên quan; đây là đồng bộ qua readback, chưa gửi yêu cầu sửa hoặc nhận ACK ownership mới.

| Thread ID | Bối cảnh đọc được | Ràng buộc kế hoạch này |
| --- | --- | --- |
| `01a13ad5-10ac-7082-a3c8-64cbd977d627` | Quyết định mới: Firebase + Vercel Sandbox, DSA trước, Workspace sau | Quyết định runner cũ đã được thay thế |
| `01a1386c-0d32-7761-9a1b-290a9690d0bb` | UI DSA đang kiểm tra integration/refresh thật; evidence cũ có synthetic runner | Không sửa DSA UI hoặc chiếm browser lane |
| `01a13a75-ffc0-7722-8c0b-8dc918023727` | Backend Vercel đang triển khai; còn integration/qualification | Không sửa execution, proofs, budget của runner |
| `01a13a2d-2c91-7ce2-8815-d8fcb5ce9d7c` | CI/dependency/config/release có owner riêng | Mọi hunk dependency, export và deployment phải bàn giao trước khi sửa |
| `01a132c4-7e68-7173-b67e-ef2ad3e79b25` | Profile/Progress public đang triển khai đúng 5 API | Approval đó không mở quyền AI; không dùng AI để ghi solved/progress |
| `01a132c1-7376-7e51-b299-10c5d80388da` | Curriculum/publication, Firebase Lite và Rules ownership | Tái sử dụng nội dung/version, không viết lại curriculum |
| `01a13aec-0c3c-7990-ab94-82552d2ba826` | Tư vấn tự host model/GPU trước đó | Đây là hướng API Qwen; chưa có lý do bổ sung GPU |

Plan đang có `feedcode-vercel-firebase-dsa-release-v1.md` ghi rõ AI/RAG mới nằm ngoài release DSA. Qwen là kế hoạch bổ sung, không tự trở thành blocker hay scope release hiện tại. Các số pass của phiên khác là owner-reported, chưa chạy lại ở task này.

## 4. Luồng AI được kiểm tra trong source

1. `apps/web/src/App.tsx` gắn `Assistant` vào UI.
2. `apps/web/src/features/Assistant.tsx::send` chờ auth, gửi `message`, UUID và `locale` qua `httpsCallable("sendAssistantMessage")`. Nó bỏ qua response data, không consume stream, và hiển thị thông báo chưa khả dụng. Đóng dialog chỉ vô hiệu hóa cập nhật UI, không chứng minh hủy provider request.
3. `functions/src/index.ts::assistantFlow` khai báo schema riêng, Genkit không có plugin, luôn throw `unavailable`. `sendAssistantMessage` có authPolicy và App Check production; chưa có admission/quota/entitlement cho AI.
4. `functions/src/gemini-provider.ts::createGeminiProvider` là provider rời, chưa nối callable; max output 2048, không retrieval hay history. Không có integration Qwen trong các đường đã kiểm tra.
5. `packages/contracts/src/index.ts` có input/event schema (`text_delta`, `status`, `final`, `error`), nhưng exported flow dùng string schema và UI chưa đọc các event này. Cần thống nhất contract trước khi nối model.
6. `tests/rules/access.test.ts` có deny read `assistantConversations/chat`; chưa phải hệ thống history dùng được.
7. `functions/src/execution/published-reader.ts::createPublishedDsaReader` có kiểm tra publication/revision/digest. Có thể tham khảo/reuse read boundary sau khi owner bàn giao; không lấy cả generated catalog làm bằng chứng nội dung đã publish.
8. `packages/domain/src/ai-builder-catalog.ts` có curriculum version, stages và nguồn. `ai-builder-hands-on-workspace-v1.md` đã hoạch định RAG/mentor/agent/grader: tích hợp Qwen phải dùng cùng hướng đó khi đến phase Workspace.

## 5. Phạm vi triển khai đề xuất

**MVP: Ask Feedcode giải thích bài học bằng VI/EN, có nguồn từ nội dung được phép công bố; không thực thi code, sửa project, chấm accepted hoặc tự lưu progress.** Rủi ro cao ở authorization, chi phí và retrieval; UI/contract ở mức trung bình.

Luồng đề xuất: Assistant → Firebase callable → kiểm tra người dùng/App Check/quyền AI → admission và giữ ngân sách → retrieval công khai theo version → Qwen adapter → kiểm tra response/citations → UI. Vercel Sandbox tiếp tục phục vụ chạy code riêng.

- Tách provider port `stream/abort/usage` khỏi Gemini và khỏi UI. Dùng HTTP OpenAI-compatible qua server; spike xác nhận SSE, usage, abort và Genkit/callable streaming trên phiên bản SDK đang pin trước khi chọn bridge. Không tự thêm SDK lớn nếu HTTP đủ dùng.
- Secret chỉ bind phía server qua Secret Manager. Client không chọn endpoint, API key hay model tùy ý; allowlist HTTPS host/model/region ở server. Không tự fallback sang provider, model hoặc billing mode khác.
- Model: đánh giá một Qwen phổ thông và một Qwen coder trên tập VI/EN thực tế; chọn ID/version được region hỗ trợ sau eval. Chưa chốt tên model, giá hay SLA khi chưa xác nhận tài khoản và tính khả dụng.
- Retrieval MVP dùng scope bài/stage/version và tìm kiếm có giới hạn trên corpus nhỏ. Trả citation ID, revision, locator do server tạo; chỉ nhận citation thuộc context đã cấp. Không fetch URL tùy ý, không index toàn repo, hidden tests, expected outputs, raw salary/community hoặc dữ liệu người khác. Prompt injection trong tài liệu là dữ liệu, không mở quyền/tool.
- Mỗi request có idempotency key theo UID + payload hash. Transaction reserve quota/ngân sách riêng AI trước inference, settle theo usage; không gọi provider bên trong transaction. Duplicate không gọi lại. Nếu outcome/usage chưa rõ, giữ trạng thái UNKNOWN và reconcile; không tự refund hay retry trả phí. Có deadline, output cap, concurrency cap và kill switch.
- Lưu metadata tối thiểu cho request ledger: owner, payload hash, source/version IDs, model/config version, trạng thái, usage/cost trạng thái. Không log raw prompt/source hay token. Đề xuất retention metadata 30 ngày và không lưu hội thoại lâu dài ở MVP; đây là policy đề xuất cần duyệt. Replay response nếu cần dùng cache TTL ngắn, owner-only; không hứa khôi phục câu trả lời sau khi cache hết hạn.
- UI đọc response/stream thật, phân biệt đang trả lời/hoàn tất/gián đoạn/hết quota; giữ draft khi thất bại, có stop và retry có chủ ý. Sau signout/đổi user/route không hiển thị phản hồi cũ. Không khẳng định “chưa lưu gì” nếu ledger đã ghi.
- Feature flag `closed/pilot/public` riêng AI; không reuse quyền public của Profile. Pilot nhỏ theo UID, fail closed khi thiếu cấu hình. Quota AI tách biệt ngân sách runner $100 đã được duyệt ở task khác.

## 6. Kế hoạch theo file và điểm tích hợp

Tên file mới dưới đây là đề xuất, chưa tồn tại và chưa được approve.

| File/module | Thay đổi dự kiến |
| --- | --- |
| `packages/contracts/src/assistant.ts` mới + re-export `index.ts` | Input/version/context, event union, source citation, status/reason, usage không chứa secret; giữ compatibility input hiện tại |
| `functions/src/assistant/provider.ts`, `qwen.ts` mới | Provider port, bounded SSE parser, usage normalization, abort/deadline, error mapping |
| `functions/src/assistant/access.ts`, `admission.ts`, `service.ts` mới | AI-only access policy, idempotency/reservation/settlement/UNKNOWN, orchestration và capability |
| `functions/src/assistant/retrieval.ts` mới | Public-only source resolver, publication state/revision/locale/limit, citation allowlist |
| `functions/src/index.ts` | Hunk nhỏ thay fail-closed flow bằng service có flag mặc định đóng; owner backend/CI duyệt bàn giao trước |
| `apps/web/src/features/Assistant.tsx`, `Assistant.module.css`; `assistant-client.ts` mới | Đọc stream/event, transcript trong phiên, citation links, stop/recovery/accessibility; giữ phong cách Feedcode dark/mint |
| `tests/unit/assistant-*.test.ts`, `tests/integration/assistant-*.test.ts`, `tests/e2e/assistant-*.spec.ts` mới | Contract/parser/service/retrieval/quota/concurrency/browser tests có ý nghĩa |
| `firestore.rules`, `firestore.indexes.json` nếu thực sự cần | Backend-only ledger mặc định deny; chỉ thêm index/TTL khi thiết kế truy vấn chứng minh cần. Không mở history cho client ở MVP |
| `config/production-config-contract.json`, `scripts/release/*`, manifests/lock nếu cần | Owner CI thêm config/secret binding/closed bootstrap/readback; không sửa trực tiếp trong task nghiên cứu |
| ADR 002, AI runbook, product-content review | Cập nhật đúng trạng thái đã đạt; kiểm tra chuỗi VI/EN trong UI và đủ 8 nguyên tắc Product Language Gate |

Không xóa Gemini dependency/provider trong MVP chỉ để cleanup; xem xét sau khi impact/dependency owner xác nhận. Không đổi schema progress, grader, user identity, hosting hoặc runner.

## 7. Các bước nghiệm thu và rollout

1. Chốt edition/region/quyền dùng API, ngân sách AI hàng tháng và ngân sách eval. Không coi chọn Qwen là cho phép phát sinh chi phí bất kỳ.
2. Sau approval scope: contract + local adapter fake → quota/retrieval/service → UI. Test trên runtime riêng hoặc lane đã nhận ACK, không restart/reseed runtime của các chat khác.
3. Test invalid input, unauthorized/App Check, cross-user, request UUID reused với payload khác, concurrent duplicate, quota cạn, malformed SSE, 401/429/5xx, stream đứt, timeout/abort sau inference, usage thiếu, logout/route switch. Không retry provider khi không rõ đã tiêu phí.
4. Retrieval tests: unpublished/stale revision, forged source ID, citation ngoài corpus, hidden oracle, document prompt injection, mixed locales. Không để model tự quyết định quyền đọc.
5. Controlled provider eval sau duyệt: đề xuất 60 prompt VI/EN phân tầng giải thích DSA, AI Builder, thiếu nguồn, adversarial và lỗi. Hai lượt baseline để kiểm tra ổn định. Báo n, TTFT/total p50/p95, token usage, actual billing khi có, lỗi và rubric giáo viên; không kết luận chất lượng chỉ từ demo đẹp.
6. Proposed acceptance: 100% security/ownership/citation-ID tests pass, không có leak/forged verdict; >=90% câu hỏi answerable đạt rubric đúng và có nguồn phù hợp; thiếu nguồn phải nói thiếu. Chưa cam kết latency threshold trước baseline. Test UI desktop/mobile VI/EN, keyboard, screen reader/live region, reduced motion, phân biệt partial/final.
7. Pilot production riêng AI sau source/config freeze, real Auth/App Check + provider usage readback, budget alert/kill switch và rollback drill. Mở public chỉ khi gate và quyền thương mại đạt. Rollback đóng admission mới, hủy best effort request đang chạy và reconcile usage; không xóa ledger để che chi phí chưa rõ.

Giai đoạn tiếp theo mới nối mentor/agent của AI Builder Workspace, tools và project artifacts. Giữ grader độc lập; RAG semantic/vector store chỉ thêm khi eval cho thấy retrieval đơn giản chưa đủ. Subscription/lifetime pricing cần đo chi phí thực và entitlement plan riêng; không hứa AI vô hạn trong gói mua một lần.

## 8. Review và báo cáo phạm vi nghiên cứu

Planning review cycle 1 phát hiện: (a) Personal Pro không phù hợp backend nhiều người dùng; (b) thay model không đủ vì UI bỏ response và contract chưa nối; (c) quyết định runner cũ đã được thay thế; (d) cancel UI không dừng inference; (e) retrieval corpus có thể chứa nội dung chưa publish. Plan đã đưa các giới hạn và biện pháp tương ứng vào scope.

Planning review cycle 2: đối chiếu source, sessions, FAQ live và các file dự kiến; giữ rõ đề xuất/chưa triển khai. Không còn khẳng định Personal được dùng cho SaaS, không coi Team tự động có quyền resale, không dùng approval Profile/runner để mở AI. Verdict: **PASSED_FOR_CONDITIONAL_PLANNING**, không phải final implementation review pass.

Acceptance research: code trace DONE; 7 phiên liên quan đọc DONE; policy live check DONE; impact/implementation plan DONE; edition/budget/approval PENDING. Application edits, tests/build/browser/provider/deploy: **NOT_RUN**. Final implementation review: **NOT_APPLICABLE — chưa implementation**, sẽ bắt buộc sau scope được duyệt. Production AI: **NOT_READY**.

Chỉ tạo tài liệu nghiên cứu/manifest; index refresh có cập nhật metadata local. Không mua gói, không gọi model tính phí, không đọc secret, không sửa sản phẩm, không gửi message cho chat khác. Token usage và billed cost: **Unavailable**. Memory candidates: **None**; không cập nhật memory.
