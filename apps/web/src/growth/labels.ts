export function featureLabel(value: string, en = false) {
  return (
    (
      {
        dsa: ["DSA", "DSA"],
        "ai-builder": ["AI Builder", "AI Builder"],
        roadmaps: ["Lộ trình", "Roadmaps"],
        projects: ["Dự án", "Projects"],
        interviews: ["Phỏng vấn", "Interviews"],
        ask: ["Ask Feedcode", "Ask Feedcode"],
        global: ["Toàn bộ", "All features"],
      } as Record<string, string[]>
    )[value]?.[en ? 1 : 0] ?? value
  );
}
export function verdictLabel(value: string, en = false) {
  return (
    (
      {
        FAILED_INFRA: ["Lỗi hệ thống", "Infrastructure failure"],
        ACCEPTED: ["Đúng", "Accepted"],
        WRONG_ANSWER: ["Chưa đúng", "Wrong answer"],
        TIME_LIMIT: ["Quá thời gian", "Time limit"],
        MEMORY_LIMIT: ["Quá bộ nhớ", "Memory limit"],
        COMPILE_ERROR: ["Lỗi biên dịch", "Compile error"],
        RUNTIME_ERROR: ["Lỗi khi chạy", "Runtime error"],
      } as Record<string, string[]>
    )[value]?.[en ? 1 : 0] ?? value
  );
}
export function sourceLabel(value: string, en = false) {
  return (
    (
      {
        direct: ["Trực tiếp", "Direct"],
        referral: ["Trang giới thiệu", "Referral"],
        unknown: ["Chưa rõ", "Unknown"],
        newsletter: ["Bản tin", "Newsletter"],
      } as Record<string, string[]>
    )[value]?.[en ? 1 : 0] ?? value.charAt(0).toUpperCase() + value.slice(1)
  );
}
export function countryLabel(value: string | null, en = false) {
  if (!value || value === "unknown") return en ? "Not shared" : "Chưa chia sẻ";
  try {
    return (
      new Intl.DisplayNames([en ? "en" : "vi"], { type: "region" }).of(value) ??
      value
    );
  } catch {
    return value;
  }
}

export function activityLabel(value: string, en = false) {
  const labels: Record<string, [string, string]> = {
    page: ["Ghé thăm", "Visit"],
    open: ["Mở", "Open"],
    run_intent: ["Bấm Chạy", "Run click"],
    submit_intent: ["Bấm Nộp", "Submit click"],
    activation: ["Bắt đầu học", "Start learning"],
    bookmark_saved: ["Lưu bài", "Bookmark saved"],
    progress_saved: ["Lưu tiến độ", "Progress saved"],
  };
  return labels[value]?.[en ? 1 : 0] ?? verdictLabel(value, en);
}
