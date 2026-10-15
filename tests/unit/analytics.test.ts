import { describe, it, expect, vi } from "vitest";
import {
  acquisition,
  analyticsRoute,
  createAnalytics,
  type AnalyticsSink,
} from "../../apps/web/src/analytics";
function fixture(enabled = true) {
  const sink: AnalyticsSink = {
    event: vi.fn(),
    collection: vi.fn(),
    consent: vi.fn(),
    defaults: vi.fn(),
  };
  const load = vi.fn(async () => sink);
  const client = createAnalytics(load, enabled, "https://feedcode.test");
  return { client, sink, load };
}
const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};
describe("content-free Analytics", () => {
  it("does not load or collect without explicit consent, including emulator configuration", async () => {
    for (const enabled of [true, false]) {
      const { client, load } = fixture(enabled);
      client.navigate("/practice?email=private@example.com", "first");
      client.track("run_intent");
      client.setConsent("denied");
      await flush();
      expect(load).not.toHaveBeenCalled();
      if (!enabled) {
        client.setConsent("granted");
        await flush();
        expect(load).not.toHaveBeenCalled();
      }
    }
  });
  it("sanitizes identifiers, access routes, raw query strings and referrer paths", () => {
    expect(analyticsRoute("/practice/private-id?token=secret")).toBe(
      "/practice/:problem",
    );
    for (const path of [
      "/studio",
      "/admin",
      "/account/access",
      "/account/person",
      "/progress",
      "/settings",
      "/community/moderation",
      "/unknown",
    ])
      expect(analyticsRoute(path)).toBeNull();
    const a = acquisition(
      "https://feedcode.test/?utm_source=google&utm_medium=cpc&utm_campaign=launch&utm_term=private%40email.com&utm_content=secret-person",
      "https://www.google.com/search?q=private",
    );
    expect(a).toEqual({
      campaign_source: "google",
      campaign_medium: "cpc",
      campaign_name: "launch",
      page_referrer: "https://google.com/",
      referral_source: "google.com",
    });
    expect(
      acquisition(
        "https://feedcode.test/",
        "https://private-person.example/profile?secret=1",
      ),
    ).toEqual({ page_referrer: "", referral_source: "other_referral" });
    expect(
      acquisition("https://feedcode.test/", "https://feedcode.test/private"),
    ).toEqual({});
    expect(acquisition("bad", "bad")).toEqual({});
  });
  it("deduplicates navigation/remount and records back navigation, without replaying pre-consent clicks", async () => {
    const { client, sink, load } = fixture();
    client.navigate("/", "one");
    client.track("navigation");
    client.setConsent("granted");
    await flush();
    client.navigate("/", "one");
    client.setConsent("granted");
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(sink.event).toHaveBeenCalledTimes(1);
    client.navigate("/practice", "two");
    await flush();
    client.navigate("/", "one");
    await flush();
    expect(sink.event).toHaveBeenCalledTimes(3);
    client.track("navigation", "/practice/person?secret=abc");
    expect(sink.event).toHaveBeenLastCalledWith(
      "navigation",
      expect.objectContaining({ destination_route: "/practice/:problem" }),
    );
  });
  it("stops on revocation and private routes, resumes only eligible pages", async () => {
    const { client, sink } = fixture();
    client.navigate("/", "one");
    client.setConsent("granted");
    await flush();
    client.setConsent("denied");
    client.track("run_intent");
    await flush();
    expect(sink.collection).toHaveBeenLastCalledWith(false);
    expect(sink.event).toHaveBeenCalledTimes(1);
    client.navigate("/account/access?code=secret", "two");
    client.setConsent("granted");
    await flush();
    expect(sink.event).toHaveBeenCalledTimes(1);
    expect(sink.collection).toHaveBeenLastCalledWith(false);
    client.navigate("/practice", "three");
    await flush();
    expect(sink.event).toHaveBeenCalledTimes(2);
  });
  it("fences pending SDK initialization when consent or route changes", async () => {
    const sink: AnalyticsSink = {
      event: vi.fn(),
      collection: vi.fn(),
      consent: vi.fn(),
      defaults: vi.fn(),
    };
    let resolve!: (sink: AnalyticsSink) => void;
    const client = createAnalytics(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
      true,
      "https://feedcode.test",
    );
    client.navigate("/", "one");
    client.setConsent("granted");
    client.track("run_intent");
    client.setConsent("denied");
    resolve(sink);
    await flush();
    expect(sink.event).not.toHaveBeenCalled();
    expect(sink.collection).toHaveBeenLastCalledWith(false);
  });
  it("never sends arbitrary event values and isolates dependency failures", async () => {
    const { client, sink } = fixture();
    client.navigate("/", "one");
    client.setConsent("granted");
    await flush();
    client.track("progress_saved", "private@example.com");
    expect(sink.event).toHaveBeenLastCalledWith("progress_saved", {
      page_title: "/",
      page_location: "https://feedcode.test/",
    });
    client.track("raw_secret" as never);
    expect(sink.event).toHaveBeenCalledTimes(2);
    vi.mocked(sink.event).mockImplementation(() => {
      throw Error("blocked");
    });
    expect(() => client.track("run_intent")).not.toThrow();
    for (const load of [
      async () => null,
      async () => {
        throw Error("unsupported");
      },
    ]) {
      const unsupported = createAnalytics(load, true, "https://feedcode.test");
      unsupported.navigate("/", "one");
      unsupported.setConsent("granted");
      unsupported.track("run_intent");
      await flush();
    }
  });
});

describe("Firebase SDK adapter contract (stubbed, no provider traffic)", () => {
  it("sets denied defaults, suppresses automatic page views and disables collection before revocation", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_FIREBASE_ENV", "production");
    vi.stubEnv("VITE_FIREBASE_MEASUREMENT_ID", "G-TEST123");
    vi.stubEnv("VITE_FIREBASE_ANALYTICS_REVIEWED", "true");
    const calls: string[] = [];
    const sdk = {
      isSupported: vi.fn(async () => true),
      initializeAnalytics: vi.fn(() => ({ app: "stub" })),
      setConsent: vi.fn((value: { analytics_storage: string }) => {
        calls.push(`consent:${value.analytics_storage}`);
      }),
      setAnalyticsCollectionEnabled: vi.fn(
        (_instance: unknown, value: boolean) => {
          calls.push(`collection:${value}`);
        },
      ),
      setDefaultEventParameters: vi.fn(),
      logEvent: vi.fn(),
    };
    vi.doMock("firebase/analytics", () => sdk);
    vi.doMock("../../apps/web/src/firebase", () => ({ app: { name: "stub" } }));
    try {
      const module = await import("../../apps/web/src/analytics");
      module.analytics.navigate("/", "first");
      expect(sdk.initializeAnalytics).not.toHaveBeenCalled();
      module.analytics.setConsent("granted");
      await vi.waitFor(() => expect(sdk.logEvent).toHaveBeenCalledTimes(1));
      expect(sdk.initializeAnalytics).toHaveBeenCalledWith(
        { name: "stub" },
        expect.objectContaining({
          config: expect.objectContaining({
            send_page_view: false,
            page_referrer: "",
            allow_google_signals: false,
          }),
        }),
      );
      calls.length = 0;
      module.analytics.setConsent("denied");
      expect(calls).toEqual(["collection:false", "consent:denied"]);
      module.analytics.track("run_intent");
      await flush();
      expect(sdk.logEvent).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
      vi.doUnmock("firebase/analytics");
      vi.doUnmock("../../apps/web/src/firebase");
      vi.resetModules();
    }
  });
});
