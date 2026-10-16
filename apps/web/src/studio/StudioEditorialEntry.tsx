import { lazy, useEffect, useState } from "react";
import type { StudioGrant } from "../../../../packages/domain/src/studio";
const StudioEditor = lazy(() => import("./StudioEditor"));
const StudioDsaPublishing = lazy(() => import("./StudioDsaPublishing"));
import { editorialDetail } from "./dsa-publishing-client";
import { useWords } from "./ui";
type Entry = Awaited<ReturnType<typeof editorialDetail>>;
export default function StudioEditorialEntry(props: {
  id: string;
  uid: string;
  access: StudioGrant;
  onDirty: (dirty: boolean) => void;
  onBack: () => void;
}) {
  const { w } = useWords();
  const [entry, setEntry] = useState<Entry>(),
    [failed, setFailed] = useState(false),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setEntry(undefined);
    setFailed(false);
    void editorialDetail(props.id, props.uid)
      .then((value) => {
        if (alive) setEntry(value);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [props.id, props.uid, attempt]);
  if (failed)
    return (
      <section>
        <p role="alert">
          {w("Không thể xác minh bản ghi.", "Could not verify this record.")}
        </p>
        <button onClick={() => setAttempt((n) => n + 1)}>
          {w("Thử lại", "Try again")}
        </button>
        <button onClick={props.onBack}>{w("Quay lại", "Back")}</button>
      </section>
    );
  if (!entry)
    return (
      <p role="status">{w("Đang xác minh bản ghi…", "Verifying record…")}</p>
    );
  return entry.kind === "legacy" ? (
    <StudioEditor {...props} />
  ) : (
    <>
      <button onClick={props.onBack}>{w("Quay lại", "Back")}</button>
      <StudioDsaPublishing
        uid={props.uid}
        access={props.access}
        id={props.id}
        initialDetail={entry.detail}
      />
    </>
  );
}
