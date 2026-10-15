import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { NavigationLink, isPracticePath } from "../../apps/web/src/components/NavigationLink";

function render(to: string | { pathname: string }, className?: string, initial = "/") {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [initial] },
      createElement(NavigationLink, { to, className, onClick: () => { throw new Error("Unexpected navigation"); } }, "Problem title")),
  );
}

describe("Practice navigation removal", () => {
  it.each(["/practice", "/practice/", "/practice/peak-requests", "/practice?track=dsa", "/PRACTICE/test", "/%70ractice/test"])("keeps %s descriptive and non-interactive", path => {
    expect(isPracticePath(path)).toBe(true);
    expect(render(path)).toBe("<span>Problem title</span>");
  });
  it("covers object destinations and relative links inside Practice", () => {
    expect(render({ pathname: "/practice/test" })).toBe("<span>Problem title</span>");
    expect(render("practice/other")).not.toContain("<a");
  });
  it("omits action-only buttons instead of leaving dead controls", () => {
    expect(render("/practice/test", "button primary")).toBe("");
  });
  it.each(["/roadmaps/dsa", "/progress", "/published/version", "/practice-guide"])("preserves %s navigation", path => {
    expect(render(path)).toContain(`href="${path}"`);
  });
  it("handles malformed encoding without throwing", () => {
    expect(isPracticePath("/practice/%invalid")).toBe(true);
    expect(isPracticePath("/roadmaps/%invalid")).toBe(false);
  });
});
