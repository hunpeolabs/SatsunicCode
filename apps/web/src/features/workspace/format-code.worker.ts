import { formatWithCursor } from "prettier/standalone";
import * as babel from "prettier/plugins/babel";
import * as estree from "prettier/plugins/estree";
import * as typescript from "prettier/plugins/typescript";

// Parser/formatter only. Source is never evaluated or sent over the network.
self.onmessage = async (
  event: MessageEvent<{
    source: string;
    language: string;
    cursor: number;
    tabSize: number;
  }>,
) => {
  const { source, language, cursor, tabSize } = event.data;
  if (
    typeof source !== "string" ||
    source.length > 100000 ||
    !["javascript", "typescript"].includes(language)
  ) {
    self.postMessage({ error: true });
    return;
  }
  try {
    const result = await formatWithCursor(source, {
      parser: language === "typescript" ? "typescript" : "babel",
      plugins: [babel, estree, typescript],
      cursorOffset: Math.max(0, Math.min(source.length, cursor)),
      tabWidth: Math.max(1, Math.min(8, tabSize)),
      useTabs: false,
      printWidth: 88,
    });
    self.postMessage(
      result.formatted.length <= 100000 ? result : { error: true },
    );
  } catch {
    // Avoid echoing source text or parser internals into application messages.
    self.postMessage({ error: true });
  }
};
