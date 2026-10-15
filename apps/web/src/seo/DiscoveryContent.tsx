import { useLocation } from "react-router-dom";
import { useDiscovery } from "../components/SeoHead";
import { useLanguage, text } from "../i18n";
import { renderContent } from "../../../../packages/domain/src/discovery/model";
import "./discovery.css";

export function DiscoveryOverview() {
  const { pathname } = useLocation(),
    doc = useDiscovery();
  if (
    !doc ||
    !["/", "/roadmaps", "/roadmaps/dsa", "/projects"].includes(pathname) ||
    doc.status !== 200
  )
    return null;
  return (
    <div
      className="discovery-overview"
      dangerouslySetInnerHTML={{ __html: renderContent(doc, "h2") }}
    />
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
