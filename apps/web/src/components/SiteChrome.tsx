import { trackAction } from "../analytics";
import { usePublicSiteConfig } from "../studio/PublicSiteConfig";
import AccountMenu from "./AccountMenu";
import Brand from "./Brand";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { LocaleLink as Link, LocaleNavLink as NavLink } from "../seo/LocaleLink";
import { useLanguage, text } from "../i18n";
import { isPracticePath } from "./NavigationLink";
const links = [
  ["/roadmaps", text("Lộ trình", "Roadmaps")],
  ["/projects", text("AI Builder", "AI Builder")],
  ["/interview-board", text("Phỏng vấn", "Interviews")],
] as const;
export function SiteHeader({
  dark,
  onTheme,
}: {
  dark: boolean;
  onTheme: () => void;
}) {
  const { t, locale, toggle } = useLanguage();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const config = usePublicSiteConfig();
  const primaryLinks = config
    ? config.navigation.filter((n) => !isPracticePath(n.path)).map(
        (n) =>
          [
            n.path,
            n.path === "/projects" &&
            /^(Projects(?: & Labs)?|Dự án(?: & bài thực hành)?)$/i.test(
              n.label.en,
            )
              ? text("AI Builder", "AI Builder")
              : n.label,
          ] as const,
      )
    : links;
  const location = useLocation();
  const [compact, setCompact] = useState(false);
  useEffect(() => setOpen(false), [location.key]);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 1100px)");
    const onResize = () => {
      if (mobile.matches) return;
      // Move focus only if its current mobile control is about to disappear.
      const active = document.activeElement;
      if (
        active === menuTrigger.current ||
        header.current?.querySelector(".mobile-nav")?.contains(active)
      )
        header.current?.querySelector<HTMLAnchorElement>(".brand")?.focus();
      setOpen(false);
    };
    mobile.addEventListener("change", onResize);
    return () => mobile.removeEventListener("change", onResize);
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        setOpen(false);
        menuTrigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => {
    const onScroll = () => {
      if (open) return;
      setCompact((previous) =>
        window.scrollY > 72 ? true : window.scrollY < 24 ? false : previous,
      );
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);
  return (
    <header
      ref={header}
      data-menu-open={open}
      className={`site-header clean-header${compact ? " is-compact" : ""}`}
      onClickCapture={(event) => {
        if ((event.target as Element).closest(".account-menu")) setOpen(false);
      }}
    >
      <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)}
        className="brand"
        to="/"
        aria-label={t(text("Feedcode — trang chủ", "Feedcode — homepage"))}
      >
        <Brand />
      </Link>
      <nav
        className="primary-nav"
        aria-label={t(text("Điều hướng sản phẩm", "Product navigation"))}
      >
        {primaryLinks.map(([to, label]) => (
          <NavLink onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} key={to} to={to}>
            <span className="nav-symbol" aria-hidden="true">
              {to === "/roadmaps"
                ? "⌘"
                : to === "/projects"
                  ? "◇"
                  : "▱"}
            </span>
            {t(label)}
          </NavLink>
        ))}
        <details className="more-nav" key={location.pathname}>
          <summary>
            {t(text("Cộng đồng", "Community"))}
            <svg
              className="community-chevron"
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4 6 L8 10 L12 6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </summary>
          <div>
            <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} to="/companies">
              {t(text("Đánh giá công ty", "Company Reviews"))}
            </Link>
            <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} to="/salaries">
              {t(text("Chia sẻ thu nhập", "Salary Sharing"))}
            </Link>
            <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} to="/progress">
              {t(text("Tiến độ của tôi", "My Progress"))}
            </Link>
          </div>
        </details>
      </nav>
      <div className="header-tools">
        <button
          className="desktop-setting"
          onClick={toggle}
          aria-label={t(text("Đổi ngôn ngữ", "Change language"))}
        >
          {locale === "vi" ? "EN" : "VI"}
        </button>
        <button
          className="desktop-setting"
          onClick={onTheme}
          aria-label={t(
            text("Đổi giao diện sáng/tối", "Toggle light/dark theme"),
          )}
        >
          {dark ? "☀" : "☾"}
        </button>
        <button
          ref={menuTrigger}
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => {
            if (!open) {
              // Use the account control's existing close action for keyboard
              // activation too; its outside-pointer handler covers pointer input.
              header.current
                ?.querySelector<HTMLButtonElement>(
                  '.account-trigger[aria-expanded="true"]',
                )
                ?.click();
            }
            setOpen(!open);
          }}
          aria-label={t(
            open
              ? text("Đóng menu điều hướng", "Close navigation menu")
              : text("Menu — mở điều hướng", "Menu — open navigation"),
          )}
        >
          {!open && <span>Menu</span>}
          <span className="menu-toggle-lines" aria-hidden="true" />
        </button>
        <AccountMenu />
      </div>
      <div
        id="mobile-nav"
        className="mobile-nav"
        data-open={open}
        aria-hidden={!open}
        inert={!open}
      >
        <nav
          className="mobile-nav-links"
          aria-label={t(text("Điều hướng di động", "Mobile navigation"))}
        >
          {[
            ...primaryLinks,
            ["/companies", text("Đánh giá công ty", "Company Reviews")],
            ["/salaries", text("Thu nhập", "Salaries")],
            ["/progress", text("Tiến độ", "My Progress")],
          ].map(([to, label]) => (
            <NavLink
              key={to as string}
              to={to as string}
              onClick={(e) => {
                trackAction("navigation", e.currentTarget.pathname);
                setOpen(false);
              }}
            >
              {t(label as ReturnType<typeof text>)}
            </NavLink>
          ))}
        </nav>
        <div className="mobile-nav-settings">
          <button
            type="button"
            onClick={toggle}
            aria-label={t(
              text(
                "Đổi ngôn ngữ, hiện tại Tiếng Việt",
                "Change language, currently English",
              ),
            )}
          >
            <small>{t(text("Ngôn ngữ", "Language"))}</small>
            <span>{locale === "vi" ? "Tiếng Việt" : "English"} ↔</span>
          </button>
          <button
            type="button"
            onClick={onTheme}
            aria-label={t(
              text(
                `Đổi giao diện sáng/tối, hiện tại ${dark ? "Tối" : "Sáng"}`,
                `Toggle light/dark theme, currently ${dark ? "Dark" : "Light"}`,
              ),
            )}
          >
            <small>{t(text("Giao diện", "Theme"))}</small>
            <span>
              {t(dark ? text("Tối", "Dark") : text("Sáng", "Light"))} ◐
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
export function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} className="brand" to="/">
            <Brand />
          </Link>
          <span className="labs-credit">
            by <strong>HunpeoLabs</strong>
          </span>
        </div>
        <nav
          className="footer-links"
          aria-label={t(text("Điều hướng cuối trang", "Footer navigation"))}
        >
          <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} to="/roadmaps">{t(text("Lộ trình", "Roadmaps"))}</Link>
          <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} to="/projects">{t(text("AI Builder", "AI Builder"))}</Link>
          <Link onClick={(e) => trackAction("navigation", e.currentTarget.pathname)} to="/interview-board">
            {t(text("Phỏng vấn", "Interviews"))}
          </Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} HunpeoLabs</span>
        <span>
          {t(
            text(
              "Học bằng thực hành. Tiến bộ bằng bằng chứng.",
              "Learn through practice. Progress through evidence.",
            ),
          )}
        </span>
      </div>
    </footer>
  );
}
