/* Runs before the app bundle; keep the two captions aligned with loading-messages.ts. */
(() => {
  const boot = document.querySelector("[data-loading-bootstrap]");
  if (!boot) return;
  let locale = "en",
    theme = "dark";
  try {
    locale = localStorage.getItem("satsuniccode.locale") === "vi" ? "vi" : "en";
    theme =
      localStorage.getItem("satsuniccode.theme") === "light" ? "light" : "dark";
  } catch {
    /* Existing English/dark defaults when storage is blocked. */
  }
  document.documentElement.lang = locale;
  document.body.dataset.theme = theme;
  const label = boot.querySelector("[data-loading-label]");
  if (label) {
    label.textContent = { vi: "Đang tải…", en: "Loading…" }[locale];
    label.lang = locale;
  }
  const visibility = () => {
    boot.dataset.loadingQuiet = String(document.hidden);
  };
  const timer = window.setTimeout(() => {
    boot.dataset.loadingQuiet = "true";
    document.removeEventListener("visibilitychange", visibility);
  }, 5000);
  document.addEventListener("visibilitychange", visibility);
  visibility();
  window.addEventListener(
    "feedcode:ready",
    () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
    },
    { once: true },
  );
})();
