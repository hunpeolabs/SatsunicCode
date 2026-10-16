import GrowthCollector from "../growth/Collector";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { acquisition, analytics, consentKey } from "../analytics";
// Capture only sanitized attribution, once, before SPA navigation replaces the URL.
const landing =
  typeof window === "undefined"
    ? {}
    : acquisition(window.location.href, document.referrer);
let hydrated = false;
export default function AnalyticsController() {
  const location = useLocation();
  useEffect(() => {
    analytics.navigate(location.pathname, location.key, landing);
  }, [location.pathname, location.key]);
  useEffect(() => {
    const read = () => {
      let value: string | null = null;
      try {
        value = localStorage.getItem(consentKey);
      } catch {
        /* Default denied. */
      }
      analytics.setConsent(
        value === "granted" || value === "denied" ? value : null,
      );
    };
    if (!hydrated) {
      read();
      hydrated = true;
    }
    const changed = (e: StorageEvent) => {
      if (e.key === consentKey || e.key === null) read();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  return <GrowthCollector />;
}
