import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider } from "../../apps/web/src/i18n";
import {
  LoadingRegion,
  LoadingState,
} from "../../apps/web/src/components/LoadingRegion";
import { readLocalePreference } from "../../apps/web/src/locale-preference";

afterEach(() => vi.unstubAllGlobals());
const render = () =>
  renderToStaticMarkup(
    createElement(LanguageProvider, {
      children: createElement(LoadingState),
    }),
  );
describe("selected-language loading", () => {
  it.each(["vi", "en", "invalid", null])(
    "uses the saved locale %s with the existing English default",
    (value) => {
      vi.stubGlobal("localStorage", { getItem: () => value });
      expect(readLocalePreference()).toBe(value === "vi" ? "vi" : "en");
      expect(render()).toContain(value === "vi" ? "Đang tải…" : "Loading…");
      expect(render()).not.toContain("%");
    },
  );
  it("falls back to English when storage is unavailable", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readLocalePreference()).toBe("en");
    expect(render()).toContain("Loading…");
  });
  it("preserves the owning tag and suppresses nested announcements", () => {
    const html = renderToStaticMarkup(
      createElement(LoadingRegion, {
        loading: true,
        children: createElement(
          "section",
          { className: "existing-grid", id: "owner" },
          createElement(LoadingState),
        ),
      }),
    );
    expect(html).toContain(
      '<section class="existing-grid loading-region" id="owner"',
    );
    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).not.toContain("inert");
  });
  it("removes the loader immediately when pending ends", () => {
    const html = renderToStaticMarkup(
      createElement(LoadingRegion, {
        loading: false,
        children: createElement(
          "section",
          null,
          createElement("p", { role: "alert" }, "Retry"),
        ),
      }),
    );
    expect(html).toContain("Retry");
    expect(html).not.toContain('role="status"');
    expect(html).not.toContain('data-loading="true"');
  });
});

import { readFileSync } from "node:fs";
import { loadingMessage } from "../../apps/web/src/loading-messages";
import { createRouteLoading } from "../../apps/web/src/components/route-loading";

it("keeps the independent startup captions aligned with the app catalog", () => {
  const bootstrap = readFileSync(
    "apps/web/public/loading-bootstrap.js",
    "utf8",
  );
  expect(bootstrap).toContain(`vi: "${loadingMessage.vi}"`);
  expect(bootstrap).toContain(`en: "${loadingMessage.en}"`);
});

it("keeps overlapping route imports pending until both settle, without leaking another path", async () => {
  const state = createRouteLoading();
  let first!: () => void, second!: () => void;
  const a = state.load(
    "/projects",
    () =>
      new Promise<void>((resolve) => {
        first = resolve;
      }),
  );
  const b = state.load(
    "/projects",
    () =>
      new Promise<void>((resolve) => {
        second = resolve;
      }),
  );
  expect(state.isPending("/projects")).toBe(true);
  expect(state.isPending("/")).toBe(false);
  first();
  await a;
  expect(state.isPending("/projects")).toBe(true);
  second();
  await b;
  expect(state.isPending("/projects")).toBe(false);
});

it("clears rejected imports and releases unsubscribed listeners", async () => {
  const state = createRouteLoading(),
    listener = vi.fn();
  const off = state.subscribe(listener);
  off();
  await expect(
    state.load("/projects", () => Promise.reject(new Error("chunk failed"))),
  ).rejects.toThrow("chunk failed");
  expect(state.isPending("/projects")).toBe(false);
  await Promise.resolve();
  expect(listener).not.toHaveBeenCalled();
});
