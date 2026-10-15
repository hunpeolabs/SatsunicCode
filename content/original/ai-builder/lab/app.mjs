import { seed, findTickets, submitOnce } from "./model.mjs";
const $ = (id) => document.getElementById(id);
let locale = "vi",
  state = { tickets: structuredClone(seed), receipts: [] },
  nextRequest = 1;
const copy = {
  vi: {
    notice: "Dữ liệu thử trên máy. Tải lại trang sẽ xóa thay đổi.",
    create: "Tạo phiếu",
    title: "Tiêu đề",
    hint: "Tối đa 80 ký tự, không để trống.",
    owner: "Người phụ trách",
    failure: "Thử lỗi lưu (giả lập)",
    heading: "Phiếu hỗ trợ",
    search: "Tìm theo tiêu đề",
    empty: "Không tìm thấy phiếu. Thử từ khác.",
    saving: "Đang lưu…",
    saved: "Đã thêm phiếu trong phiên này.",
    failed: "Chưa lưu được. Nội dung vẫn còn; bỏ chọn thử lỗi rồi gửi lại.",
    invalidTitle: "Nhập tiêu đề từ 1 đến 80 ký tự.",
    invalid: "Chưa tạo được phiếu. Kiểm tra bài làm ở chặng 07 và 10.",
    open: "Đang mở",
    closed: "Đã đóng",
    count: (n) => `${n} phiếu`,
    lang: "Switch to English",
  },
  en: {
    notice: "Local sample data. Reloading clears your changes.",
    create: "Create ticket",
    title: "Title",
    hint: "Up to 80 characters. Cannot be blank.",
    owner: "Assignee",
    failure: "Simulate a save failure",
    heading: "Support tickets",
    search: "Search titles",
    empty: "No matching tickets. Try another word.",
    saving: "Saving…",
    saved: "Ticket added for this session.",
    failed:
      "Could not save. Your text is still here; turn off the simulated failure and try again.",
    invalidTitle: "Enter a title with 1 to 80 characters.",
    invalid: "Could not create a ticket. Check your work in stages 07 and 10.",
    open: "Open",
    closed: "Closed",
    count: (n) => `${n} ${n === 1 ? "ticket" : "tickets"}`,
    lang: "Chuyển sang tiếng Việt",
  },
};
let feedbackKey = "";
function message(key) {
  feedbackKey = key;
  $("feedback").textContent = key ? copy[locale][key] : "";
}
function render() {
  const c = copy[locale];
  document.documentElement.lang = locale;
  for (const [id, key] of Object.entries({
    notice: "notice",
    "create-heading": "create",
    "title-label": "title",
    "title-hint": "hint",
    "owner-label": "owner",
    "failure-label": "failure",
    "list-heading": "heading",
    "search-label": "search",
  }))
    $(id).textContent = c[key];
  $("save").textContent = c.create;
  $("language").textContent = locale === "vi" ? "English" : "Tiếng Việt";
  $("language").setAttribute("aria-label", c.lang);
  const rows = findTickets(state.tickets, $("search").value);
  $("count").textContent = c.count(rows.length);
  $("tickets").replaceChildren();
  if (!rows.length) {
    const li = document.createElement("li");
    li.textContent = c.empty;
    $("tickets").append(li);
  }
  for (const row of rows) {
    const li = document.createElement("li"),
      heading = document.createElement("strong"),
      detail = document.createElement("span");
    heading.textContent = row.title;
    detail.textContent = `${row.id} · ${row.owner === "mai" ? "Mai" : "Nam"} · ${c[row.status] ?? row.status}`;
    li.append(heading, detail);
    $("tickets").append(li);
  }
  message(feedbackKey);
}
$("language").addEventListener("click", () => {
  locale = locale === "vi" ? "en" : "vi";
  render();
});
$("search").addEventListener("input", render);
$("create").addEventListener("submit", async (event) => {
  event.preventDefault();
  const save = $("save");
  if (save.disabled) return;
  save.disabled = true;
  $("create").setAttribute("aria-busy", "true");
  message("saving");
  const input = { title: $("title").value, owner: $("owner").value };
  try {
    await new Promise((resolve) => setTimeout(resolve, 250));
    if ($("fail-next").checked) {
      message("failed");
      return;
    }
    const result = submitOnce(state, {
      requestId: `click-${nextRequest}`,
      input,
    });
    state = result.state;
    nextRequest++;
    $("title").value = "";
    $("title").removeAttribute("aria-invalid");
    render();
    message("saved");
  } catch (error) {
    const invalid = error.message === "INVALID_TITLE";
    $("title").setAttribute("aria-invalid", String(invalid));
    message(invalid ? "invalidTitle" : "invalid");
  } finally {
    save.disabled = false;
    $("create").removeAttribute("aria-busy");
  }
});
render();
