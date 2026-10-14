import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import { tracks } from "../../../../../packages/domain/src/catalog";
import { usePublicSiteConfig } from "../PublicSiteConfig";
import { useWords } from "../ui";
import { useResource } from "./Management";
type LabelsMetadata = { organizations?: { id: string; name: string | null }[] };
const MetadataContext = createContext<{
  capabilities: LabelsMetadata;
  request: () => void;
  config: ReturnType<typeof usePublicSiteConfig>;
} | null>(null);
export function ScopeLabelsProvider({
  capabilities,
  children,
}: {
  capabilities: LabelsMetadata;
  children: ReactNode;
}) {
  const [requested, setRequested] = useState(false);
  const request = useCallback(() => setRequested(true), []);
  const [revision, setRevision] = useState(0);
  // Session-local labels only: revalidate every minute and after a homepage publication.
  // Authorization always remains with the server; nothing is persisted across accounts.
  useEffect(() => {
    if (!requested) return;
    const refresh = () => setRevision((n) => n + 1);
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("studio:site-published", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("studio:site-published", refresh);
    };
  }, [requested]);
  const refreshed = useResource<LabelsMetadata>(
    "getStudioCapabilities",
    {},
    String(revision),
    requested && revision > 0,
  );
  const metadata = refreshed.error
    ? { organizations: [] }
    : (refreshed.value ?? capabilities);
  const config = usePublicSiteConfig(requested, revision);
  return (
    <MetadataContext.Provider
      value={{ capabilities: metadata, config, request }}
    >
      {children}
    </MetadataContext.Provider>
  );
}
export function useScopeLabels() {
  const shared = useContext(MetadataContext);
  const request = shared?.request;
  useEffect(() => {
    request?.();
  }, [request]);
  const { w, locale } = useWords(),
    localConfig = usePublicSiteConfig(!shared),
    config = shared ? shared.config : localConfig,
    r = useResource<{ organizations: { id: string; name: string | null }[] }>(
      "getStudioCapabilities",
      {},
      "",
      !shared,
    );
  return {
    track: (id: string) =>
      id === "*"
        ? w("Tất cả hướng học", "All tracks")
        : (config?.tracks.find((t) => t.id === id)?.label[locale] ??
          tracks.find((t) => t.slug === id)?.title[locale] ??
          id),
    org: (id: string) =>
      (shared?.capabilities ?? r.value)?.organizations?.find((o) => o.id === id)
        ?.name ?? w("Tổ chức chưa đặt tên", "Unnamed organization"),
    trackIds: [
      ...new Set([
        ...tracks.map((t) => t.slug),
        ...(config?.tracks.map((t) => t.id) ?? []),
      ]),
    ],
    error: r.error,
    reload: r.reload,
  };
}
