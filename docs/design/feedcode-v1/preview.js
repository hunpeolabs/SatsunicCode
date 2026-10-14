/* Isolated design controls. No application state, cookies, network calls or persistence. */
let locale = "vi";
const root = document.documentElement;
const language = document.getElementById("language");
const theme = document.getElementById("theme");
function updateThemeLabel() {
  const dark = root.dataset.theme === "dark";
  theme.setAttribute("aria-pressed", String(dark));
  theme.setAttribute(
    "aria-label",
    locale === "vi"
      ? dark
        ? "Chuyển sang giao diện sáng"
        : "Chuyển sang giao diện tối"
      : dark
        ? "Switch to light theme"
        : "Switch to dark theme",
  );
  document.querySelector('meta[name="theme-color"]').content = dark
    ? "#0c1517"
    : "#f2f7f5";
}
language.addEventListener("click", () => {
  locale = locale === "vi" ? "en" : "vi";
  root.lang = locale;
  document.querySelectorAll("[data-vi][data-en]").forEach((element) => {
    element.textContent = element.dataset[locale].replaceAll("\\n", "\n");
  });
  document
    .querySelectorAll("[data-label-vi][data-label-en]")
    .forEach((element) => {
      element.setAttribute(
        "aria-label",
        element.dataset[locale === "vi" ? "labelVi" : "labelEn"],
      );
    });
  document
    .querySelector(".signature")
    .setAttribute(
      "aria-label",
      locale === "vi" ? "Logo Feedcode" : "Feedcode logo",
    );
  document
    .querySelector(".site-header .site-brand")
    .setAttribute(
      "aria-label",
      locale === "vi" ? "Feedcode — bản xem trước" : "Feedcode — preview",
    );
  document
    .querySelector(".mobile-menu nav")
    .setAttribute(
      "aria-label",
      locale === "vi"
        ? "Điều hướng di động bản mẫu"
        : "Prototype mobile navigation",
    );
  document
    .querySelector(".track-labels")
    .setAttribute(
      "aria-label",
      locale === "vi"
        ? "Các hướng học minh họa"
        : "Illustrative learning paths",
    );
  document.getElementById("graph-title").textContent =
    locale === "vi" ? "Minh họa lộ trình DSA" : "Illustrative DSA roadmap";
  language.textContent = locale === "vi" ? "EN" : "VI";
  language.setAttribute(
    "aria-label",
    locale === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt",
  );
  document.title =
    locale === "vi"
      ? "Feedcode — Bộ nhận diện đề xuất"
      : "Feedcode — Proposed brand identity";
  updateThemeLabel();
});
theme.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  updateThemeLabel();
});
document.querySelectorAll(".mobile-menu nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelector(".mobile-menu").open = false;
  });
});
updateThemeLabel();
