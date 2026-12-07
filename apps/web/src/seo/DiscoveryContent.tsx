import { useDiscovery } from "../components/SeoHead";
import { useLanguage, text } from "../i18n";
import { renderContent } from "../../../../packages/domain/src/discovery/model";
import "./discovery.css";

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
