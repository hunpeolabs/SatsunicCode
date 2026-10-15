# Nguồn và phạm vi kiểm chứng

Upstream được ghim tại `065ab3734f640fd65ed7a5bb3be882d1d5d52a5a`, commit 2026-10-11. Tài liệu chính thức được đọc ngày 2026-10-13; nội dung web không bất biến, cần kiểm lại khi triển khai. Không kiểm chứng mọi release note/tên model/flag ở upstream.

| ID | Nguồn | Đã kiểm gì | Chưa chứng minh |
| --- | --- | --- | --- |
| <a id="o01"></a>O01 | [Claude skills](https://code.claude.com/docs/en/skills) | Invocation, discovery, allowed-tools is a grant, not a tool whitelist. | Runtime/provider: NOT_RUN |
| <a id="o02"></a>O02 | [Claude memory](https://code.claude.com/docs/en/memory) | Instruction discovery, context versus enforcement, imports and conditional AGENTS support. | Runtime/provider: NOT_RUN |
| <a id="o03"></a>O03 | [Claude subagents](https://code.claude.com/docs/en/sub-agents) | Scoped capabilities, clean context versus conversation forks, memory storage scopes. | Runtime/provider: NOT_RUN |
| <a id="o04"></a>O04 | [Claude MCP](https://code.claude.com/docs/en/mcp) | Connection, configuration and service trust; not a data-authorization guarantee. | Runtime/provider: NOT_RUN |
| <a id="o05"></a>O05 | [Claude hooks](https://code.claude.com/docs/en/hooks) | Event-specific outcomes, JSON parsing, blocking and hook failure policy. | Runtime/provider: NOT_RUN |
| <a id="o06"></a>O06 | [Claude plugin manifest](https://code.claude.com/docs/en/plugins-reference) | Component registration and default hooks/MCP paths. | Runtime/provider: NOT_RUN |
| <a id="o07"></a>O07 | [Claude checkpoints](https://code.claude.com/docs/en/checkpointing) | Tracked edits and recovery limitations; not a database backup. | Runtime/provider: NOT_RUN |
| <a id="o08"></a>O08 | [Claude CLI](https://code.claude.com/docs/en/cli-reference) | Print mode, output format and schema flags; freeze tested versions before teaching commands. | Runtime/provider: NOT_RUN |
| <a id="o09"></a>O09 | [Claude permissions](https://code.claude.com/docs/en/permissions) | Runtime-enforced rules differ from prompt instructions; mode alone is not an OS boundary. | Runtime/provider: NOT_RUN |
| <a id="o10"></a>O10 | [Claude best practices](https://code.claude.com/docs/en/best-practices) | Give a bounded task and a way to verify the result. | Runtime/provider: NOT_RUN |
| <a id="o11"></a>O11 | [Anthropic agent evaluations](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) | Distinguish evaluation tasks, graders and outcomes; this research does not validate a learner assessment. | Runtime/provider: NOT_RUN |
| <a id="o12"></a>O12 | [MCP reference servers](https://github.com/modelcontextprotocol/servers) | GitHub and Slack reference servers are archived; do not copy old packages as current defaults. | Runtime/provider: NOT_RUN |
| <a id="o13"></a>O13 | [Codex skills](https://learn.chatgpt.com/docs/build-skills) | Repository .agents/skills discovery and separate optional invocation metadata. | Runtime/provider: NOT_RUN |
| <a id="o14"></a>O14 | [Codex instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | AGENTS.md/AGENTS.override.md discovery differs from Claude. | Runtime/provider: NOT_RUN |
| <a id="o15"></a>O15 | [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) | Explicit delegation, separate agent configuration and extra usage. | Runtime/provider: NOT_RUN |
| <a id="o16"></a>O16 | [Codex non-interactive](https://learn.chatgpt.com/docs/non-interactive-mode) | codex exec; event stream versus final message and output schema. | Runtime/provider: NOT_RUN |
| <a id="o17"></a>O17 | [Codex MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) | TOML configuration; local client connectivity and authorization need independent checks. | Runtime/provider: NOT_RUN |
| <a id="o18"></a>O18 | [Codex hooks](https://learn.chatgpt.com/docs/hooks) | Hooks exist; do not assume Claude event names and payloads are portable. | Runtime/provider: NOT_RUN |
| <a id="o19"></a>O19 | [Codex plugins](https://learn.chatgpt.com/docs/plugins) | Plugins exist; do not transplant a Claude manifest. | Runtime/provider: NOT_RUN |
| <a id="o20"></a>O20 | [OpenAI iterative repair loop](https://developers.openai.com/cookbook/examples/codex/build_iterative_repair_loops_with_codex) | Review, bounded repair and separate validation; sample code is not a release policy. | Runtime/provider: NOT_RUN |
| <a id="o21"></a>O21 | [CMU assessment alignment](https://www.cmu.edu/teaching/assessment/basics/alignment.html) | Match observable objectives, practice and assessment; factual recall alone cannot demonstrate implementation skill. | Runtime/provider: NOT_RUN |
| <a id="o22"></a>O22 | [CMU potential assessments](https://www.cmu.edu/teaching/designteach/design/assessments.html) | Select assessment forms that reveal the intended learning. | Runtime/provider: NOT_RUN |
| <a id="o23"></a>O23 | [MCP security practices](https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices) | Trust and authorization boundaries require explicit design. | Runtime/provider: NOT_RUN |
| <a id="o24"></a>O24 | [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use) | Treat untrusted input and credentials carefully in CI; no live workflow was run. | Runtime/provider: NOT_RUN |
| <a id="o25"></a>O25 | [Claude programmatic runs](https://code.claude.com/docs/en/headless) | JSON envelope contains result/metadata; schema output is in structured_output, not arbitrary top-level business fields. | Runtime/provider: NOT_RUN |

CMU hỗ trợ cách căn chỉnh mục tiêu–thực hành–đánh giá, không chứng nhận curriculum Feedcode. Các ví dụ, fixture và rubric ở đây do Feedcode đề xuất; chưa được nghiên cứu người học kiểm định. Không sao chép question bank hoặc lời hứa proficiency từ upstream.

License: [MIT tại commit đã đọc](https://github.com/luongnv89/claude-howto/blob/065ab3734f640fd65ed7a5bb3be882d1d5d52a5a/LICENSE). Nếu triển khai lấy phần đáng kể từ mẫu/script upstream, giữ copyright và permission notice đầy đủ cùng phần phân phối tương ứng. Slide/tài sản bên thứ ba không mặc định là nội dung Anthropic chính thức hoặc đã được quyền tái xuất; ưu tiên viết ví dụ và hình riêng. Đây là biện pháp provenance của kế hoạch, chưa đưa tài sản upstream vào ứng dụng.

Các URL không fetch được trong lượt đầu: CMU learningobjectives (503), hai đường Learn đoán sai (noninteractive/MCP); đã thay bằng các trang chính thức đọc được ở bảng. Không tính các URL lỗi là nguồn xác nhận.
