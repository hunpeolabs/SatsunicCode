# Studio giai đoạn 2 — kế hoạch triển khai

**SATSCODE-STUDIO-P2-v1 · PROPOSED · 2026-10-10**

Mục tiêu: các mục còn lại trong navbar có chức năng thật, dữ liệu được lưu và kiểm tra quyền ở server; dùng chung khung Studio và component giai đoạn1. Đây là kế hoạch thay đổi hệ thống để duyệt trước khi sửa mã. Giai đoạn1 đã được kiểm thử riêng; chưa có chức năng giai đoạn2 nào được triển khai bởi tài liệu này.

## 1. Hiện trạng đã đối chiếu

Gate trước phân tích READY; chi tiết nguồn tại studio-phase2-intelligence.md. Base d72dfb0605416752da8590206e33a932a673e9c0, giữ nguyên WIP giai đoạn1 và ảnh ngoài phạm vi.

| Mục | Hiện tại | Phần còn thiếu |
| --- | --- | --- |
| Bài học, DSA, roadmap | Studio có lưu/duyệt/xuất bản/phục hồi | Dùng lại; bổ sung liên kết project/lab và chính sách theo phiên bản |
| Trang chủ/hướng học | Danh sách và vị trí viết trong mã | Cấu hình có preview, duyệt, phiên bản và reader thật |
| Dự án & bài thực hành | Trang chờ | Biên soạn, learner làm/nộp, rubric/feedback, nộp lại và lịch sử |
| Phỏng vấn | Trang chờ | Ngân hàng đề và mẫu phỏng vấn riêng theo tổ chức; chưa phải phòng phỏng vấn trực tiếp |
| Công ty/đánh giá/báo cáo | Có backend/domain, màn duyệt riêng | Quản lý trong Studio, phân trang/lọc server, quyền riêng, hiển thị đúng tác động |
| Thu nhập | Có chuẩn hóa và public snapshot bảo vệ riêng tư | Màn duyệt riêng có quyền riêng; không lộ raw qua quyền duyệt chung |
| Tiến độ | Người học xem dữ liệu mình, DSA allowlist cố định | Theo dõi enrollment/evidence mới đúng phiên bản, hỗ trợ theo yêu cầu có phạm vi |
| Tài khoản/đội ngũ | Đăng nhập và grant Studio được seed/admin ngoài UI | Đề xuất/cấp/thu hồi/gia hạn quyền có kiểm soát, nhật ký |
| Tệp/nhập dữ liệu/vận hành | Prototype hoặc script local | Tệp riêng có provenance, nhập nháp có dry-run, job trạng thái thật, audit tra cứu |

Các bản cũ, bookmark, nháp code và tiến độ hiện có phải tiếp tục đọc được. Không biến tự học thành kết quả đã được chấm; không đưa salary/review vào hồ sơ học viên.

## 2. Phạm vi nghiệm thu

Tất cả nhóm dưới đây thuộc giai đoạn2. Chia thành các đợt kỹ thuật để kiểm tra, không gọi hoàn thành khi mới có sidebar hoặc form chưa nối DB.

### A. Khung chung và quyền theo từng việc

Sidebar: Tổng quan; Nội dung; Dự án & bài thực hành; Phỏng vấn; Công ty & đánh giá; Thu nhập; Hỗ trợ học viên; Trang chủ; Tệp & nhập dữ liệu; Đội ngũ; Nhật ký & vận hành. Chỉ hiện mục được cấp quyền, endpoint vẫn kiểm tra lại quyền hiện tại.

Giữ `studioAccess` và ba vai trò biên tập hiện tại. Thêm grant quản lý riêng với quyền theo module và phạm vi track/org; không tự mở rộng grant cũ. Thêm `getStudioCapabilities` cho shell mới, giữ response/API `getStudioSession` cũ để tương thích. Quyền biên tập không mặc nhiên đọc lương, câu hỏi riêng hay dữ liệu hỗ trợ. Quyền quản trị tổ chức không đọc raw salary/review.

Tổng quan mở rộng bằng biểu đồ trạng thái nội dung/project, hàng chờ theo loại và sơ đồ luồng soạn → duyệt → xuất bản có thể mở danh sách tương ứng. Chỉ tổng hợp dữ liệu trong scope được phép, có nguồn/thời điểm cập nhật, bảng dữ liệu thay thế cho chart và trạng thái thiếu dữ liệu. Không giả xu hướng nếu chưa có chuỗi thời gian; không đưa số lượng raw salary, danh tính học viên hay câu hỏi riêng vào dashboard chung. Endpoint tổng quan dùng projection có giới hạn và kiểm tra capability; không tải toàn bộ collection vào browser.

Mọi command: actor từ Auth → grant/membership hiện tại → scope/action → schema/giới hạn → receipt/revision → invariant nghiệp vụ → transaction → audit + kết quả đã lưu. Không tin role/owner do client gửi. Quyền bị thu hồi có hiệu lực từ request tiếp theo, kể cả replay. Thao tác quan trọng yêu cầu đăng nhập gần đây; token cũ không thay cho grant hiện tại.

### B. Dự án & bài thực hành: trọn luồng người soạn và người học

Dùng form5bước: Thông tin → Nội dung → Cấu trúc → Xem trước → Gửi duyệt. Trong Cấu trúc có tabs: Mốc hoàn thành / Tệp khởi đầu / Tiêu chí chấm. Trường riêng: mục tiêu, hướng dẫn môi trường, repo tham khảo HTTPS, tệp khởi đầu dạng text có giới hạn, milestone, rubric với mức mô tả hành vi và `Chưa quan sát được`. Không ép nhập ví dụ DSA vào project.

Giữ luồng tác giả → người khác duyệt → xuất bản đúng phiên bản → reader /projects và /projects/:slug. Nội dung project/lab liên kết được từ roadmap; dependency luôn ghim vào phiên bản đã duyệt.

Người học bắt đầu một phiên bản cụ thể, lưu tiến độ mốc tự khai, nộp artifact/repo+commit kèm bằng chứng từng mốc. Có danh sách lần nộp, kết quả rubric và phản hồi; nộp lại tạo attempt mới. Người có quyền điều phối project phân công/đổi reviewer bằng command có expectedRevision. Server kiểm tra quyền hiện tại của cả người điều phối và reviewer, cùng track/org scope, thời hạn và reviewer không phải người nộp; learner không tự phân công. Reviewer chỉ đọc/chấm attempt được phân công khi quyền còn hiệu lực. Điểm/feedback ghi bản mới, không sửa lịch sử. Không tự chạy repo, URL hoặc mã nộp.

Mỗi phiên bản project phải có completion policy được duyệt, ánh xạ từng milestone/outcome/skill tới tiêu chí bắt buộc. Kết quả tiêu chí gồm Đạt / Đạt một phần / Chưa đạt / Chưa quan sát được. Hoàn tất form chấm chỉ kết thúc lượt review, không có nghĩa người học đã đạt. Chỉ tạo human-reviewed evidence cho outcome cụ thể khi mọi tiêu chí bắt buộc của outcome đều Đạt và artifact bắt buộc đã ready, xác minh hash. Chưa quan sát được ở tiêu chí bắt buộc không tạo evidence; ở tiêu chí tùy chọn giữ unknown, không đổi thành0. Không suy ra mastery toàn roadmap từ một project.

Evidence ghim assignmentVersion, rubricVersion, policyVersion, attemptId, artifact hash, reviewer, thời điểm chấm và outcome/skill cụ thể. Sửa kết quả phải tạo review mới có supersedesReviewId; evidence thay thế có supersedesEvidenceId. Transaction cập nhật projection hiện hành thành superseded/revoked khi cần, giữ nguyên bản gốc và audit; từ chối correction stale/trùng. Progress chỉ đọc evidence hiện hành còn hiệu lực, lịch sử vẫn xem được với trạng thái rõ.

### C. Phỏng vấn: biên soạn riêng theo tổ chức

Ngân hàng câu hỏi và mẫu phỏng vấn riêng trong org scope. Form5bước tương tự nhưng preview riêng; tabs Vòng phỏng vấn / Câu hỏi / Tiêu chí chấm. Có vị trí, cấp độ, thời lượng, ngôn ngữ, tài liệu/công cụ được dùng, chính sách AI và điều chỉnh hỗ trợ.

Question và rubric riêng không dùng publicStudioContent/publicStudioVersions, không đi vào tìm kiếm công khai, seed public, homepage, roadmap hoặc portfolio. Template ghim question/rubric revision; duyệt và phát hành nội bộ cần người khác. Membership phải còn hiệu lực ngay tại request; orgId từ client chỉ là lựa chọn tài nguyên, không là quyền.

/interview-board và /org trở thành workspace đọc/quản lý tài liệu được phép; người chưa có quyền thấy đăng nhập hoặc trạng thái không có quyền. Không hiện nút bắt đầu phòng, lịch, mời candidate hay đánh giá tuyển dụng khi các service đó chưa có. Live session/candidate assignment/CRDT/audio/video/AI vẫn thuộc giai đoạn3.

### D. Công ty, đánh giá, báo cáo và thu nhập

Tách bảng công ty/đánh giá/báo cáo/thu nhập, lọc kind/status và cursor phía server. Detail có Nội dung / Tác động / Lịch sử; decision ghi lý do người đóng góp sẽ đọc. Dùng lại schema và transition `runCommunity`, review aggregate, salary aggregate và logo publication; không viết một bộ logic duyệt khác.

Thêm adapter quyền quản lý đọc grant hiện tại trong cùng transaction; endpoint moderator cũ tiếp tục hoạt động qua quyền hiện tại, nhưng claim cộng đồng đơn lẻ không còn tự cho đọc salary raw. Salary cần quyền riêng mới. Đây là thay đổi truy cập có chủ đích; phải có regression cho moderator cũ, reviewer mới, revoked grant và replay. Không tạo default quyền mới cho người đã có claim.

Duyệt báo cáo là chấp nhận xử lý và có thể gỡ review, không gọi là xuất bản báo cáo. Thu nhập duyệt xong hiển thị riêng trạng thái quyết định và trạng thái snapshot thực tế. Giữ10người khác nhau, cohort không chồng, rounding/tuần/10thành viên thay đổi, unknown bonus/gross-net/currency; không cung cấp query/export tái dựng nhóm nhỏ. Không phát raw counts qua dashboard chung.

Logo: dùng staged storage hiện có, thêm trạng thái đối chiếu nếu DB đã lưu mà công khai tệp chưa xác nhận. Retry cùng request và xác minh trạng thái tệp, không báo thất bại giả rồi tạo yêu cầu mới. Không có xóa/merge công ty đã xuất bản khi chưa giải quyết dependency.

### E. Tiến độ và hỗ trợ học viên

Enrollment mới ghim content/roadmap version, node IDs và policy version. API learner mới bổ sung bên cạnh dsa-v1 cũ; không mở rộng permissive rules cho arbitrary challenge revision. Self-reported status tách human-reviewed evidence từ project, chỉ dùng completion policy và chuỗi supersession ở mục B; không dùng trạng thái review hoàn tất làm kết quả đã đạt. /progress đọc cả dữ liệu cũ và mới với nhãn đúng nguồn; xuất bản lại không viết đè lịch sử.

Người học mở yêu cầu hỗ trợ từ tài khoản mình; server lấy UID, không nhận owner tùy ý. Staff chỉ xem case được phân công, grant còn hiệu lực và dữ liệu allowlist cần cho vấn đề: phiên bản học, trạng thái mốc, thời điểm cập nhật, lỗi được người học gửi. Không đọc mã nháp, raw salary/review, private questions hay đăng nhập thay người học. Case mới vào hàng chờ chưa phân công. Quyền điều phối hỗ trợ chỉ đọc triage projection gồm mã case, loại vấn đề, track/phiên bản, thời điểm và trạng thái; không có nội dung riêng/UID trong bảng chung. assign/reassignSupportCase có expectedRevision, kiểm tra người điều phối và người nhận còn quyền, đúng scope và hạn truy cập. Chỉ người đã nhận mới đọc chi tiết; đổi người nhận thu hồi quyền người cũ từ request tiếp theo. Người học xem trạng thái, phản hồi và người phụ trách được hiển thị; không thấy ghi chú nội bộ. Có lý do, hạn truy cập, note và close/reopen có revision/audit. Không sửa verdict/điểm hay đánh dấu mastery bằng tay; anomaly là việc cần kiểm tra, không phải kết luận gian lận.

### F. Trang chủ và hướng học

Registry hướng học và cấu hình featured/order/nav dùng draft→review→publish→restore. Public config chỉ chứa labelVI/EN, thứ tự và liên kết allowlist tới nội dung đã xuất bản; không chứa HTML/script hay URL ngoài tùy ý. Preview dùng cùng component public. Track chưa có reader/nội dung khả dụng không được gắn nhãn sẵn sàng. Giữ DSA và fallback hiện tại khi config chưa có/lỗi; không ghi lại6track hay lịch sử người học.

### G. Tệp và nhập dữ liệu

Tệp có owner, scope, quyền sử dụng, MIME/size/hash, trạng thái staging/ready và tham chiếu. Luồng upload riêng qua backend; giới hạn ban đầu đề xuất2MiB, chỉ text/PNG/PDF đã kiểm tra signature; không nhận ZIP/HTML/SVG, không thực thi nội dung. Artifact riêng chỉ đọc qua callable kiểm tra owner/reviewer hiện tại; không URL public lâu dài. Chỉ asset public đã duyệt mới được public projection tham chiếu. Storage và DB không atomic: chỉ submit khi ready, retry xác minh hash; trạng thái chưa rõ không coi đã hoàn tất. Không tự dọn dữ liệu production; retention/deletion cần quyết định riêng trước activation.

Import: chọn loại → fileJSON có schema/nguồn → dry-run → bảng hợp lệ/trùng/lỗi → xác nhận đúng input hash → nhập vào nháp qua domain command. Đề xuất tối đa50record/200KiB/lần, batch10, cursor/job progress, request ID mỗi record và không ghi lặp khi resume. Input hoặc dependency đổi phải dry-run lại. Không import quyền, điểm, câu hỏi riêng vào public, raw salary, metadata owner hoặc ghi thẳng public projection. Metadata tham khảo450đề chỉ đọc, giữ nguồn; không nhập statements từ nguồn ngoài khi chưa có quyền.

### H. Đội ngũ và vận hành

Bảng tài khoản theo phạm vi, quyền, ngày hết hạn và trạng thái; form chọn việc được làm, hướng học/tổ chức, thời hạn, lý do. Đề xuất đổi quyền bất biến, ghim target/action/scope/expiry/expectedRevision. Người có quyền quản trị độc lập duyệt; người đề xuất, người duyệt và người được đổi quyền phải khác nhau cho quyền đặc biệt. Chặn cấp vượt quyền được phép ủy quyền, vượt scope/thời hạn. Kiểm tra lại quyền người duyệt cả lúc quyết định và lúc áp dụng.

Tập quản trị viên hợp lệ được tính theo từng scope từ grant đang hoạt động, chưa hết hạn và có quyền duyệt tương ứng. Transaction đọc policy/registry và các grant liên quan; sau thay đổi chủ động phải còn ít nhất hai người quản trị hợp lệ để duyệt độc lập. Đổi quyền quản trị đặc biệt cần đủ ba danh tính khác nhau cho đề xuất/duyệt/target. Không dùng số record trong registry làm bằng chứng còn người quản trị. Concurrent revokes được serialize qua policy revision.

Grant có thể tự hết hạn: hiển thị cảnh báo trước hạn và trạng thái thiếu người duyệt; không tự gia hạn hoặc nâng quyền. Nếu quorum còn dưới hai, các command đổi quyền fail closed; thao tác nội dung vẫn theo grant hiện tại của từng người. Bảo vệ tại command không bảo đảm grant tồn tại sau ngày hết hạn. Bootstrap/recovery cần runbook đặc quyền được duyệt riêng, owner xác định, readback và audit; không có nút tự cấp admin. Production activation cần đủ approvers hiện hành, theo dõi expiry và recovery owner. Local dùng ít nhất ba danh tính giả.

Quản lý tài khoản đã tồn tại; có link nhận quyền nội bộ được sao chép thủ công sau phê duyệt, không gửi email cho người thật. Token chỉ lưu hash, dùng một lần, có hạn/thu hồi; redemption yêu cầu đúng tài khoản Auth đã chỉ định và kiểm tra lại proposal/grant/quorum hiện tại, không mở rộng phạm vi đã duyệt. Link không cấp quyền đọc tài nguyên trước redemption. Không tự thay custom claims người dùng production.

Nhật ký lọc module/action/date với cursor, actor phù hợp quyền; không nối private contributor vào learner/support. Vận hành đọc flag/capability/job/import thật, ghi nguồn/thời điểm/môi trường; configured không có nghĩa verified. Provider thiếu kiểm chứng hiển thị Chưa xác minh; không giả tình trạng khỏe, không editor cho secret/billing/quota provider, không nút chạy runner/AI.

## 3. Component và UI flow dùng lại

Dùng lại Studio shell/tokenCSS, Field/useWords, library pagination, state/error presentation, ContentView và các guard mất dữ liệu. Tách từ editor hiện có chỉ phần thật sự dùng chung: EditorFrame/stepper, StepErrors, SaveStatus, VersionHistory, PublishedContentPicker, useRevisionCommand. Mỗi domain giữ form/validator riêng. Không tạo generic JSON editor hoặc mega-component nhận hàng chục cờ.

Bảng dùng một DataTable với column metadata, row actions, loading/error/empty/pagination và mobile cards cùng semantics. Detail dùng tabs; form dài dùng stepper; xác nhận chỉ tại thao tác có hậu quả. Nhãn: Lưu nháp, Gửi duyệt, Yêu cầu sửa, Xuất bản, Nộp bài, Gửi phản hồi, Gia hạn quyền, Thu hồi quyền. Không lộ hash/receipt/enum nội bộ ở tác vụ thường ngày. Mọi success phải sau DB acknowledgment; giữ input khi lỗi, thử lại request chưa rõ, so sánh revision mới, cảnh báo Back/refresh chưa lưu.

```mermaid
flowchart LR
 N[Chọn mục Studio] --> L[Bảng có lọc và phân trang]
 L --> E[Form theo loại]
 E --> S[Lưu nháp]
 S --> R[Người khác duyệt]
 R -->|Yêu cầu sửa| E
 R --> P[Xuất bản hoặc phát hành riêng]
 P --> U[Reader đúng quyền và phiên bản]
 U --> H[Lịch sử và phục hồi]
```

```mermaid
flowchart TD
 UI[UI + schema chung] --> API[Callable kiểm tra Auth]
 API --> G[Grant hiện tại + org/track/case scope]
 G --> T[Transaction revision/receipt/invariants]
 T --> C[Canonical private + audit]
 T --> PUB[Projection công khai allowlist]
 C --> JOB[Upload/import job có đối chiếu]
 JOB --> CONF[Kết quả xác nhận hoặc chưa rõ]
 PUB --> READER[Public reader]
 C --> PRIVATE[Private reader kiểm tra quyền]
```

## 4. Dữ liệu và API dự kiến

Đây là hợp đồng dự kiến để duyệt, không phải API đã có. Input strict, string/array/byte budgets, page20 với cursor ổn định, requestId/expectedRevision cho mutations. Timestamps server; createdBy/owner bất biến; public projections không chứa private actor.

| Miền | DB riêng / projection | API dự kiến |
| --- | --- | --- |
| Quyền | studioManagementAccess, studioAccessRequests, studioAccessPolicy, audit/receipts | getStudioCapabilities, listStudioStaff, proposeStudioAccess, decideStudioAccess, create/redeem/revokeStudioAccessLink |
| Project/lab | authored revisions + safe public versions; users/uid/projectWork, attempts/reviews/evidence | project draft commands dùng publication core; beginProject, saveProjectMilestones, submitProjectAttempt, assignProjectReviewer, reviewProjectAttempt, listOwnProjectWork |
| Phỏng vấn | organizations/orgId/members, privateQuestions/versions, templates/versions; không public | list/get/changeInterviewMaterial, validate/review/releasePrivateTemplate |
| Cộng đồng | canonical collections hiện có + moderation grant/audit | listStudioCommunity, getStudioCommunityCase, changeStudioCommunity dùng transition hiện có |
| Hỗ trợ | supportCases/caseId + scoped notes/audit; private safe progress projection | openOwnSupportCase, listSupportTriage, assignSupportCase, listAssignedSupportCases, getSupportCase, changeSupportCase |
| Homepage/track | studioSiteConfig revisions, publicSiteConfig/current + immutableversions | get/change/review/publish/restoreSiteConfig, public reader |
| Tệp/import | studioAssets, staged Storage, studioImports/rows/results | upload/getScopedAsset, dryRunStudioImport, applyStudioImportBatch, getStudioImport |
| Vận hành | bounded audit/job/capability projections | listStudioAudit, getStudioOperations |
| Versioned progress | users/uid/studioEnrollments/version + selfStatus; project evidence server-only | enrollPublishedRoadmap, changeOwnPublishedProgress, getOwnVersionedProgress |

Ghi project/lesson/challenge/roadmap dùng một core transaction cho revision/receipt/publication/audit, policy từng loại tách riêng. Private interview/access/support dùng service riêng, chỉ dùng chung authorization/receipt utilities. Không đẩy mọi miền vào một collection hoặc endpoint CRUD không phân quyền.

## 5. Tác động theo file và function

| File/module | Thay đổi cụ thể | Cần bảo toàn |
| --- | --- | --- |
| domain/studio.ts; NEW studio-projects.ts, studio-management.ts, studio-interviews.ts, studio-site.ts | typed schema/validators, project/lab kinds, rubric/policy, grants/org scopes, site config | input/record/publication cũ tiếp tục parse; không đưa private field vào public type |
| contracts/progress.ts; NEW project/support contracts | versioned learner contracts bổ sung | request cũ/status/activePlan giữ nguyên |
| functions/studio.ts; NEW studio-core.ts, studio-access.ts | tách grant/receipt/revision utilities, extend publication policies, capabilities | expectedRevision, current grant on replay, immutable public versions |
| NEW functions/studio-projects.ts, studio-interviews.ts, studio-support.ts, studio-site.ts, studio-assets.ts, studio-import.ts, studio-operations.ts | domain-specific callable/transactions/pagination | boundedqueries, deny default, no external I/O in transaction |
| functions/community.ts, company-logo.ts, progress.ts, index.ts | reuse transitions với current authorization adapter; typed filtered queue/detail; logo reconcile; additive progress endpoints/exports | legacy learner APIs/aggregateprivacy; no generic moderator salary access |
| studio/Studio.tsx, api.ts, ui.tsx, StudioEditor.tsx, StudioLibrary.tsx, ContentView.tsx, StudioOverview.tsx, studio.css | capability navigation, extract named shared components/hooks, module screens, safe new kinds/counters | dirty guard, phase1three-type flow, concise VI/EN and public/private split |
| NEW studio/components/*; module screens Projects/Interviews/Community/Salary/Support/Site/Assets/Access/Operations | reusable table/stepper/detail/recovery; domain-specific fields | no placeholder action or sample metrics |
| App.tsx; Homepage.tsx; SiteChrome.tsx; TrackSwitcher.tsx; NEW ProjectCatalog/ProjectDetail/ProjectWork/InterviewWorkspace | real public/private route consumers, reviewed config, learner submit/review flow | all existing routes, login/menu/mobile, DSA fallback |
| Progress.tsx, Account.tsx; domain/progress.ts | additive versioned progress and own support entry | no arbitrary UID access/verdict edits; preserve legacy drafts/bookmarks |
| firestore.rules, firestore.indexes.json, storage.rules | deny private resources, allowlisted public projection and bounded indexes | defaultdeny, existing ownership and logo rules; no arbitrary revision regex |
| scripts/studio-*.mjs; NEW phase2fixture/import fixtures | named local synthetic3+roles/twoorgs, dry-run/readback | hard localproject/host guard, no production migration |
| tests/unit, integration, rules; phase2config; browser evidence | new contracts + phase1regression + adversarial matrix below | no resetting shared DB or unrelated WIP |
| docs/plans/design/evidence/operations | currentcandidate/diagrams/schema/permissions/contentreview/rollback | clear local vs provider/production evidence |

No dependency/framework/package-lock/CI/billing/infra change planned. Generated lib/dist updated only through build. New nested AGENTS overrides must be checked before edit.

## 6. Thứ tự triển khai và kiểm thử

1. **Nền tảng dùng lại:** capability/schema/access adapter và component extraction; chạy toàn bộ phase1regression trước khi thêm module.
2. **Project/lab + learner:** author/review/publish/public read; begin/save/refresh/submit/assigned reviewer/feedback/resubmit/evidence; verify hash/version/readback.
3. **Phỏng vấn riêng:** hai tenant, ngân hàng đề/template/release, membership revoke và private preview; quét public output không có private questions/rubrics.
4. **Cộng đồng/thu nhập:** Studio queues/detail/decision/appeal/history/public impact, logo partial outcomes, salaryprivacy9/10/differencing; compatibility oldmoderation.
5. **Hỗ trợ/trang chủ/tệp/import/đội ngũ/vận hành:** case scope, reviewedconfigreader, boundedstorage/importresume, two-person access/no-self-elevation/last-admin, factualdashboard.
6. **Nghiệm thu thống nhất:** typecheck/build/unit/integration/rules; browser mỗi module từ UI đến DB và reader; review→fix→verify→freshreview; source/evidence hashes, contentinventory/eightprinciples, report.

### Ma trận bắt buộc

- Anonymous/unauthorized deny; role/expiry/revocation trên đọc, ghi và replay; hai org/track/case cách ly; account switch không giữ private state.
- Request trùng cùng payload chỉ một kết quả; khác payload bị từ chối; hai ghi cùng revision chỉ một thành công; lỗi mạng giữ input và retry đúng request.
- Private question/rubric/owner/salary không có trong public document, bundle/seed/search/homepage/portfolio; thử SDK get/list/write trực tiếp.
- Project artifact thiếu/not-ready/quá size/MIMEgiả/cross-owner, rubric/policy sai revision, selfreview/selfassignment/cross-scope assignment; mandatory NOT_OBSERVED/PARTIAL không mint evidence, optional unknown; resubmit và correction supersede/revoke đúng outcome, không sửa evidence cũ.
- Published dependency đổi sau preview buộc xem lại; publish không chiếm legacyslug; restore không đổi learner enrollment/evidence đang ghim.
- Salary9/10distinct, duplicateowner, annual/monthly12/13, target/unknownbonus, currency/gross-net, weeklysnapshot/differencing, approvebutaggregateunchanged.
- Grant tự cấp/vượt scope/hết hạn/replay, concurrent revokes, natural expiry làm mất quorum, approver bị revoke giữa đề xuất/duyệt/áp dụng, ba danh tính độc lập cho quyền đặc biệt; recovery không tự cấp; link used/expired/revoked/wrongrecipient và revoked proposal.
- Import dry-run changedhash/expired/dependencychanged, invalidrows, batchretry/crash/resume, nodirectpublicwrites và visible succeeded/failed/unknown.
- StorageDBpartialstates được đối chiếu; không labelready khi chưa kiểm tra bytes/hash; publicasset chỉ từ approvedrevision.
- Support triage tối thiểu, assign/reassign đúng scope/revision, người cũ mất quyền; unassigned/expired/wronguser; noPIIjoins; readselfreport không mintverifiedevidence.
- Mobile390/tablet768/desktop1280, VI/EN, light/dark, keyboard/labels/focus/inlineerrors/Back; trạng thái empty/loading/partial/error/conflict/forbidden/pending/success. Axe cho view mới khi công cụ cho phép; trường hợp chưa chạy phải ghi rõ.
- Existing graph/practice/lesson/progress/account/community regression, typecheck/build, schema/index/rules và actualproductionconfig gaps.

## 7. Rủi ro, lựa chọn và vận hành

Rủi ro cao: cấp quyền, raw salary, bank phỏng vấn, artifact/private learner data. Giảm bằng grant trực tiếp hiện tại, org/case scope, projection riêng, hai người duyệt quyền, deny-default và negative tests. Rủi ro trung bình: tách component/core làm lệch phase1; giữ fixture/candidatebaseline và regression từng đợt. Storagepartial/import/concurrency dùng state machine, receipts, bounded jobs và readback. Queries20/page, job50rows, listeners cleanup, no allDBbrowser scans. Không log payload nhạy cảm.

Alternatives: thêm từng màn với backend riêng gây lặp/khác invariants; thay toàn bộ thành genericCRUD làm mất ranh giới. Chọn shared UI/utilities và per-domain service. Không dependency mới hoặc thayframework. Rich visual graph editor, full-textsearch, execution/AI/live interview và provider notifications không thuộc pha2 này.

Deploy/production không được ủy quyền bởi plan. Local/emulator trước; review deployment artifact/rules/indexes/Storage/Functions/Hosting riêng. Activation theo module sau target acceptance, currentgrants và realAppCheck. Rollback tắt capability/moduleflag/reader mới, giữ immutableversions/drafts/audit/attempts/evidence; không xóa dữ liệu hoặc sửa lịch sử. Không tự seed/backfill production.

Owner quyết định trước activation: staff/org thật và bootstrap approvers; retention/deletionpolicy cho artifacts/support; supportaccess duration; ngân sách/SLO và providerconfig. Local dùng dữ liệu giả được đặt tên rõ; các limit kỹ thuật nêu trên là đề xuất để duyệt, không tuyên bố là chính sách công ty hiện có.

## 8. Gate duyệt

Cần duyệt **SATSCODE-STUDIO-P2-v1** trước khi sửa app/functions/domain/contracts/rules/Storage và behavior tests. User yêu cầu tiếp tục pha2 đã xác định mục tiêu; phase2 thêm quyền, private bank, artifact và learner evidence chưa có trong approval pha1 nên cần duyệt bản tác động cụ thể này theo repo.

Sau duyệt: ghi approvalrecord với planID, scope/paths/constraints, triển khai lần lượt toàn bộ các nhóm trên, kiểm thử và finalreview như pha1. Không dùng duyệt plan làm quyền deploy, gửi tin hay cấp quyền người thật.

Trạng thái hiện tại: phân tích/plan đã tạo; application implementation NOT_STARTED; phase2 tests NOT_RUN; production NOT_READY. Token/cost Unavailable. PR/Jira/deploy: None. Memory candidates: None.
