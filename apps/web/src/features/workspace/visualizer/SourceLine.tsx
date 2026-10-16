import { useSyncExternalStore } from "react";
import { text, useLanguage } from "../../../i18n";
import type { HighlightChannel } from "./editor-integration";
export default function SourceLine({ channel }: { channel: HighlightChannel }) {
  const { t } = useLanguage();
  const line = useSyncExternalStore(channel.subscribe, channel.get);
  return line ? (
    <div className="viz-fallback-line">
      {t(text("Dòng đang xem", "Selected source line"))}: {line}
    </div>
  ) : null;
}
