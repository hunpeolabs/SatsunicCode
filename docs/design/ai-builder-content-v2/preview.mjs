import { stages, sources, taskPrompt, checkedAt } from "./curriculum.mjs";
const $ = (id) => document.getElementById(id);
let locale = "vi",
  current = 0,
  tab = 0,
  client = "claude";
const labels = {
  vi: {
    heading: "Bản nháp nội dung",
    nav: "Chặng học",
    tabs: ["Học", "Thực hành", "Prompt", "Tự kiểm tra", "Nguồn"],
    example: "Ví dụ",
    start: "Bắt đầu",
    steps: "Làm từng bước",
    expected: "Kết quả đối chiếu",
    hint: "Xem gợi ý",
    challenge: "Thử thêm",
    answer: "Xem cách xử lý",
    artifact: "Bài làm",
    download: "Tải bộ thực hành",
    local:
      "Làm trong bản lab riêng trên máy. Trang này chưa nhận bài hay lưu tiến độ.",
    optional: " · tùy chọn",
    copy: "Sao chép prompt",
    copied: "Đã sao chép.",
    failed: "Chưa sao chép được. Chọn văn bản để sao chép thủ công.",
    self: "Đánh dấu sau khi đối chiếu bài làm. Dấu chọn chỉ ở phiên này; tải lại sẽ mất.",
    source:
      "Nguồn chính thức; bài tập Mini Helpdesk do AI Builder tự biên soạn.",
    date: "Đối chiếu nguồn: ",
    theme: "Sáng / Tối",
    themeLabel: "Đổi giao diện sáng/tối",
  },
  en: {
    heading: "Curriculum draft",
    nav: "Learning stages",
    tabs: ["Learn", "Practice", "Prompt", "Self-check", "Sources"],
    example: "Example",
    start: "Start here",
    steps: "Step by step",
    expected: "Compare the result",
    hint: "Show a hint",
    challenge: "Try another case",
    answer: "Show the approach",
    artifact: "Your artifact",
    download: "Download practice files",
    local:
      "Use a separate local lab copy. This page does not accept submissions or save progress.",
    optional: " · optional",
    copy: "Copy prompt",
    copied: "Copied.",
    failed: "Could not copy. Select the text to copy manually.",
    self: "Check against your work. Selections last for this session and reset on reload.",
    source:
      "Official references; Mini Helpdesk exercises are original AI Builder material.",
    date: "Sources checked: ",
    theme: "Light / Dark",
    themeLabel: "Switch light/dark theme",
  },
};
const checks = new Set();
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function heading(text) {
  $("panel").append(el("h3", text));
}
function para(text, cls) {
  $("panel").append(el("p", text, cls));
}
function details(label, text) {
  const node = el("details");
  node.append(el("summary", label), el("p", text));
  $("panel").append(node);
}
function render(focusTab = false) {
  const c = labels[locale],
    stage = stages[current],
    lab = stage.lab,
    panel = $("panel");
  document.documentElement.lang = locale;
  $("heading").textContent = c.heading;
  $("language").textContent = locale === "vi" ? "English" : "Tiếng Việt";
  $("language").setAttribute(
    "aria-label",
    locale === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt",
  );
  $("theme").textContent = c.theme;
  $("theme").setAttribute("aria-label", c.themeLabel);
  $("stages").setAttribute("aria-label", c.nav);
  $("tabs").setAttribute("aria-label", c.nav);
  $("stages").replaceChildren();
  stages.forEach((s, index) => {
    const b = el("button");
    b.type = "button";
    b.append(el("span", s.n), el("span", s.title[locale]));
    b.setAttribute(
      "aria-label",
      `${s.n} ${s.title[locale]}${s.optional ? c.optional : ""}`,
    );
    if (current === index) b.setAttribute("aria-current", "step");
    b.addEventListener("click", () => {
      current = index;
      tab = 0;
      render();
      $("panel").focus();
    });
    $("stages").append(b);
  });
  $("number").textContent = stage.n;
  $("stage-title").textContent =
    stage.title[locale] + (stage.optional ? c.optional : "");
  $("outcome").textContent = stage.outcome[locale];
  $("tabs").replaceChildren();
  c.tabs.forEach((label, index) => {
    const b = el("button", label);
    b.type = "button";
    b.id = `tab-${index}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(tab === index));
    b.setAttribute("aria-controls", "panel");
    b.tabIndex = tab === index ? 0 : -1;
    b.addEventListener("click", () => {
      tab = index;
      render(true);
    });
    b.addEventListener("keydown", (event) => {
      let next;
      if (event.key === "ArrowRight") next = (tab + 1) % 5;
      if (event.key === "ArrowLeft") next = (tab + 4) % 5;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = 4;
      if (next !== undefined) {
        event.preventDefault();
        tab = next;
        render(true);
      }
    });
    $("tabs").append(b);
  });
  panel.setAttribute("aria-labelledby", `tab-${tab}`);
  panel.replaceChildren();
  if (tab === 0) {
    stage.lessons.forEach((l, index) => {
      const a = el("article");
      a.append(
        el("h3", `${index + 1}. ${l.title[locale]}`),
        el("p", l.body[locale]),
      );
      const ex = el("div", undefined, "example");
      ex.append(el("strong", c.example), el("p", l.example[locale]));
      a.append(ex);
      panel.append(a);
    });
    const next = el("button", c.tabs[1] + " →");
    next.type = "button";
    next.addEventListener("click", () => {
      tab = 1;
      render(true);
    });
    panel.append(next);
  }
  if (tab === 1) {
    heading(lab.goal[locale]);
    para(lab.start[locale]);
    const a = el("a", c.download, "download");
    a.href = "/mini-helpdesk-starter.zip";
    a.download = "mini-helpdesk-starter.zip";
    panel.append(a);
    heading(c.steps);
    const list = el("ol");
    lab.steps.forEach((s) => list.append(el("li", s[locale])));
    panel.append(list);
    if (lab.command) panel.append(el("pre", lab.command));
    heading(c.expected);
    para(lab.expected[locale]);
    details(c.hint, lab.hint[locale]);
    heading(c.challenge);
    para(lab.challenge[locale]);
    details(c.answer, lab.answer[locale]);
    heading(c.artifact);
    panel.append(el("code", lab.artifact));
    para(c.local, "note");
  }
  if (tab === 2) {
    const buttons = el("div", undefined, "clients");
    ["claude", "codex"].forEach((k) => {
      const b = el("button", k === "claude" ? "Claude Code" : "Codex");
      b.type = "button";
      b.id = `client-${k}`;
      b.setAttribute("aria-pressed", String(client === k));
      b.addEventListener("click", () => {
        client = k;
        render();
        $(`client-${k}`).focus();
      });
      buttons.append(b);
    });
    panel.append(buttons);
    const prompt = taskPrompt(stage, client, locale);
    panel.append(el("pre", prompt));
    const b = el("button", c.copy);
    b.type = "button";
    const status = el("p");
    status.id = "copied";
    status.setAttribute("role", "status");
    b.addEventListener("click", async () => {
      const context = `${current}-${locale}-${client}`;
      try {
        await navigator.clipboard.writeText(prompt);
        if (context === `${current}-${locale}-${client}`)
          status.textContent = c.copied;
      } catch {
        if (context === `${current}-${locale}-${client}`)
          status.textContent = c.failed;
      }
    });
    panel.append(b, status);
  }
  if (tab === 3) {
    para(c.self, "note");
    const list = el("div", undefined, "checks");
    lab.checks.forEach((check, index) => {
      const key = `${stage.id}-${index}`,
        label = el("label"),
        input = el("input");
      input.type = "checkbox";
      input.checked = checks.has(key);
      input.addEventListener("change", () =>
        input.checked ? checks.add(key) : checks.delete(key),
      );
      label.append(input, el("span", check[locale]));
      list.append(label);
    });
    panel.append(list);
  }
  if (tab === 4) {
    para(c.source);
    const list = el("ul", undefined, "links");
    stage.sources.forEach((id) => {
      const li = el("li"),
        a = el("a", sources[id][0]);
      a.href = sources[id][1];
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.append(a);
      list.append(li);
    });
    panel.append(list);
    para(c.date + checkedAt, "note");
  }
  if (focusTab) $(`tab-${tab}`).focus();
}
$("language").addEventListener("click", () => {
  locale = locale === "vi" ? "en" : "vi";
  render();
});
$("theme").addEventListener("click", () => {
  document.documentElement.dataset.theme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
});
render();
