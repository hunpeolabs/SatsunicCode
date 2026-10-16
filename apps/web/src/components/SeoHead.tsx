import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../i18n";
import {
  DISCOVERY_VERSION,
  isExcludedPath,
} from "../../../../packages/domain/src/discovery/policy";
import { renderHead } from "../../../../packages/domain/src/discovery/head";
import {
  shellDocument,
  unavailable,
  type PublicDocument,
} from "../../../../packages/domain/src/discovery/model";

function readBootstrap(): PublicDocument | null {
  try {
    const value = JSON.parse(
      document.getElementById("discovery-bootstrap")?.textContent ?? "null",
    );
    return value?.version === DISCOVERY_VERSION ? value.document : null;
  } catch {
    return null;
  }
}
const Context = createContext<PublicDocument | null>(null);
export const useDiscovery = () => useContext(Context);
const selector =
  'title,meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],link[rel="alternate"][hreflang],script[data-discovery-schema]';

export default function SeoHead({ children }: { children: ReactNode }) {
  const location = useLocation(),
    { locale } = useLanguage();
  const [value, setValue] = useState<PublicDocument | null>(readBootstrap);
  const current =
    value?.path === location.pathname &&
    (value.locale === locale || location.pathname.startsWith("/published/"))
      ? value
      : null;
  useEffect(() => {
    const controller = new AbortController();
    const path = location.pathname;
    if (isExcludedPath(path) && !path.startsWith("/published/")) {
      setValue(shellDocument(path, locale));
      return () => controller.abort();
    }
    const timeout = window.setTimeout(() => {
      controller.abort();
      setValue(unavailable(path, locale, 503));
    }, 10000);
    async function load() {
      try {
        const response = await fetch(
          `/_discovery?path=${encodeURIComponent(path)}&lang=${locale}`,
          { signal: controller.signal, credentials: "omit", cache: "no-store" },
        );
        const payload = await response.json();
        if (
          payload.version !== DISCOVERY_VERSION ||
          payload.document?.path !== path ||
          !["en", "vi"].includes(payload.document?.locale)
        )
          throw Error("DISCOVERY_INVALID");
        if (!controller.signal.aborted) setValue(payload.document);
      } catch {
        if (controller.signal.aborted) return;
        // Vite development has no backend rewrite; only immutable local catalog pages can fall back.
        if (import.meta.env.DEV) {
          const { staticDocument } =
            await import("../../../../packages/domain/src/discovery/catalog");
          let curriculum;
          if (path === "/projects" || path.startsWith("/guides/ai-builder/")) {
            try {
              const { readBuilderPublication } =
                await import("../features/useBuilderCurriculum");
              curriculum = (await readBuilderPublication())?.input;
            } catch {
              /* Bundled guide remains available. */
            }
          }
          if (!controller.signal.aborted)
            setValue(
              staticDocument(path, locale, curriculum) ??
                unavailable(path, locale, 503),
            );
        } else setValue(unavailable(path, locale, 503));
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [location.pathname, locale]);
  useEffect(() => {
    // Never leave the previous page's canonical/schema on a new navigation.
    const next = current ?? {
      ...unavailable(location.pathname, locale, 503),
      title: "Feedcode",
      description: locale === "vi" ? "Đang tải nội dung…" : "Loading content…",
    };
    const template = document.createElement("template");
    template.innerHTML = renderHead(next);
    document.head.querySelectorAll(selector).forEach((node) => node.remove());
    document.head.append(template.content);
  }, [current, location.pathname, locale]);
  return <Context.Provider value={current}>{children}</Context.Provider>;
}
