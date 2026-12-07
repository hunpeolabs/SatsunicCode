import type { Text } from "./catalog";
import { dsaGraph, topicLabels } from "./dsa-catalog";

export const roadmapSources = {
  ml: { title: "Google · Machine Learning Crash Course", url: "https://developers.google.com/machine-learning/crash-course" },
  llm: { title: "Hugging Face · LLM Course", url: "https://huggingface.co/learn/llm-course/chapter1/1" },
  agents: { title: "Hugging Face · Agents Course", url: "https://huggingface.co/learn/agents-course/unit0/introduction" },
  mcp: { title: "Model Context Protocol · Architecture", url: "https://modelcontextprotocol.io/docs/learn/architecture" },
  nice: { title: "NIST · NICE Framework", url: "https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center/nice-framework-current-versions" },
  owasp: { title: "OWASP · Top 10:2025", url: "https://top10.owasp.org/2025/" },
  genai: { title: "OWASP · LLM Security Risks", url: "https://genai.owasp.org/llm-top-10/" },
  aws: { title: "AWS · Well-Architected Framework", url: "https://docs.aws.amazon.com/wellarchitected/latest/framework/the-pillars-of-the-framework.html" },
  patterns: { title: "Microsoft · Cloud Design Patterns", url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/" },
  sre: { title: "Google · Site Reliability Engineering", url: "https://sre.google/sre-book/table-of-contents/" },
} as const;
export type RoadmapSourceId = keyof typeof roadmapSources;
export type RoadmapTopic = {
  id: string;
  title: Text;
  x: number;
  y: number;
  parents: string[];
  focus: Text;
  practice?: Text;
  sources?: RoadmapSourceId[];
};
export type LearningRoadmap = {
  slug: string;
  title: Text;
  description: Text;
  icon: string;
  reviewedOn?: string;
  topics: RoadmapTopic[];
};
const text = (vi: string, en: string): Text => ({ vi, en });
type TopicContent = Omit<RoadmapTopic, "x" | "y"> & {
  practice: Text;
  sources: RoadmapSourceId[];
  position?: Pick<RoadmapTopic, "x" | "y">;
};
// Core paths converge on a practical capstone. Coordinates use the existing
// DSA canvas and 160x58 boxes; relationships are explicit, never inferred by index.
function topics(content: TopicContent[]): RoadmapTopic[] {
  return content.map(({ position, ...topic }, index) => {
    if (position) return { ...topic, ...position };
    if (index === 0) return { ...topic, x: 430, y: 40 };
    if (index === content.length - 1) return { ...topic, x: 430, y: 990 };
    const row = Math.floor((index - 1) / 3);
    const column = (index - 1) % 3;
    const xs = row % 2 ? [100, 430, 760] : [150, 430, 710];
    return { ...topic, x: xs[column]!, y: 176 + row * 134 };
  });
}

export const learningRoadmaps: LearningRoadmap[] = [
  {
    slug: "dsa", title: text("DSA", "DSA"),
    description: text("Cấu trúc dữ liệu, thuật toán và giải quyết vấn đề.", "Data structures, algorithms and problem solving."),
    icon: "M8 4H4v16h4M16 4h4v16h-4M9 9l-3 3 3 3M15 9l3 3-3 3",
    topics: dsaGraph.map(node => ({ id: node.topic, title: topicLabels[node.topic]!, x: node.x, y: node.y, parents: node.parents, focus: text("", "") })),
  },
  {
    slug: "ai-engineer", title: text("Kỹ sư AI", "AI Engineer"),
    description: text("Từ nền tảng lập trình và học máy đến LLM, agent và vận hành AI.", "From programming and machine learning to LLMs, agents and AI operations."), reviewedOn: "2026-12-06",
    icon: "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z",
    topics: topics([
      {
        id: "python", title: text("Python & Git", "Python & Git"), parents: [],
        focus: text("Viết Python, dùng Git, môi trường ảo và kiểm thử; ôn cấu trúc dữ liệu và dòng lệnh.", "Write Python, use Git, virtual environments and tests; review data structures and the command line."),
        practice: text("Tạo một công cụ đọc dữ liệu có kiểm thử và hướng dẫn chạy lại.", "Build a data-reading tool with tests and reproducible setup."), sources: ["ml","llm"],
      },
      {
        id: "math", title: text("Toán & xác suất", "Math & Probability"), parents: ["python"],
        focus: text("Ôn đại số tuyến tính, đạo hàm, xác suất và thống kê để hiểu tối ưu hóa và bất định.", "Review linear algebra, derivatives, probability and statistics for optimization and uncertainty."),
        practice: text("Mô phỏng gradient descent và giải thích ảnh hưởng của learning rate.", "Simulate gradient descent and explain the learning-rate effect."), sources: ["ml"],
      },
      {
        id: "data", title: text("SQL & dữ liệu", "SQL & Data"), parents: ["python"],
        focus: text("Truy vấn, làm sạch và phiên bản hóa dữ liệu; kiểm tra nguồn gốc, quyền sử dụng và dữ liệu nhạy cảm.", "Query, clean and version data; check provenance, usage rights and sensitive fields."),
        practice: text("Xây pipeline SQL có kiểm tra chất lượng dữ liệu đầu vào.", "Build a SQL pipeline with input data-quality checks."), sources: ["ml"],
      },
      {
        id: "software", title: text("Kỹ thuật phần mềm", "Software Engineering"), parents: ["python"],
        focus: text("Thiết kế API, kiểm thử, đóng gói và CI; phân biệt lỗi đầu vào, dịch vụ và phụ thuộc.", "Design APIs, tests, packaging and CI; distinguish input, service and dependency failures."),
        practice: text("Đóng gói một dịch vụ có kiểm tra đầu vào và xử lý lỗi.", "Package a service with input validation and error handling."), sources: ["patterns"],
      },
      {
        id: "machine-learning", title: text("Học máy", "Machine Learning"), parents: ["math","data"],
        focus: text("Học hồi quy, phân loại, cây quyết định và phân cụm; so sánh với baseline, tránh quá khớp.", "Study regression, classification, trees and clustering; compare baselines and control overfitting."),
        practice: text("So sánh hai mô hình trên cùng tập kiểm tra chưa dùng khi huấn luyện.", "Compare two models on the same held-out test set."), sources: ["ml"],
      },
      {
        id: "features", title: text("Đặc trưng & dữ liệu", "Features & Datasets"), parents: ["data"],
        focus: text("Chia tập train, validation, test; xử lý dữ liệu thiếu, mất cân bằng và rò rỉ nhãn.", "Split train, validation and test data; handle missing values, imbalance and label leakage."),
        practice: text("Phát hiện một nguồn rò rỉ dữ liệu và sửa pipeline.", "Find a leakage source and correct the pipeline."), sources: ["ml"],
      },
      {
        id: "model-apis", title: text("API & đầu ra JSON", "Model APIs & JSON"), parents: ["software"],
        focus: text("Chọn mô hình theo tác vụ; dùng prompt, context, structured output, streaming và kiểm tra schema.", "Select models by task; use prompts, context, structured output, streaming and schema validation."),
        practice: text("Xây bộ trích xuất JSON có kiểm tra schema và giới hạn thử lại.", "Build a JSON extractor with validation and bounded retries."), sources: ["llm","patterns"],
      },
      {
        id: "deep-learning", title: text("Học sâu", "Deep Learning"), parents: ["machine-learning"],
        focus: text("Học mạng nơ-ron, backpropagation, tối ưu hóa, regularization và transfer learning.", "Study neural networks, backpropagation, optimization, regularization and transfer learning."),
        practice: text("Huấn luyện mô hình nhỏ; so sánh đường học và lỗi trên dữ liệu mới.", "Train a small model; compare learning curves and unseen-data errors."), sources: ["ml","llm"],
      },
      {
        id: "embeddings", title: text("Embedding & tìm kiếm", "Embeddings & Search"), parents: ["features"],
        focus: text("Dùng embedding, tìm kiếm từ khóa và vector; so sánh hybrid search, lọc metadata và reranking.", "Use embeddings, keyword and vector retrieval; compare hybrid search, metadata filters and reranking."),
        practice: text("Đo recall của tìm kiếm trên một tập truy vấn có đáp án.", "Measure retrieval recall on a labeled query set."), sources: ["ml","agents"],
      },
      {
        id: "serving", title: text("Triển khai mô hình", "Model Serving"), parents: ["model-apis"], position: { x: 880, y: 444 },
        focus: text("So sánh API hosted với tự triển khai; đo batching, quantization, độ trễ, throughput và tải GPU.", "Compare hosted and self-hosted inference; measure batching, quantization, latency, throughput and GPU load."),
        practice: text("Load-test một endpoint và ghi lại điểm nghẽn cùng chi phí.", "Load-test an endpoint and document bottlenecks and cost."), sources: ["ml","aws"],
      },
      {
        id: "llm", title: text("LLM & transformer", "LLMs & Transformers"), parents: ["deep-learning"],
        focus: text("Hiểu tokenization, attention, pretraining, post-training, context window và giới hạn của reasoning.", "Understand tokenization, attention, pretraining, post-training, context windows and reasoning limitations."),
        practice: text("So sánh hai mô hình bằng cùng bộ câu hỏi và ngân sách token.", "Compare two models using the same questions and token budget."), sources: ["llm"],
      },
      {
        id: "rag", title: text("RAG & trích nguồn", "RAG & Citations"), parents: ["embeddings", "model-apis"],
        focus: text("Thiết kế ingest, chunking, retrieval và trích nguồn; xử lý tài liệu cũ, phân quyền và trường hợp thiếu bằng chứng.", "Design ingestion, chunking, retrieval and citations; handle stale documents, access controls and missing evidence."),
        practice: text("Xây RAG biết từ chối khi không có nguồn hỗ trợ câu trả lời.", "Build RAG that abstains when its sources cannot support an answer."), sources: ["agents","genai"],
      },
      {
        id: "evaluation", title: text("Đánh giá & kiểm thử", "Evaluation & Testing"), parents: ["serving"],
        focus: text("Đánh giá chất lượng, thiên lệch, chi phí và độ trễ; kết hợp dữ liệu giữ riêng, kiểm tra tự động và đánh giá con người.", "Evaluate quality, bias, cost and latency using held-out data, automated checks and human review."),
        practice: text("Tạo bộ kiểm tra regression gồm câu hỏi thường gặp và tình huống lỗi.", "Create a regression set with routine and failure scenarios."), sources: ["ml","agents"],
      },
      {
        id: "fine-tuning", title: text("Fine-tuning", "Fine-tuning"), parents: ["llm"],
        focus: text("So sánh prompting, RAG và fine-tuning; học LoRA, quản lý dữ liệu và đánh giá trước khi thay mô hình.", "Compare prompting, RAG and fine-tuning; study LoRA, dataset curation and pre-release evaluation."),
        practice: text("Thử adapter nhỏ và báo cáo cải thiện lẫn suy giảm trên tập giữ riêng.", "Test a small adapter; report gains and regressions on held-out data."), sources: ["llm"],
      },
      {
        id: "tools", title: text("Tool calling & MCP", "Tool Calling & MCP"), parents: ["rag"],
        focus: text("Dùng tool schema và MCP; kiểm tra đầu vào, quyền truy cập, nguồn dữ liệu và giới hạn tác động của công cụ.", "Use tool schemas and MCP; validate inputs, permissions, data provenance and tool-side effects."),
        practice: text("Tạo công cụ chỉ đọc; kiểm thử yêu cầu sai schema và thiếu quyền.", "Build a read-only tool; test invalid schemas and denied access."), sources: ["mcp","genai"],
      },
      {
        id: "safety", title: text("An toàn & quản trị", "Safety & Governance"), parents: ["evaluation", "rag"],
        focus: text("Kiểm tra prompt injection, rò rỉ dữ liệu, output không tin cậy và quyền quá mức; ghi nhận giới hạn sử dụng.", "Test prompt injection, data disclosure, untrusted outputs and excessive permissions; document intended-use limits."),
        practice: text("Thêm phân quyền và kiểm thử dữ liệu độc hại vào ứng dụng RAG.", "Add authorization and adversarial-input checks to a RAG app."), sources: ["genai"],
      },
      {
        id: "multimodal", title: text("AI đa phương thức", "Multimodal AI"), parents: ["fine-tuning"],
        focus: text("Kết hợp văn bản, ảnh hoặc âm thanh; đánh giá theo từng phương thức, quyền riêng tư và độ trễ.", "Combine text, images or audio; evaluate each modality, privacy and latency."),
        practice: text("Xây trích xuất từ tài liệu ảnh với bước kiểm tra kết quả.", "Build image-document extraction with a result-validation step."), sources: ["llm","genai"],
      },
      {
        id: "agents", title: text("Agent & workflow", "Agents & Workflows"), parents: ["tools"],
        focus: text("So sánh workflow xác định với agent; quản lý state, bộ nhớ, checkpoint, ngân sách và xác nhận của con người.", "Compare deterministic workflows with agents; manage state, memory, checkpoints, budgets and human approval."),
        practice: text("Xây agent có giới hạn số bước, phục hồi lỗi và duyệt hành động ghi.", "Build an agent with step limits, recovery and approval for writes."), sources: ["agents","mcp"],
      },
      {
        id: "mlops", title: text("MLOps & vận hành", "MLOps & Operations"), parents: ["safety"],
        focus: text("Theo dõi phiên bản, drift, trace và SLO; quản lý chi phí, rollout, rollback và dữ liệu nhạy cảm trong log.", "Track versions, drift, traces and SLOs; manage cost, rollout, rollback and sensitive log data."),
        practice: text("Triển khai canary, đo chất lượng và diễn tập rollback.", "Run a canary, measure quality and rehearse rollback."), sources: ["ml","sre","aws"],
      },
      {
        id: "capstone", title: text("Dự án AI hoàn chỉnh", "AI Capstone"), parents: ["multimodal","agents","mlops"],
        focus: text("Kết hợp dữ liệu, mô hình, đánh giá và vận hành trong một ứng dụng có phạm vi rõ ràng.", "Combine data, models, evaluation and operations in an application with a defined scope."),
        practice: text("Bàn giao ứng dụng kèm bộ eval, threat model, giới hạn chi phí và runbook.", "Deliver an app with evaluations, a threat model, cost limits and a runbook."), sources: ["agents","genai","aws"],
      },
    ]),
  },
  {
    slug: "cybersecurity", title: text("An ninh mạng", "Cybersecurity"),
    description: text("Từ hệ thống và phòng thủ đến bảo mật cloud, AI và ứng phó sự cố.", "From systems and defense to cloud security, AI security and incident response."), reviewedOn: "2026-12-06",
    icon: "M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6",
    topics: topics([
      {
        id: "foundations", title: text("Nền tảng bảo mật", "Security Foundations"), parents: [],
        focus: text("Hiểu bí mật, toàn vẹn, sẵn sàng và quản lý rủi ro; xác định tài sản, phạm vi và quyền kiểm thử.", "Understand confidentiality, integrity, availability and risk; define assets, scope and testing authorization."),
        practice: text("Lập danh sách tài sản, rủi ro và quy tắc cho một phòng lab riêng.", "Inventory assets, risks and rules for a private lab."), sources: ["nice"],
      },
      {
        id: "networks", title: text("Mạng & giao thức", "Networks & Protocols"), parents: ["foundations"],
        focus: text("Học TCP/IP, DNS, HTTP, TLS, định tuyến và phân đoạn mạng; đọc luồng gói tin trong lab.", "Study TCP/IP, DNS, HTTP, TLS, routing and network segmentation; inspect lab packet flows."),
        practice: text("Giải thích luồng DNS và TLS từ một bản ghi lưu lượng mẫu.", "Explain DNS and TLS flows from a sample capture."), sources: ["nice"],
      },
      {
        id: "operating-systems", title: text("Hệ điều hành", "Operating Systems"), parents: ["foundations"],
        focus: text("Thực hành Linux và Windows: tiến trình, dịch vụ, quyền tệp, tài khoản và nhật ký.", "Practice Linux and Windows processes, services, file permissions, accounts and logs."),
        practice: text("Kiểm tra quyền của một dịch vụ và loại bỏ quyền không cần thiết.", "Audit a service account and remove unnecessary permissions."), sources: ["nice"],
      },
      {
        id: "scripting", title: text("Python & tự động hóa", "Python & Automation"), parents: ["foundations"],
        focus: text("Dùng Python, shell, Git và API để xử lý log và tự động hóa kiểm tra có thể lặp lại.", "Use Python, shell, Git and APIs for log processing and repeatable checks."),
        practice: text("Viết bộ phân tích log có kiểm thử đầu vào lỗi.", "Write a log parser with malformed-input tests."), sources: ["nice"],
      },
      {
        id: "network-security", title: text("Phòng thủ mạng", "Network Defense"), parents: ["networks"],
        focus: text("Dùng firewall, VPN, segmentation và phát hiện lưu lượng bất thường; kiểm tra cả đường đi được phép lẫn bị chặn.", "Use firewalls, VPNs, segmentation and traffic detection; test both permitted and denied paths."),
        practice: text("Tách hai vùng mạng lab và kiểm tra quy tắc firewall.", "Segment two lab networks and verify firewall rules."), sources: ["nice"],
      },
      {
        id: "hardening", title: text("Gia cố hệ thống", "System Hardening"), parents: ["operating-systems"],
        focus: text("Thiết lập bản vá, cấu hình an toàn, endpoint protection và sao lưu; kiểm tra khả năng khôi phục.", "Set up patches, secure baselines, endpoint protection and backups; verify recovery."),
        practice: text("Gia cố một máy lab rồi thử khôi phục từ bản sao lưu.", "Harden a lab host and test backup restoration."), sources: ["nice","owasp"],
      },
      {
        id: "application-security", title: text("Bảo mật ứng dụng", "Application Security"), parents: ["scripting"],
        focus: text("Kiểm tra xác thực, phân quyền, injection và xử lý lỗi theo OWASP Top 10; phân biệt rủi ro với bằng chứng lỗi.", "Test authentication, authorization, injection and error handling with OWASP Top 10; distinguish risk from demonstrated defects."),
        practice: text("Sửa một lỗi phân quyền trong ứng dụng lab và thêm regression test.", "Fix a lab authorization flaw and add a regression test."), sources: ["owasp"],
      },
      {
        id: "cryptography", title: text("Mật mã & khóa", "Cryptography & Keys"), parents: ["network-security"],
        focus: text("Phân biệt băm, mã hóa, chữ ký và PKI; quản lý khóa, TLS và khả năng thay thuật toán, kể cả hậu lượng tử.", "Distinguish hashes, encryption, signatures and PKI; manage keys, TLS and cryptographic agility, including post-quantum migration."),
        practice: text("Lập kiểm kê khóa và chứng thư, kèm kế hoạch xoay vòng.", "Inventory keys and certificates with a rotation plan."), sources: ["owasp","nice"],
      },
      {
        id: "identity", title: text("Danh tính & truy cập", "Identity & Access"), parents: ["hardening"],
        focus: text("Học IAM, MFA, OAuth/OIDC, SSO và quản lý phiên; áp dụng quyền tối thiểu cho người dùng và workload.", "Study IAM, MFA, OAuth/OIDC, SSO and sessions; apply least privilege to people and workloads."),
        practice: text("Kiểm thử truy cập chéo tài khoản và thu hồi phiên.", "Test cross-account access denial and session revocation."), sources: ["owasp","nice"],
      },
      {
        id: "threat-modeling", title: text("Mô hình đe dọa", "Threat Modeling"), parents: ["application-security"],
        focus: text("Vẽ luồng dữ liệu, ranh giới tin cậy và abuse cases; chọn biện pháp bảo vệ theo rủi ro.", "Map data flows, trust boundaries and abuse cases; select controls according to risk."),
        practice: text("Viết threat model cho một API và kiểm chứng ba biện pháp bảo vệ.", "Threat-model an API and verify three controls."), sources: ["owasp","nice"],
      },
      {
        id: "cloud", title: text("Bảo mật cloud", "Cloud Security"), parents: ["cryptography","identity"],
        focus: text("Áp dụng trách nhiệm chia sẻ, cloud IAM, quản lý secret, mạng và audit log; phát hiện cấu hình công khai ngoài ý muốn.", "Apply shared responsibility, cloud IAM, secrets, networking and audit logs; detect unintended public exposure."),
        practice: text("Rà soát một cấu hình cloud mẫu và sửa quyền quá rộng.", "Review a sample cloud configuration and narrow excessive permissions."), sources: ["aws","owasp"],
      },
      {
        id: "containers", title: text("Container & K8s", "Containers & K8s"), parents: ["identity"],
        focus: text("Kiểm tra image, registry, runtime, Kubernetes RBAC và network policy; hạn chế quyền đặc biệt.", "Inspect images, registries, runtimes, Kubernetes RBAC and network policies; limit privileged execution."),
        practice: text("Chạy container không đặc quyền và kiểm thử network policy.", "Run an unprivileged container and test network policy."), sources: ["nice","owasp"],
      },
      {
        id: "vulnerabilities", title: text("Quản lý lỗ hổng", "Vulnerability Mgmt"), parents: ["threat-modeling"],
        focus: text("Kiểm kê tài sản, đối chiếu CVE và ưu tiên theo mức phơi nhiễm, khả năng khai thác và tác động.", "Inventory assets, map CVEs and prioritize by exposure, exploitability and impact."),
        practice: text("Phân loại kết quả quét lab, xác minh và kiểm tra lại bản vá.", "Triage lab scan results, validate findings and retest patches."), sources: ["nice"],
      },
      {
        id: "detection", title: text("Phát hiện & SIEM", "Detection & SIEM"), parents: ["cloud"],
        focus: text("Thu thập và tương quan log; tạo detection rule, kiểm tra false positive và bảo vệ dữ liệu nhật ký.", "Collect and correlate logs; build detection rules, measure false positives and protect log data."),
        practice: text("Tạo cảnh báo từ dữ liệu mẫu và đo lỗi báo động.", "Create an alert from sample events and measure false alarms."), sources: ["nice","owasp"],
      },
      {
        id: "devsecops", title: text("DevSecOps & SBOM", "DevSecOps & SBOM"), parents: ["containers"],
        focus: text("Đưa SAST, DAST, secret scanning và kiểm tra phụ thuộc vào CI; dùng SBOM và xác minh nguồn gốc artifact.", "Integrate SAST, DAST, secret and dependency checks into CI; use SBOMs and verify artifact provenance."),
        practice: text("Tạo pipeline chặn secret mẫu và phụ thuộc có lỗ hổng.", "Build a pipeline that rejects a sample secret and vulnerable dependency."), sources: ["owasp"],
      },
      {
        id: "authorized-testing", title: text("Kiểm thử có phép", "Authorized Testing"), parents: ["vulnerabilities"],
        focus: text("Kiểm thử trong phạm vi được cho phép; ghi bằng chứng, mức ảnh hưởng và cách khắc phục; xác nhận sau sửa.", "Test only within authorized scope; record evidence, impact and remediation, then verify the fix."),
        practice: text("Viết báo cáo từ một bài lab có phạm vi và bằng chứng tái hiện.", "Write a scoped lab report with reproducible evidence."), sources: ["nice","owasp"],
      },
      {
        id: "incident-response", title: text("Sự cố & điều tra", "Response & Forensics"), parents: ["detection"],
        focus: text("Thực hành phân loại, cô lập, bảo toàn bằng chứng, phục hồi và rút kinh nghiệm; xây timeline sự cố.", "Practice triage, containment, evidence preservation, recovery and learning; reconstruct an incident timeline."),
        practice: text("Diễn tập một sự cố giả lập, giữ bằng chứng và kiểm chứng phục hồi.", "Rehearse a synthetic incident, preserve evidence and verify recovery."), sources: ["nice","sre"],
      },
      {
        id: "ai-security", title: text("Bảo mật AI", "AI Security"), parents: ["devsecops"],
        focus: text("Xem xét prompt injection, poisoning, rò rỉ dữ liệu, supply chain và quyền công cụ; coi output mô hình là chưa tin cậy.", "Review prompt injection, poisoning, disclosure, supply chains and tool permissions; treat model output as untrusted."),
        practice: text("Kiểm thử một trợ lý lab với dữ liệu độc hại và quyền bị từ chối.", "Test a lab assistant with hostile inputs and denied permissions."), sources: ["genai"],
      },
      {
        id: "governance", title: text("Rủi ro & quyền riêng tư", "Risk & Privacy"), parents: ["authorized-testing"],
        focus: text("Quản lý rủi ro, lưu giữ dữ liệu, nhà cung cấp và bằng chứng kiểm soát; phân biệt tuân thủ với an toàn thực tế.", "Manage risk, retention, suppliers and control evidence; distinguish compliance from demonstrated security."),
        practice: text("Lập risk register và kế hoạch xử lý có chủ sở hữu, thời hạn.", "Create a risk register with owners and remediation dates."), sources: ["nice","aws"],
      },
      {
        id: "capstone", title: text("Dự án phòng thủ", "Defense Capstone"), parents: ["incident-response","ai-security","governance"],
        focus: text("Kết hợp thiết kế an toàn, giám sát và ứng phó trong một lab có phạm vi và tiêu chí kiểm chứng.", "Combine secure design, monitoring and response in a scoped lab with verifiable criteria."),
        practice: text("Bàn giao threat model, bản vá, detection rule, diễn tập sự cố và runbook.", "Deliver a threat model, fixes, detection rules, incident exercise and runbook."), sources: ["nice","owasp","genai"],
      },
    ]),
  },
  {
    slug: "system-design", title: text("Thiết kế hệ thống", "System Design"),
    description: text("Từ yêu cầu và dữ liệu đến hệ thống phân tán, độ tin cậy và vận hành.", "From requirements and data to distributed systems, reliability and operations."), reviewedOn: "2026-12-06",
    icon: "M9 3h6v6H9zM3 15h6v6H3zM15 15h6v6h-6zM12 9v3M6 15v-3h12v3",
    topics: topics([
      {
        id: "requirements", title: text("Yêu cầu & ước lượng", "Requirements & Scale"), parents: [],
        focus: text("Xác định luồng chính, giới hạn và SLO; ước lượng QPS, lưu trữ, băng thông và tăng trưởng trước khi chọn công nghệ.", "Define journeys, boundaries and SLOs; estimate QPS, storage, bandwidth and growth before choosing technology."),
        practice: text("Viết yêu cầu và ước lượng tải cho một dịch vụ news feed.", "Write requirements and capacity estimates for a news-feed service."), sources: ["aws","sre"],
      },
      {
        id: "networks", title: text("Mạng & giao tiếp", "Networks & Transport"), parents: ["requirements"],
        focus: text("Hiểu DNS, TCP, TLS, HTTP, latency và connection pooling; so sánh giao tiếp đồng bộ với bất đồng bộ.", "Understand DNS, TCP, TLS, HTTP, latency and connection pooling; compare synchronous and asynchronous communication."),
        practice: text("Vẽ luồng request và xác định timeout ở từng chặng.", "Trace a request and define timeouts at each hop."), sources: ["patterns","sre"],
      },
      {
        id: "data-models", title: text("Mô hình dữ liệu", "Data Modeling"), parents: ["requirements"],
        focus: text("Thiết kế thực thể, khóa, quan hệ và mẫu truy cập; xét multi-tenancy, lưu giữ và tính riêng tư.", "Design entities, keys, relationships and access patterns; consider tenancy, retention and privacy."),
        practice: text("Thiết kế schema theo ba truy vấn quan trọng nhất của sản phẩm.", "Design a schema around the product's three critical queries."), sources: ["patterns"],
      },
      {
        id: "architecture", title: text("Kiểu kiến trúc", "Architecture Styles"), parents: ["requirements"],
        focus: text("So sánh modular monolith, microservices và serverless bằng ranh giới nghiệp vụ, khả năng vận hành và chi phí.", "Compare modular monoliths, microservices and serverless using domain boundaries, operability and cost."),
        practice: text("Ghi một quyết định kiến trúc cùng đánh đổi và điều kiện xem xét lại.", "Record an architecture decision, trade-offs and revisit conditions."), sources: ["aws","patterns"],
      },
      {
        id: "apis", title: text("API & giới hạn tải", "APIs & Rate Limits"), parents: ["networks"],
        focus: text("Thiết kế REST/RPC, pagination, versioning, idempotency, xác thực và rate limiting; thống nhất hợp đồng lỗi.", "Design REST/RPC, pagination, versioning, idempotency, authentication and rate limits with explicit error contracts."),
        practice: text("Thiết kế API thanh toán giả lập chống request trùng và quá tải.", "Design a synthetic payment API for duplicates and overload."), sources: ["patterns"],
      },
      {
        id: "databases", title: text("Cơ sở dữ liệu", "Databases"), parents: ["data-models"],
        focus: text("Chọn SQL, document hoặc key-value theo truy vấn và giao dịch; đo index, query plan và isolation.", "Choose SQL, document or key-value storage by queries and transactions; inspect indexes, query plans and isolation."),
        practice: text("Tối ưu một truy vấn bằng dữ liệu và chỉ mục đo được.", "Optimize a query using measured data and indexing."), sources: ["patterns"],
      },
      {
        id: "scaling", title: text("Cân bằng tải", "Load Balancing"), parents: ["architecture"],
        focus: text("So sánh mở rộng dọc/ngang, stateless service, load balancer, autoscaling và health check.", "Compare vertical/horizontal scaling, stateless services, load balancing, autoscaling and health checks."),
        practice: text("Đo tải tăng dần và kiểm tra hành vi khi một instance lỗi.", "Ramp load and test behavior when an instance fails."), sources: ["sre","aws"],
      },
      {
        id: "caching", title: text("Cache & CDN", "Caching & CDN"), parents: ["apis"],
        focus: text("Chọn cache placement, key, TTL và invalidation; xử lý cache stampede, stale data và nội dung riêng tư.", "Choose placement, keys, TTLs and invalidation; handle stampedes, stale data and private content."),
        practice: text("Thiết kế cache-aside và kiểm thử cập nhật dữ liệu cùng lúc.", "Design cache-aside and test concurrent updates."), sources: ["patterns"],
      },
      {
        id: "replication", title: text("Sao chép & phân mảnh", "Replication & Shards"), parents: ["databases"],
        focus: text("So sánh replication đồng bộ/bất đồng bộ, partition key, hot shard, rebalancing và failover.", "Compare synchronous/asynchronous replication, partition keys, hot shards, rebalancing and failover."),
        practice: text("Chọn shard key cho feed và mô phỏng một phân vùng quá tải.", "Choose a feed shard key and simulate a hot partition."), sources: ["patterns","sre"],
      },
      {
        id: "messaging", title: text("Hàng đợi & sự kiện", "Queues & Events"), parents: ["scaling"],
        focus: text("Phân biệt queue và pub/sub; thiết kế acknowledgment, retry, dead-letter queue, ordering và backpressure.", "Distinguish queues from pub/sub; design acknowledgments, retries, dead-letter handling, ordering and backpressure."),
        practice: text("Tạo consumer idempotent xử lý thông điệp trùng và lỗi tạm thời.", "Build an idempotent consumer for duplicates and transient failures."), sources: ["patterns"],
      },
      {
        id: "storage", title: text("Lưu trữ & tìm kiếm", "Storage & Search"), parents: ["caching"],
        focus: text("So sánh object storage, inverted index và vector index; xác định nguồn dữ liệu chuẩn và độ trễ đồng bộ.", "Compare object storage, inverted and vector indexes; define source-of-truth data and synchronization lag."),
        practice: text("Thiết kế upload tệp và chỉ mục tìm kiếm có thể xây dựng lại.", "Design file upload and a rebuildable search index."), sources: ["patterns","aws"],
      },
      {
        id: "distributed-data", title: text("Nhất quán & giao dịch", "Consistency & Txns"), parents: ["replication"],
        focus: text("Phân tích consistency, isolation và CAP khi mạng phân vùng; so sánh giao dịch cục bộ, saga và transactional outbox.", "Analyze consistency, isolation and CAP during partitions; compare local transactions, sagas and transactional outboxes."),
        practice: text("Mô phỏng lỗi giữa hai dịch vụ và chứng minh cách phục hồi dữ liệu.", "Simulate an inter-service failure and demonstrate data recovery."), sources: ["patterns","sre"],
      },
      {
        id: "stream-processing", title: text("Luồng dữ liệu", "Stream Processing"), parents: ["messaging"],
        focus: text("So sánh batch và stream; xử lý event time, window, dữ liệu muộn, replay và giới hạn bảo đảm exactly-once.", "Compare batch and stream processing; handle event time, windows, late data, replay and exactly-once boundaries."),
        practice: text("Tính số sự kiện theo cửa sổ, kể cả sự kiện trùng và đến muộn.", "Count windowed events including duplicates and late arrivals."), sources: ["patterns","sre"],
      },
      {
        id: "security", title: text("Bảo mật & tenant", "Security & Tenancy"), parents: ["storage"],
        focus: text("Thiết kế authentication, authorization, encryption, secrets và tenant isolation; threat-model luồng dữ liệu.", "Design authentication, authorization, encryption, secrets and tenant isolation; threat-model data flows."),
        practice: text("Kiểm thử truy cập chéo tenant và xóa dữ liệu theo chính sách.", "Test cross-tenant denial and policy-based data deletion."), sources: ["owasp","aws"],
      },
      {
        id: "coordination", title: text("Đồng thuận & phối hợp", "Consensus & Coordination"), parents: ["distributed-data"],
        focus: text("Hiểu leader election, quorum, lease, fencing token và consensus; phân biệt tính đúng đắn với tính sẵn sàng.", "Understand leader election, quorums, leases, fencing and consensus; distinguish correctness from availability."),
        practice: text("Mô phỏng hai worker tranh quyền ghi và ngăn writer đã hết lease.", "Simulate competing workers and fence an expired-lease writer."), sources: ["sre"],
      },
      {
        id: "reliability", title: text("Khả năng chịu lỗi", "Fault Tolerance"), parents: ["stream-processing"],
        focus: text("Dùng timeout, retry có jitter, circuit breaker, bulkhead và load shedding; kiểm thử lỗi dây chuyền.", "Use timeouts, jittered retries, circuit breakers, bulkheads and load shedding; test cascading failures."),
        practice: text("Diễn tập dependency chậm và xác nhận giới hạn retry, hàng đợi.", "Inject a slow dependency and verify retry and queue limits."), sources: ["patterns","sre"],
      },
      {
        id: "cost", title: text("Hiệu năng & chi phí", "Performance & Cost"), parents: ["security"],
        focus: text("Đo latency percentile, throughput, saturation và chi phí đơn vị; cân bằng hiệu năng, chi phí và sử dụng tài nguyên.", "Measure latency percentiles, throughput, saturation and unit cost; balance performance, expense and resource use."),
        practice: text("So sánh hai phương án bằng load test và chi phí mỗi request.", "Compare two designs using load tests and per-request cost."), sources: ["aws","sre"],
      },
      {
        id: "observability", title: text("Giám sát & SLO", "Observability & SLOs"), parents: ["coordination"],
        focus: text("Kết hợp metrics, logs và traces; định nghĩa SLI/SLO, error budget, cảnh báo và runbook có thể hành động.", "Combine metrics, logs and traces; define SLIs/SLOs, error budgets, actionable alerts and runbooks."),
        practice: text("Tạo dashboard và cảnh báo dựa trên lỗi người dùng nhìn thấy.", "Build a dashboard and alerts for user-visible failure."), sources: ["sre"],
      },
      {
        id: "delivery", title: text("Triển khai & khôi phục", "Delivery & Recovery"), parents: ["reliability"],
        focus: text("Thiết kế CI/CD, IaC, migration tương thích, canary và rollback; xác định RTO/RPO và kiểm thử disaster recovery.", "Design CI/CD, IaC, compatible migrations, canaries and rollback; define RTO/RPO and test disaster recovery."),
        practice: text("Diễn tập rollback và restore backup, đo thời gian và dữ liệu mất.", "Rehearse rollback and backup restore; measure time and data loss."), sources: ["aws","sre"],
      },
      {
        id: "capstone", title: text("Thiết kế hoàn chỉnh", "Design Capstone"), parents: ["cost","observability","delivery"],
        focus: text("Ghép yêu cầu, API, dữ liệu và vận hành; bảo vệ quyết định bằng đo lường, failure modes và đánh đổi.", "Integrate requirements, APIs, data and operations; justify decisions using measurements, failure modes and trade-offs."),
        practice: text("Thiết kế feed hoặc chat, kèm capacity plan, threat model và diễn tập lỗi.", "Design a feed or chat service with capacity, threats and failure exercises."), sources: ["aws","patterns","sre"],
      },
    ]),
  },
];
