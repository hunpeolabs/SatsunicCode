import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const state = vi.hoisted(() => ({ ready: false, failed: false }));
vi.mock("../../apps/web/src/session", () => ({
  useSession: () => null,
  useAccountControls: () => state,
}));
vi.mock("../../apps/web/src/i18n", () => ({
  useLanguage: () => ({
    locale: "vi",
    toggle: () => {},
    t: (value: { vi: string }) => value.vi,
  }),
  text: (vi: string, en: string) => ({ vi, en }),
}));
vi.mock("react-router-dom", () => ({
  Link: ({ children }: any) => createElement("a", null, children),
  useSearchParams: () => [new URLSearchParams(), () => {}],
  useBlocker: () => ({ state: "unblocked" }),
}));
vi.mock("../../apps/web/src/studio/api", () => ({
  studioApi: {},
  studioError: () => "",
}));
vi.mock("../../apps/web/src/components/GoogleAction", () => ({
  default: ({ children }: any) => createElement("button", null, children),
}));
import Studio from "../../apps/web/src/studio/Studio";
describe("Studio access states", () => {
  const render = () =>
    renderToStaticMarkup(
      createElement(Studio, { dark: false, onTheme: () => {} }),
    );
  it("shows recovery when auth fails before ready", () => {
    state.ready = false;
    state.failed = true;
    const html = render();
    expect(html).toContain("Chưa kết nối được tài khoản");
    expect(html).toContain("Tải lại");
    expect(html).not.toContain("Đang mở Studio");
  });
  it("distinguishes loading from signed-out access", () => {
    state.failed = false;
    state.ready = false;
    expect(render()).toContain("Đang mở Studio");
    state.ready = true;
    expect(render()).toContain("Đăng nhập vào Studio");
    expect(render()).not.toContain("Đang mở Studio");
  });
});
