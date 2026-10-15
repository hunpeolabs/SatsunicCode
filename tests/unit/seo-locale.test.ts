import { afterEach, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider, useLanguage } from "../../apps/web/src/i18n";
import { LocaleLink } from "../../apps/web/src/seo/LocaleLink";
afterEach(() => vi.unstubAllGlobals());
function Example() {
  const { locale } = useLanguage();
  return createElement(
    "div",
    { lang: locale },
    createElement(
      LocaleLink,
      { to: "/projects?stage=idea#guide" },
      "AI Builder",
    ),
    createElement(LocaleLink, { to: "/account" }, "Account"),
  );
}
function render(route: string) {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [route] },
      createElement(LanguageProvider, { children: createElement(Example) }),
    ),
  );
}
it("public URL language wins over stored preference and preserves private preference", () => {
  vi.stubGlobal("localStorage", { getItem: () => "vi" });
  expect(render("/projects")).toContain('lang="en"');
  expect(render("/account")).toContain('lang="vi"');
  expect(render("/projects?lang=en")).toContain('lang="en"');
});
it("Vietnamese navigation keeps query/hash and leaves private destinations intact", () => {
  vi.stubGlobal("localStorage", { getItem: () => "en" });
  const html = render("/?lang=vi");
  expect(html).toContain("/projects?stage=idea&amp;lang=vi#guide");
  expect(html).toContain('href="/account"');
});

it("allows an unsaved-work listener to cancel language change before persisting preference", () => {
  const target = new EventTarget(), setItem = vi.fn();
  const cancel = vi.fn((event: Event) => event.preventDefault());
  target.addEventListener("language:before-change", cancel);
  vi.stubGlobal("window", target);
  vi.stubGlobal("localStorage", { getItem: () => "en", setItem });
  let toggle = () => {};
  function Capture() {
    toggle = useLanguage().toggle;
    return null;
  }
  renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ["/studio"] },
    createElement(LanguageProvider, { children: createElement(Capture) })));
  toggle();
  expect(cancel).toHaveBeenCalledOnce();
  expect(cancel.mock.calls[0]![0].defaultPrevented).toBe(true);
  expect(setItem).not.toHaveBeenCalled();
});
