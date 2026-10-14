const $ = (id) => document.getElementById(id);
const messages = {
  vi: {
    switchHint:
      "Đổi tài khoản sẽ bỏ bản nháp và mã lần gửi cũ trên trang này. Giữ bài làm trước khi đổi.",
    language: "Ngôn ngữ",
    notice:
      "Bài mẫu chạy local, có lưu SQLite. Tài khoản Mai/Nam và mật khẩu lab-only là dữ liệu công khai để học; không dùng cho production.",
    login: "Đăng nhập bài mẫu",
    owner: "Tài khoản mẫu",
    password: "Mật khẩu mẫu",
    signin: "Đăng nhập",
    signout: "Đăng xuất",
    title: "Tiêu đề phiếu",
    submit: "Tạo phiếu",
    reconcile: "Kiểm tra lần gửi trước",
    fault: "Thử mất phản hồi",
    tickets: "Phiếu của bạn",
    saved: "Đã lưu phiếu.",
    savedRefreshFailed:
      "Đã lưu phiếu. Chưa tải được danh sách; chọn Tải lại phiếu.",
    refresh: "Tải lại phiếu",
    checkingSession: "Đang kiểm tra đăng nhập…",
    sessionChanged:
      "Tài khoản đã đổi ở tab khác. Đăng nhập lại tài khoản cũ để tiếp tục với bản nháp.",
    unknown: "Chưa rõ đã lưu chưa. Giữ nội dung và kiểm tra lần gửi trước.",
    absent: "Chưa có kết quả cho lần gửi này. Bạn có thể gửi lại cùng mã.",
    empty: "Chưa có phiếu nào.",
    pending: "Đang gửi…",
    signinNeeded: "Đăng nhập để tiếp tục.",
    invalid: "Tiêu đề cần từ 1–80 ký tự.",
    conflict: "Mã lần gửi đã dùng cho nội dung khác. Kiểm tra phiếu cũ trước.",
    failed: "Chưa hoàn tất. Giữ nội dung và thử lại sau.",
    quota:
      "Lab đã đủ 100 phiếu. Mở lab mới sẽ dùng database mới; giữ bài làm trước.",
    noRequest: "Chưa có lần gửi để kiểm tra.",
    signedOut: "Đã đăng xuất.",
  },
  en: {
    switchHint:
      "Changing accounts clears this page’s draft and previous request key. Keep your work before switching.",
    language: "Language",
    notice:
      "Local worked example with SQLite persistence. Mai/Nam and password lab-only are public learning fixtures; not production accounts.",
    login: "Sign in to the lab",
    owner: "Sample account",
    password: "Sample password",
    signin: "Sign in",
    signout: "Sign out",
    title: "Ticket title",
    submit: "Create ticket",
    reconcile: "Check the previous request",
    fault: "Simulate a lost response",
    tickets: "Your tickets",
    saved: "Ticket saved.",
    savedRefreshFailed:
      "Ticket saved. Could not refresh the list; choose Refresh tickets.",
    refresh: "Refresh tickets",
    checkingSession: "Checking sign-in…",
    sessionChanged:
      "Account changed in another tab. Sign in to the original account to continue with your draft.",
    unknown:
      "The outcome is unknown. Keep your input and check the previous request.",
    absent: "No result for this request yet. You can retry using the same key.",
    empty: "No tickets yet.",
    pending: "Sending…",
    signinNeeded: "Sign in to continue.",
    invalid: "Use a title of 1–80 characters.",
    conflict:
      "This request key was used for different content. Check the earlier ticket first.",
    failed: "Could not finish. Keep your input and try again later.",
    quota:
      "The lab has 100 tickets. A new lab uses a fresh database; keep your work first.",
    noRequest: "There is no previous request to check.",
    signedOut: "Signed out.",
  },
};
let locale = "vi",
  owner = null,
  draftOwner = null,
  request = null,
  busy = false,
  uncertain = false,
  faults = false;
const text = (key) => messages[locale][key];
const say = (key) => {
  $("status").textContent = text(key);
  $("status").dataset.key = key;
};
const clearStatus = () => {
  $("status").textContent = "";
  delete $("status").dataset.key;
};
function render() {
  document.documentElement.lang = locale;
  $("language").setAttribute("aria-label", text("language"));
  for (const [id, key] of Object.entries({
    notice: "notice",
    "login-heading": "login",
    "owner-label": "owner",
    "password-label": "password",
    signin: "signin",
    signout: "signout",
    "title-label": "title",
    submit: "submit",
    reconcile: "reconcile",
    fault: "fault",
    refresh: "refresh",
    "tickets-heading": "tickets",
  }))
    $(id).textContent = text(key);
  $("identity").textContent = owner
    ? `${locale === "vi" ? "Tài khoản" : "Account"}: ${owner}`
    : "";
  $("login").hidden = !!owner;
  $("workspace").hidden = !owner;
  for (const id of [
    "submit",
    "fault",
    "reconcile",
    "refresh",
    "signout",
    "signin",
  ])
    $(id).disabled = busy || (["submit", "fault"].includes(id) && uncertain);
  $("fault").hidden = !faults;
  $("title").disabled = busy || uncertain;
  $("language").disabled = busy;
  $("account-note").textContent =
    !owner &&
    draftOwner &&
    $("owner").value !== draftOwner &&
    ($("title").value || request)
      ? text("switchHint")
      : "";
}
async function api(path, { body, fault = false, expectedOwner = owner } = {}) {
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(fault ? { "x-lab-fault": "lost-response" } : {}),
      ...(expectedOwner && !["/api/login", "/api/me"].includes(path)
        ? { "x-lab-owner": expectedOwner }
        : {}),
    },
    signal: AbortSignal.timeout(8000),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  if (!r.ok)
    throw Object.assign(new Error(data.error), {
      code: data.error,
      status: r.status,
    });
  return data;
}
async function list() {
  const data = await api("/api/tickets");
  $("tickets").replaceChildren();
  for (const ticket of data.tickets) {
    const li = document.createElement("li");
    li.textContent = ticket.title;
    li.dataset.id = ticket.id;
    $("tickets").append(li);
  }
  if (!data.tickets.length) {
    const li = document.createElement("li");
    li.textContent = text("empty");
    $("tickets").append(li);
  }
}
async function refreshSaved() {
  say("saved");
  try {
    await list();
  } catch (e) {
    if (["UNAUTHENTICATED", "SESSION_CHANGED"].includes(e.code)) throw e;
    say("savedRefreshFailed");
  }
}
const report = (e) => {
  if (["UNAUTHENTICATED", "SESSION_CHANGED"].includes(e.code)) {
    owner = null;
    $("tickets").replaceChildren();
  }
  say(
    e.code === "LAB_QUOTA"
      ? "quota"
      : e.code === "INVALID_TITLE"
        ? "invalid"
        : e.code === "SESSION_CHANGED"
          ? "sessionChanged"
          : e.code === "UNAUTHENTICATED"
            ? "signinNeeded"
            : e.code === "REQUEST_CONFLICT"
              ? "conflict"
              : "failed",
  );
};
async function run(fn) {
  if (busy) return;
  busy = true;
  render();
  try {
    await fn();
  } catch (e) {
    report(e);
  } finally {
    busy = false;
    render();
  }
}
$("signin").onclick = () =>
  run(async () => {
    const data = await api("/api/login", {
      body: { owner: $("owner").value, password: $("password").value },
    });
    const prior = draftOwner;
    owner = data.owner;
    faults = data.faults;
    if (prior !== owner) {
      $("tickets").replaceChildren();
      $("title").value = "";
      request = null;
      uncertain = false;
    }
    draftOwner = owner;
    clearStatus();
    await list();
  });
$("signout").onclick = () =>
  run(async () => {
    await api("/api/logout", { body: {} });
    owner = null;
    draftOwner = null;
    request = null;
    uncertain = false;
    $("title").value = "";
    $("tickets").replaceChildren();
    say("signedOut");
  });
async function submit(fault = false) {
  if (uncertain) return;
  const title = $("title").value;
  if (!title.trim() || [...title.trim()].length > 80) {
    say("invalid");
    return;
  }
  const payload = { title: title.trim() };
  if (!request || request.input.title !== payload.title)
    request = { requestId: crypto.randomUUID(), input: payload, owner };
  say("pending");
  try {
    await api("/api/tickets", {
      body: { requestId: request.requestId, input: request.input },
      fault,
      expectedOwner: request.owner,
    });
  } catch (e) {
    // A browser/proxy may have retried after the first response was lost.
    // A transient rejection cannot prove that an earlier attempt did not commit.
    const transient =
      (e.status === 429 && e.code !== "LAB_QUOTA") || e.status >= 500;
    if (typeof e.code === "string" && !transient) throw e;
    uncertain = true;
    say("unknown");
    return;
  }
  $("title").value = "";
  request = null;
  await refreshSaved();
}
$("create").onsubmit = (e) => {
  e.preventDefault();
  void run(() => submit());
};
$("fault").onclick = () => run(() => submit(true));
$("reconcile").onclick = () =>
  run(async () => {
    if (!request) {
      say("noRequest");
      return;
    }
    const result = await api(
      "/api/receipts/" + encodeURIComponent(request.requestId),
      { expectedOwner: request.owner },
    );
    uncertain = false;
    if (result.ticket) {
      $("title").value = "";
      request = null;
      await refreshSaved();
    } else say("absent");
  });
$("refresh").onclick = () =>
  run(async () => {
    await list();
    if (!uncertain) clearStatus();
  });
$("language").onchange = () => {
  locale = $("language").value;
  render();
  const key = $("status").dataset.key;
  if (key) say(key);
  if (owner) void run(list);
};
render();
say("checkingSession");
await run(async () => {
  let session;
  try {
    session = await api("/api/me");
  } catch (e) {
    if (e.code !== "UNAUTHENTICATED") throw e;
    clearStatus();
    return;
  }
  owner = session.owner;
  draftOwner = owner;
  faults = session.faults;
  clearStatus();
  await list();
});

$("owner").onchange = render;
