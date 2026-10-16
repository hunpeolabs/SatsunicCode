import { measureAction } from "./growth/events";
/** Content-free telemetry. No event backlog: consent never replays earlier actions. */
export type Consent = "granted" | "denied" | null;
export const consentKey = "feedcode.analytics-consent.v2";
const actions = [
  "navigation",
  "track_select",
  "topic_select",
  "practice_open",
  "login_intent",
  "bookmark_intent",
  "progress_intent",
  "run_intent",
  "submit_intent",
] as const;
export type AnalyticsAction = (typeof actions)[number];
const outcomes = ["login", "bookmark_saved", "progress_saved"] as const;
export type AnalyticsOutcome = (typeof outcomes)[number];
const statuses = [
  "NOT_STARTED",
  "LEARNING",
  "PRACTICED",
  "NEEDS_REVIEW",
  "REVIEWED",
  "added",
  "removed",
  "google",
];
const tracks = [
  "dsa",
  "ai-engineer",
  "cybersecurity",
  "web-developer",
  "mobile-developer",
  "game-developer",
];
export function analyticsRoute(path: string): string | null {
  const pathname = path.split(/[?#]/)[0] ?? "";
  if (
    [
      "/",
      "/roadmaps",
      "/practice",
      "/projects",
      "/companies",
      "/salaries",
      "/interview-board",
    ].includes(pathname)
  )
    return pathname;
  if (/^\/roadmaps\/[^/]+$/.test(pathname)) return "/roadmaps/:track";
  if (/^\/practice\/[^/]+$/.test(pathname)) return "/practice/:problem";
  if (/^\/learn\/[^/]+$/.test(pathname)) return "/learn/:lesson";
  if (/^\/projects\/[^/]+$/.test(pathname)) return "/projects/:project";
  if (/^\/companies\/[^/]+$/.test(pathname)) return "/companies/:company";
  if (/^\/published\/[^/]+(?:\/[^/]+)?$/.test(pathname))
    return "/published/:content";
  return null; // Accounts, access codes, Studio, moderation and unknown routes.
}
const sources = [
  "google",
  "facebook",
  "linkedin",
  "youtube",
  "reddit",
  "bing",
  "duckduckgo",
  "newsletter",
  "feedcode",
];
const media = ["organic", "social", "email", "referral", "cpc", "paid_social"];
// Explicit campaign catalog; extend with reviewed, content-free campaign identifiers.
const campaigns = ["launch", "dsa", "ai-builder", "roadmap", "newsletter"];
const contents = ["header", "footer", "hero", "post", "banner"];
export function acquisition(
  href: string,
  referrer: string,
): Record<string, string> {
  const result: Record<string, string> = {};
  try {
    const url = new URL(href);
    for (const [key, allowed] of [
      ["source", sources],
      ["medium", media],
      ["campaign", campaigns],
      ["content", contents],
      ["term", ["dsa", "coding", "ai-builder"]],
    ] as const) {
      const value = url.searchParams.get(`utm_${key}`)?.toLowerCase();
      if (value && (allowed as readonly string[]).includes(value))
        result[`campaign_${key === "campaign" ? "name" : key}`] = value;
    }
    if (referrer) {
      const ref = new URL(referrer);
      if (
        ref.origin !== url.origin &&
        ["https:", "http:"].includes(ref.protocol)
      ) {
        const host = ref.hostname.toLowerCase();
        const domain = [
          "google.com",
          "facebook.com",
          "linkedin.com",
          "youtube.com",
          "reddit.com",
          "bing.com",
          "duckduckgo.com",
          "t.co",
        ].find((d) => host === d || host.endsWith(`.${d}`));
        result.page_referrer = domain ? `https://${domain}/` : "";
        result.referral_source = domain ?? "other_referral";
      }
    }
  } catch {
    /* Invalid input stays unknown. */
  }
  return result;
}
export interface AnalyticsSink {
  collection(enabled: boolean): void;
  consent(granted: boolean): void;
  defaults(params: Record<string, string>): void;
  event(name: string, params: Record<string, string>): void;
}
export function createAnalytics(
  load: () => Promise<AnalyticsSink | null>,
  enabled: boolean,
  origin: string,
) {
  let consent: Consent = null,
    route: string | null = null,
    sink: AnalyticsSink | null = null;
  let pending: Promise<void> | null = null,
    epoch = 0,
    navigationKey = "",
    sentKey = "";
  let attribution: Record<string, string> = {};
  const listeners = new Set<() => void>();
  const active = () => enabled && consent === "granted" && route !== null;
  function sync() {
    if (!sink) return;
    const allowed = active();
    if (!allowed) sink.collection(false);
    sink.defaults({
      ...attribution,
      page_location: `${origin}${route ?? "/"}`,
      page_title: route ?? "private",
      page_referrer: attribution.page_referrer ?? "",
    });
    sink.consent(allowed);
    if (allowed) sink.collection(true);
  }
  async function ready() {
    if (!active()) return;
    if (sink) {
      sync();
      return;
    }
    if (!pending)
      pending = (async () => {
        try {
          sink = await load();
          sync();
        } catch {
          /* SDK unavailable: app stays usable. */
        } finally {
          pending = null;
        }
      })();
    await pending;
  }
  function page() {
    const version = epoch,
      key = navigationKey;
    void ready()
      .then(() => {
        if (
          !sink ||
          !active() ||
          version !== epoch ||
          key !== navigationKey ||
          sentKey === key
        )
          return;
        sentKey = key;
        sink.event("page_view", {
          page_location: `${origin}${route}`,
          page_title: route!,
          ...attribution,
        });
      })
      .catch(() => {});
  }
  return {
    getConsent: () => consent,
    isActive: active,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setConsent(value: Consent) {
      if (consent === value) return;
      consent = value;
      epoch++;
      sentKey = "";
      try {
        sync();
      } catch {
        /* No dependency errors escape UI handlers. */
      }
      listeners.forEach((l) => l());
      if (active()) page();
    },
    navigate(path: string, key: string, landing?: Record<string, string>) {
      const next = analyticsRoute(path);
      if (landing && !navigationKey) attribution = landing;
      if (key === navigationKey && next === route) return;
      route = next;
      navigationKey = key;
      epoch++;
      try {
        sync();
      } catch {
        /* Fail closed for app events. */
      }
      if (active()) page();
    },
    track(name: AnalyticsAction | AnalyticsOutcome, value?: string) {
      if (!active() || ![...actions, ...outcomes].includes(name)) return;
      const version = epoch,
        eventRoute = route!;
      const params: Record<string, string> = {
        page_title: eventRoute,
        page_location: `${origin}${eventRoute}`,
      };
      if (value && (statuses.includes(value) || tracks.includes(value)))
        params.value = value;
      const destination = value ? analyticsRoute(value) : null;
      if (destination) params.destination_route = destination;
      if (sink) {
        try {
          sink.event(name, params);
        } catch {
          /* Tracking cannot break the action. */
        }
        return;
      }
      void ready()
        .then(() => {
          if (sink && active() && version === epoch) sink.event(name, params);
        })
        .catch(() => {});
    },
  };
}
const origin =
  typeof window === "undefined" ? "https://localhost" : window.location.origin;
export const analyticsConfigured =
  import.meta.env.VITE_FIREBASE_ENV === "production" &&
  /^G-[A-Z0-9]+$/.test(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ?? "") &&
  import.meta.env.VITE_FIREBASE_ANALYTICS_REVIEWED === "true";
export const analytics = createAnalytics(
  async () => {
    const sdk = await import("firebase/analytics");
    if (!(await sdk.isSupported())) return null;
    const { app } = await import("./firebase");
    if (!analytics.isActive()) return null;
    sdk.setConsent({
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    const instance = sdk.initializeAnalytics(app, {
      config: {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: `${origin}/`,
        page_title: "Feedcode",
        page_referrer: "",
      },
    });
    sdk.setAnalyticsCollectionEnabled(instance, false);
    return {
      collection: (value) => sdk.setAnalyticsCollectionEnabled(instance, value),
      consent: (value) =>
        sdk.setConsent({
          analytics_storage: value ? "granted" : "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        }),
      defaults: (params) => sdk.setDefaultEventParameters(params),
      event: (name, params) => sdk.logEvent(instance, name, params),
    };
  },
  analyticsConfigured,
  origin,
);
export const trackAction = (action: AnalyticsAction, value?: string) => {
  analytics.track(action, value);
  if (analytics.getConsent() === "granted") measureAction(action);
};
export const trackOutcome = (outcome: AnalyticsOutcome, value?: string) => {
  analytics.track(outcome, value);
  if (analytics.getConsent() === "granted") measureAction(outcome);
};
