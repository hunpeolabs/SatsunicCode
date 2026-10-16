import type { GrowthFeature } from "../../../../packages/contracts/src/growth";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { analytics, analyticsRoute, acquisition } from "../analytics";
import { useSession } from "../session";
import { callGrowth, growthEnabled } from "./api";
import {
  featureFromPath,
  onMeasuredAction,
  type MeasuredAction,
} from "./events";
const attribution =
  typeof window === "undefined"
    ? {}
    : acquisition(window.location.href, document.referrer);
const landingSource =
  attribution.campaign_source ??
  attribution.referral_source?.split(".")[0] ??
  (typeof document !== "undefined" && document.referrer
    ? "referral"
    : "direct");
interface Session {
  sessionCapability: string;
  expiresAt: number;
}
// SessionProvider remounts its children when the account changes. Keep only
// transient identity state here so remounting cannot bypass account rotation.
let lastAccountUid: string | undefined;
let lastSession: Session | undefined;
const revoke = (s: Session) =>
  void callGrowth("revokeGrowthSession", {
    requestId: crypto.randomUUID(),
    sessionCapability: s.sessionCapability,
  }).catch(() => {});
export default function GrowthCollector() {
  const user = useSession(),
    location = useLocation(),
    session = useRef<Session | undefined>(lastSession),
    epoch = useRef(0);
  useEffect(() => {
    if (!growthEnabled("growth")) return;
    let disposed = false,
      queue = Promise.resolve(),
      queued = 0;
    let version = ++epoch.current;
    function clear() {
      ++epoch.current;
      const s = session.current;
      session.current = undefined;
      lastSession = undefined;
      if (s) revoke(s);
      try {
        localStorage.removeItem("feedcode.growth-browser.v1");
      } catch {}
    }
    const accountUid = user && !user.isAnonymous ? user.uid : undefined;
    // The first sign-in links the consented visitor. Leaving a linked account
    // rotates the browser identity so a subsequent account cannot inherit it.
    if (lastAccountUid && lastAccountUid !== accountUid) {
      const s = session.current;
      session.current = undefined;
      lastSession = undefined;
      if (s) revoke(s);
      try {
        localStorage.removeItem("feedcode.growth-browser.v1");
      } catch {}
    }
    lastAccountUid = accountUid;
    const current = () =>
      !disposed &&
      version === epoch.current &&
      analytics.getConsent() === "granted";
    async function send(
      kind: MeasuredAction,
      sentAt: number,
      feature?: GrowthFeature,
    ) {
      const valid = () => current() && sentAt === epoch.current;
      if (!valid() || !analyticsRoute(location.pathname)) return;
      try {
        let s = session.current;
        if (!s || s.expiresAt <= Date.now()) {
          let nonce: string = crypto.randomUUID();
          try {
            const stored = localStorage.getItem("feedcode.growth-browser.v1");
            if (stored && /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(stored))
              nonce = stored;
            else localStorage.setItem("feedcode.growth-browser.v1", nonce);
          } catch {
            return;
          }
          const allowed = [
            "direct",
            "google",
            "facebook",
            "linkedin",
            "youtube",
            "reddit",
            "bing",
            "duckduckgo",
            "newsletter",
            "referral",
          ];
          s = await callGrowth<Session>("createGrowthSession", {
            requestId: crypto.randomUUID(),
            browserNonce: nonce,
            consentVersion: "v1",
            source: allowed.includes(landingSource) ? landingSource : "unknown",
            medium: "unknown",
          });
          if (!valid()) {
            revoke(s);
            return;
          }
          session.current = s;
          lastSession = s;
        }
        if (user && !user.isAnonymous)
          await callGrowth("linkGrowthAccount", {
            requestId: crypto.randomUUID(),
            sessionCapability: s.sessionCapability,
          });
        if (!valid()) return;
        await callGrowth("ingestGrowthEvents", {
          requestId: crypto.randomUUID(),
          sessionCapability: s.sessionCapability,
          events: [
            {
              eventId: crypto.randomUUID(),
              kind,
              feature: feature ?? featureFromPath(location.pathname),
              clientAtMs: Date.now(),
            },
          ],
        });
      } catch {
        /* Optional measurement never blocks the learner or replays pre-consent actions. */
      }
    }
    function enqueue(kind: MeasuredAction, feature?: GrowthFeature) {
      if (!current() || queued >= 20) return;
      queued++;
      const queuedAt = epoch.current;
      queue = queue
        .then(() => send(kind, queuedAt, feature))
        .finally(() => {
          queued--;
        });
    }
    // A consent change restarts this component through the local subscription state below.
    const unsubscribe = analytics.subscribe(() => {
      if (analytics.getConsent() !== "granted") clear();
      else if (!disposed) {
        version = ++epoch.current;
        enqueue("page");
      }
    });
    const unlisten = onMeasuredAction(enqueue);
    enqueue("page");
    return () => {
      disposed = true;
      unsubscribe();
      unlisten();
      epoch.current++;
    };
  }, [user?.uid, location.key, location.pathname]);
  return null;
}
