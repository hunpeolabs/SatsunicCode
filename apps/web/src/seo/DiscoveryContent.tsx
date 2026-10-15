import { useLocation } from "react-router-dom";
import { useDiscovery } from "../components/SeoHead";
import { useLanguage, text } from "../i18n";
import { renderContent } from "../../../../packages/domain/src/discovery/model";
import "./discovery.css";

export function DiscoveryOverview() {
  const { pathname } = useLocation(),
    doc = useDiscovery();
  const { t } = useLanguage();
  if (
    !doc ||
    !["/", "/roadmaps", "/roadmaps/dsa", "/projects"].includes(pathname) ||
    doc.status !== 200
  )
    return null;
  return (
    <details className="discovery-overview">
      <summary>
        {t(
          text(
            "Bài đọc và thông tin lộ trình",
            "Reading and roadmap information",
          ),
        )}
      </summary>
      <div dangerouslySetInnerHTML={{ __html: renderContent(doc, "h2") }} />
    </details>
  );
}
export default function DiscoveryGuide() {
  const doc = useDiscovery(),
    { t } = useLanguage();
  if (!doc)
    return (
      <p role="status">{t(text("Đang tải bài đọc…", "Loading the guide…"))}</p>
    );
  return (
    <div
      className="narrow"
      dangerouslySetInnerHTML={{ __html: renderContent(doc) }}
    />
  );
}
