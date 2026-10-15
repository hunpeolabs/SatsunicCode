import { useState, useRef, useEffect } from "react";
import {
  collection,
  getDocsFromServer,
  query,
  where,
  limit,
  orderBy,
  startAfter,
  doc,
  getDocFromServer,
} from "firebase/firestore";
import { db } from "../../firebase";
import type {
  StudioInput,
  StudioPublication,
} from "../../../../../packages/domain/src/studio";
import { Field, useWords, kinds as kindNames } from "../ui";
import { useLanguage } from "../../i18n";
export default function PublishedPicker({
  onSelect,
  kinds = ["lesson", "challenge", "roadmap", "project", "lab"],
}: {
  onSelect: (p: StudioPublication) => void;
  kinds?: StudioInput["kind"][];
}) {
  const { w, locale } = useWords(),
    { t } = useLanguage(),
    [kind, setKind] = useState(kinds[0]!),
    [items, setItems] = useState<StudioPublication[]>([]),
    [cursor, setCursor] = useState<string>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [more, setMore] = useState(true);
  const generation = useRef(0);
  useEffect(() => {
    generation.current++;
    setItems([]);
    setCursor(undefined);
    setMore(true);
    setBusy(false);
    setError("");
  }, [kind, locale]);
  async function load(next = false) {
    const current = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const q = query(
          collection(db, "publicStudioContent"),
          where("kind", "==", kind),
          where("locale", "==", locale),
          orderBy("__name__"),
          ...(next && cursor ? [startAfter(cursor)] : []),
          limit(21),
        ),
        s = await getDocsFromServer(q),
        page = s.docs.slice(0, 20);
      if (current !== generation.current) return;
      setItems((old) =>
        next
          ? [...old, ...page.map((d) => d.data() as StudioPublication)]
          : page.map((d) => d.data() as StudioPublication),
      );
      setCursor(page.at(-1)?.id);
      setMore(s.size > 20);
    } catch {
      if (current !== generation.current) return;
      setError(w("Chưa tải được nội dung.", "Content could not be loaded."));
    } finally {
      if (current === generation.current) setBusy(false);
    }
  }
  return (
    <details className="studio-panel">
      <summary>
        {w("Chọn nội dung đã xuất bản", "Choose published content")}
      </summary>
      <Field label={w("Loại", "Type")}>
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as typeof kind);
            setItems([]);
            setCursor(undefined);
            setMore(true);
          }}
        >
          {kinds.map((k) => (
            <option key={k} value={k}>
              {t(kindNames[k])}
            </option>
          ))}
        </select>
      </Field>
      <button type="button" disabled={busy} onClick={() => void load()}>
        {w("Tải danh sách", "Load list")}
      </button>
      {error && <p role="alert">{error}</p>}
      {items.map((p) => (
        <p key={p.id}>
          {p.input.title}{" "}
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void getDocFromServer(
                doc(db, "publicStudioVersions", `${p.id}--${p.revision}`),
              )
                .then((s) => {
                  if (s.exists()) onSelect(s.data() as StudioPublication);
                })
                .catch(() =>
                  setError(
                    w(
                      "Chưa mở được phiên bản.",
                      "Version could not be opened.",
                    ),
                  ),
                )
            }
          >
            {w("Chọn", "Select")}
          </button>
        </p>
      ))}
      {cursor && more && (
        <button type="button" disabled={busy} onClick={() => void load(true)}>
          {w("Tải thêm", "Load more")}
        </button>
      )}
    </details>
  );
}
