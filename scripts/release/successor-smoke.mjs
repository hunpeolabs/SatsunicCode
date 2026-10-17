// Public browser smoke only. Authenticated/manual observation remains separate.
import { assert, canonical, sha256 } from "./core.mjs";
export async function successorPublicSmoke({
  prepared,
  state,
  verifyProvider,
  browserPort,
  fetchPort = fetch,
  clock = Date.now,
}) {
  assert(
    state.complete &&
      state.mode === "forward" &&
      state.phase === "IDLE" &&
      state.index === 8 &&
      !state.blocked,
    "SUCCESSOR_SMOKE_DEPLOYMENT_REQUIRED",
  );
  await verifyProvider();
  const startedAt = clock(),
    browser = await browserPort(),
    errors = [],
    requests = [];
  try {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        locale: "en-US",
      }),
      page = await context.newPage();
    page.on("pageerror", () => errors.push("PAGE_ERROR"));
    page.on("request", (request) => {
      const u = new URL(request.url());
      if (["localhost", "127.0.0.1", "[::1]"].includes(u.hostname))
        errors.push("EMULATOR_REQUEST");
      if (
        u.origin === "https://feedcode.me" &&
        u.pathname.startsWith("/assets/")
      )
        requests.push(u.pathname);
    });
    const routes = [];
    for (const lang of ["en", "vi"])
      for (const pathname of ["/", "/roadmaps/dsa", "/projects", "/settings"]) {
        const route = `${pathname}?lang=${lang}`,
          response = await page.goto(`https://feedcode.me${route}`, {
            waitUntil: "domcontentloaded",
            timeout: 30000,
          });
        assert(response?.ok(), "SUCCESSOR_SMOKE_ROUTE_FAILED");
        const headings = {
          "/": lang === "en" ? /^Choose your path\./ : /^Chọn lộ trình\./,
          "/roadmaps/dsa": lang === "en" ? /^DSA Roadmap$/ : /^Lộ trình DSA$/,
          "/projects":
            lang === "en" ? /^AI Builder Roadmap$/ : /^Lộ trình AI Builder$/,
          "/settings": lang === "en" ? /^Settings$/ : /^Cài đặt$/,
        };
        await page
          .getByRole("heading", { level: 1, name: headings[pathname] })
          .first()
          .waitFor({ state: "visible", timeout: 30000 });
        await page
          .locator(`html[lang="${lang}"]`)
          .waitFor({ state: "attached", timeout: 5000 });
        if (pathname === "/settings")
          await page
            .getByRole("heading", {
              level: 2,
              name: lang === "en" ? /^Preferences$/ : /^Tùy chọn cá nhân$/,
            })
            .waitFor({ state: "visible", timeout: 30000 });
        await page
          .locator("main")
          .waitFor({ state: "visible", timeout: 30000 });
        await page
          .locator("#root")
          .waitFor({ state: "visible", timeout: 5000 });
        assert(
          (await page.locator("#root").innerText()).trim().length > 20,
          "SUCCESSOR_SMOKE_EMPTY_APP",
        );
        const url = new URL(page.url());
        assert(
          url.origin === "https://feedcode.me" &&
            url.pathname === pathname &&
            url.searchParams.get("lang") === lang,
          "SUCCESSOR_SMOKE_LOCALE_LOST",
        );
        assert(
          !(await page.locator("h1,h2").allTextContents()).some((t) =>
            /^(?:404|page not found|not found|không tìm thấy trang)$/i.test(
              t.trim(),
            ),
          ),
          "SUCCESSOR_SMOKE_NOT_FOUND",
        );
        routes.push(route);
      }
    assert(
      errors.length === 0 &&
        requests.length > 0 &&
        requests.every((p) => Object.hasOwn(prepared.composition.files, p)),
      "SUCCESSOR_SMOKE_RUNTIME_OR_ASSET_DRIFT",
    );
    const response = await fetchPort(
      "https://us-central1-satsuniccode.cloudfunctions.net/getLearnerDashboard",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: {} }),
        signal: AbortSignal.timeout(15000),
        redirect: "error",
      },
    );
    assert(
      [401, 403].includes(response.status),
      "SUCCESSOR_SMOKE_ANONYMOUS_NOT_DENIED",
    );
    assert(response.body, "SUCCESSOR_SMOKE_DENIAL_EMPTY");
    const reader = response.body.getReader(),
      chunks = [];
    let size = 0;
    try {
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.length;
        assert(size <= 65536, "SUCCESSOR_SMOKE_DENIAL_TOO_LARGE");
        chunks.push(part.value);
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    const denial = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    assert(
      ["UNAUTHENTICATED", "PERMISSION_DENIED"].includes(denial.error?.status),
      "SUCCESSOR_SMOKE_DENIAL_INVALID",
    );
    await verifyProvider();
    return {
      schemaVersion: 1,
      state: "ANONYMOUS_SMOKE_PASSED_PENDING_AUTHENTICATED_ACCEPTANCE",
      intentHash: sha256(canonical(prepared.intent)),
      checkpointHash: sha256(canonical(state.snapshot)),
      startedAt,
      observedAt: clock(),
      routes,
      assetsHash: sha256(canonical([...new Set(requests)].sort())),
      anonymousDenial: denial.error.status,
      authenticatedAcceptance: "NOT_VERIFIED",
      fullRelease: "NOT_VERIFIED",
    };
  } finally {
    await browser.close();
  }
}
