# Bằng chứng phỏng vấn AI và kiểm định bài thực hành Feedcode

Ngày kiểm tra: 2026-10-14. Phạm vi: source curriculum, nguồn doanh nghiệp công khai và đề xuất quality validation. Đây không phải nghiên cứu thị trường định lượng hoặc xác nhận hợp tác tuyển dụng.

Hướng AI-assisted practical interview có bằng chứng trực tiếp. Bộ 14 node và Mini Helpdesk của Feedcode là nội dung được thiết kế để luyện các năng lực tương ứng; chưa phải đề thi doanh nghiệp hay bộ đánh giá đã được employer validation. Mapping 14/14 chỉ chứng minh coverage theo roadmap, không chứng minh hiệu quả học hoặc khả năng dự đoán tuyển dụng.

## Doanh nghiệp thực sự sử dụng hình thức nào

| Nguồn chính thức | Điều được xác nhận | Giới hạn và tác động tới Feedcode |
| --- | --- | --- |
| [Canva, 11 Jun 2025](https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews/) | Công bố kỳ vọng dùng AI trong phỏng vấn kỹ thuật cho Backend/ML/Frontend; mô tả competency AI-Assisted Coding và đề thực tế cho backend/frontend | Không xác nhận đề Mini Helpdesk, mốc 60/90 phút của Feedcode, certification hoặc mọi vòng phỏng vấn đều giống nhau |
| [Canva interviewer guide, 20 Oct 2025](https://www.canva.dev/blog/engineering/ai-interview-success/) | Interviewer mô tả đánh giá problem-solving, technical ownership và AI collaboration; ứng viên cần giải thích quyết định và phần cần làm thêm cho production | Đây là căn cứ xây rubric theo năng lực, không sao chép đề hoặc coi proxy rubric của Feedcode là rubric nội bộ Canva |
| [Anthropic engineering, 21 Jan 2026](https://www.anthropic.com/engineering/AI-resistant-technical-evaluations) | Tác giả mô tả take-home performance engineering dùng AI được cho phép riêng, thời hạn chuyển từ 4 giờ xuống 2 giờ; thách thức tạo tín hiệu khi model mạnh lên | Một bài/nhóm cụ thể; hướng dẫn chung take-home vẫn không AI trừ khi ghi khác. Không khái quát Anthropic cho AI trong mọi vòng |
| [OpenAI interview guide](https://openai.com/interview-guide/) | Có pair coding/take-home/tests; luật AI tùy vòng, có vòng cho phép và vòng kiểm tra độc lập | Phỏng vấn thử cần preset luật rõ, không quảng cáo một luật đúng cho mọi công ty |

Các nhà cung cấp như [CodeSignal](https://codesignal.com/blog/introducing-ai-assisted-coding-assessments-interviews/) và [Probe](https://www.probeinterview.com/) chứng minh có công cụ cho AI-assisted/timed assessment. Trang sản phẩm không tự chứng minh doanh nghiệp khách hàng cụ thể đã áp dụng, mức độ phổ biến hoặc hiệu quả dự đoán tuyển dụng. Bằng chứng Canva/Anthropic ở trên mạnh hơn cho câu hỏi doanh nghiệp thực sự dùng.

Không tìm được bằng chứng từ các nguồn này rằng chuẩn chung là tạo một hệ thống production hoàn chỉnh trong vài phút. Có yêu cầu chất lượng code, kiểm chứng và giải thích trade-offs; readiness thực tế còn cần vận hành/security/load/rollback evidence. Khi mô phỏng, nêu rõ phạm vi và điều kiện nghiệm thu của bài.

## Nguồn nội dung và quyền tác giả

| Lớp nguồn | Nguồn thực tế | Giá trị và ranh giới |
| --- | --- | --- |
| Curriculum đang có | `packages/domain/src/ai-builder-catalog.ts`, `content/original/ai-builder/pilot.ts`, `curriculum.json` | Stage/lesson/lab do Feedcode viết, có trace đến nguồn; không phải curriculum chính thức của doanh nghiệp tuyển dụng |
| Agent practice | Claude/Codex docs được catalog tham chiếu, [Claude best practices](https://code.claude.com/docs/en/best-practices) | Dùng task có phạm vi, context và kiểm chứng; docs không chứng nhận chất lượng bài Feedcode |
| Cách đánh giá | [CMU alignment](https://www.cmu.edu/teaching/assessment/basics/alignment.html) | Căn chỉnh mục tiêu quan sát được với practice và assessment; không chứng minh hiệu quả của curriculum cụ thể |
| Cách eval agent | [Anthropic agent evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) | Thiết kế task/grader/outcome và thực thi eval; agent benchmark không mặc định đo năng lực con người |
| Provenance nghiên cứu cũ | `docs/research/ai-builder-claude-howto/sources.md` | Liệt kê 25 official references của nghiên cứu cũ và community repo `luongnv89/claude-howto` pin commit `065ab3734f640fd65ed7a5bb3be882d1d5d52a5a` |
| Mini Helpdesk | `content/original/ai-builder/lab/` và `capstone/` | Bài synthetic, capstone local Node/SQLite; dùng để học data/permissions/recovery, không deploy unchanged |
| Workspace/timed assessment mới | `docs/plans/ai-builder-hands-on-workspace-v1.md` | Thiết kế mới do agent tổng hợp theo nhu cầu người dùng, chưa được learner/employer validation |

Community repo không phải tài liệu chính thức Anthropic/OpenAI. Nếu dùng phần code đáng kể cần giữ attribution/license; tài sản bên thứ ba không mặc định được quyền tái xuất. Research này không nhập thêm upstream content hoặc question bank vào app.

## Chất lượng hiện tại đến đâu

Source có bài học/lab/reference và fixtures thật. `docs/evidence/ai-builder/curriculum-v3/completion.md` ghi nhận local tests/build/browser và review của tác giả tại thời điểm trước, đồng thời nói rõ chưa có learner-outcome study hoặc cloud readiness. Task này đã đọc report/source nhưng không rerun các test lịch sử; số pass cũ không phải pass hiện tại của workspace mới.

Chất lượng được phân biệt thành bốn cấp:

1. Coverage: đủ stage, mục tiêu, lab, checks, sources. Có source để kiểm tra.
2. Execution correctness: starter/reference/negative cases chạy đúng. Có evidence lịch sử cho lab local; workspace cloud mới NOT_RUN.
3. Learning effectiveness: người học làm được nhiệm vụ mới mà chưa thấy đáp án. Chưa có nghiên cứu learner tương ứng.
4. Employer relevance/predictive value: người phỏng vấn thực tế chấm được năng lực tương tự, có đối chiếu hiring outcomes. Chưa được kiểm định cho Feedcode.

Vì vậy không gắn nhãn toàn bộ kế hoạch là high-quality/proven interview prep chỉ từ source mapping hay test xanh. Có cơ sở để xây pilot; chất lượng thương mại cần qua gates bên dưới.

## Rubric đề xuất

| Năng lực | Bằng chứng người học cần tạo | Grader phù hợp |
| --- | --- | --- |
| Làm rõ yêu cầu | Câu hỏi, giả định, phạm vi và acceptance | Rubric có reviewer; không chỉ word count |
| Xây đúng hành vi | Snapshot, tests, actual output và edge cases | Trusted runtime/private checks |
| Kiểm soát AI | Diff đã review, lỗi AI phát hiện và cách sửa | Artifact + follow-up; không suy luận từ số prompt |
| Technical ownership | Giải thích code/trade-offs và xử lý thay đổi mới | Human-calibrated follow-up; hỏi trước khi AI hỗ trợ nếu luật bài yêu cầu |
| Bàn giao có trách nhiệm | README, known limits, run/recovery instructions | Reproducibility và reviewer |

Critical authorization/data-loss checks là điều kiện riêng; điểm cao ở mục khác không bù được. Feedback AI/model confidence không phải ground truth. Học, AI-assisted mock và independent mock có policy/session riêng; capability tắt phải enforce ở server. Không tuyên bố chống mọi tool ngoài nền tảng.

Node 01–05 giúp chuẩn bị cách làm, node 06–10 gần bài interview thực thi hơn; node 11–12 luyện release/operate cho take-home và vai trò có yêu cầu vận hành. Node 13–14 là phần mở rộng, không bắt ứng viên học mọi hook/MCP/plugin để vượt một bài phỏng vấn thông thường. Khi bán cần ưu tiên năng lực engineering, tránh biến sản phẩm thành bộ mẹo dùng tool.

## Gate chất lượng trước paid pilot

| Gate | Thực hiện | Điều kiện nghiệm thu đề xuất |
| --- | --- | --- |
| Q0 assignment contract | Cho mỗi bài: mục tiêu, brief, scope, versioned starter/reference, public/private checks, rubric, hint, recovery và transfer case | Mỗi tiêu chí truy được tới nguồn/nghiệm thu; không có rubric mà không có evidence |
| Q1 executable bank | Chạy starter intentional failures, reference pass, ít nhất hai cách giải hợp lệ và nhóm lỗi seeded | Không false fail với alternative hợp lệ; không false pass với auth bypass/data loss/forged result |
| Q2 reviewer calibration | Hai reviewer có kinh nghiệm phỏng vấn chấm blind một nhóm submissions tốt/trung bình/yếu | Ghi agreement từng criterion và adjudicate bất đồng; chưa có reviewer được thuê/xác nhận |
| Q3 model-only baseline | Cùng model/tools/time, so agent làm một mình với người học dùng AI | Đề cần tạo tín hiệu qua clarification, transfer hoặc giải thích; không dùng điểm dễ tối đa làm chứng chỉ |
| Q4 learner pilot | 10–20 người; pretest/posttest bằng bài tương đương, giữ model/time, quan sát một phần sessions | Đo improvement trên bài mới, không chỉ lặp bài đã thấy đáp án; sample nhỏ là exploratory |
| Q5 employer review | 3–5 interviewer mục tiêu xem rubric và work samples; candidate consent, sharing giới hạn | Xác nhận role relevance và phần cần sửa; feedback không đồng nghĩa chính thức công nhận/chấp nhận certificate |

Các sample sizes là kế hoạch nghiên cứu, không phải số người đã tham gia. Claim tăng hiệu quả hay khả năng đậu phỏng vấn cần dữ liệu và uncertainty; không suy ra từ willingness to pay.

Một Mini Helpdesk đủ cho pilot nhưng chưa đủ làm ngân hàng đề bán dài hạn. Giai đoạn sau thêm variants mới như booking conflicts hoặc inventory updates với stack/độ khó rõ; task transfer có hidden variants để kiểm tra hiểu thay vì nhớ. Không sao chép đề private hoặc dùng brand doanh nghiệp để ngụ ý endorsement.

## Giá trị trả tiền và giới hạn

Giá trị đề xuất là môi trường sẵn sàng, task có chuẩn nghiệm thu, feedback cụ thể, luyện có giờ, lưu progress và portfolio evidence. Learner không phải mất thời gian tự ráp repo/runtime/grader; có thể thấy điểm yếu và luyện bài mới. Việc họ sẽ trả tiền là giả thuyết cần paid pilot, không có dữ liệu doanh thu hiện tại.

Không cần mở đủ 14 cloud node trước khi biết pilot có ích. Vẫn giữ mapping 14 node, thực thi 01/07/10 trước, rồi một mock task chưa thấy. Chỉ mở node có đủ evidence Q0/Q1 và runtime qualification; phần chưa đạt tiếp tục là local practice hoặc unavailable với trạng thái rõ.

## Review và completion

Planning review cycle 1: sửa mức độ khẳng định thị trường từ vendor feature sang named employer official evidence; tách generic AI allowance và take-home exception; phân biệt community provenance với official docs. Bổ sung quality gates thay vì dùng 14/14 coverage hoặc historical local pass làm quality certification.

Planning review cycle 2: đọc lại nguồn công khai, source paths và limits; không có claim doanh nghiệp dùng Feedcode, không dùng nội dung này làm employer endorsement. Documentation review PASSED trong phạm vi nghiên cứu. Model/provider/learner/employer studies và future workspace implementation NOT_RUN; production NOT_READY. Token usage/billed cost Unavailable. Memory candidates None.
