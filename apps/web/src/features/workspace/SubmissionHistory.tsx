import { LoadingState } from "../../components/LoadingRegion";
import { useEffect, useRef, useState } from "react";
import {
  collection,
  getDocsFromServer,
  limit,
  orderBy,
  where,
  query,
  startAfter,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "../../firebase";
import { useSession } from "../../session";
import { text, useLanguage } from "../../i18n";
const verdicts: Record<string, [string, string]> = {
  ACCEPTED: ["Đúng", "Accepted"],
  WRONG_ANSWER: ["Sai kết quả", "Wrong answer"],
  COMPILE_ERROR: ["Lỗi biên dịch", "Compile error"],
  RUNTIME_ERROR: ["Lỗi thực thi", "Runtime error"],
  TIME_LIMIT: ["Quá thời gian", "Time limit"],
  MEMORY_LIMIT: ["Quá bộ nhớ", "Memory limit"],
};
export default function SubmissionHistory({
  problemRevision,
}: {
  problemRevision: string;
}) {
  const user = useSession(),
    { t } = useLanguage();
  if (!user || user.isAnonymous)
    return (
      <p>
        {t(
          text(
            "Đăng nhập để xem bài nộp đã lưu.",
            "Sign in to view stored submissions.",
          ),
        )}
      </p>
    );
  return (
    <OwnerHistory
      key={`${user.uid}:${problemRevision}`}
      uid={user.uid}
      problemRevision={problemRevision}
    />
  );
}
function OwnerHistory({
  uid,
  problemRevision,
}: {
  uid: string;
  problemRevision: string;
}) {
  const { t } = useLanguage();
  const [rows, setRows] = useState<QueryDocumentSnapshot[]>([]),
    [state, setState] = useState<"loading" | "ready" | "error">("loading"),
    [more, setMore] = useState(false);
  const cursor = useRef<QueryDocumentSnapshot | null>(null),
    busy = useRef(false),
    alive = useRef(true);
  async function load() {
    if (busy.current) return;
    busy.current = true;
    setState("loading");
    try {
      const constraints = [
        where("problemRevision", "==", problemRevision),
        orderBy("createdDate", "desc"),
      ];
      const snapshot = await getDocsFromServer(
        query(
          collection(db, `users/${uid}/submissions`),
          ...constraints,
          ...(cursor.current ? [startAfter(cursor.current)] : []),
          limit(21),
        ),
      );
      if (!alive.current) return;
      const page = snapshot.docs.slice(0, 20);
      setRows((old) => [
        ...old,
        ...page.filter((d) => !old.some((r) => r.id === d.id)),
      ]);
      cursor.current = page.at(-1) ?? cursor.current;
      setMore(snapshot.size > 20);
      setState("ready");
    } catch {
      if (alive.current) setState("error");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
    };
  }, []);
  return (
    <section>
      <h2>{t(text("Bài nộp", "Submissions"))}</h2>
      {state === "loading" && (
        <LoadingState label={t(text("Đang đọc bài nộp…", "Loading submissions…"))} />
      )}
      {state === "error" && (
        <div role="alert">
          <p>
            {t(
              text(
                "Chưa đọc được lịch sử. Các bài nộp đã lưu vẫn được giữ.",
                "History could not be loaded. Stored submissions are preserved.",
              ),
            )}
          </p>
          <button onClick={() => void load()}>
            {t(text("Thử đọc lại lịch sử", "Retry loading history"))}
          </button>
        </div>
      )}
      {state === "ready" && rows.length === 0 && (
        <p>{t(text("Chưa có bài nộp.", "No submissions yet."))}</p>
      )}
      <ul>
        {rows
          .filter((r) => r.data().problemRevision === problemRevision)
          .map((row) => {
            const data = row.data(),
              label = verdicts[data.verdict];
            return (
              <li key={row.id}>
                {label
                  ? t(text(...label))
                  : t(
                      text("Chưa có kết quả đã xác minh", "No verified result"),
                    )}{" "}
                · {typeof data.language === "string" ? data.language : "—"}
              </li>
            );
          })}
      </ul>
      {more && state !== "error" && (
        <button disabled={state === "loading"} onClick={() => void load()}>
          {t(text("Đọc thêm lịch sử", "Load more history"))}
        </button>
      )}
    </section>
  );
}
