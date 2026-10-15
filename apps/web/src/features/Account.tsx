import { LoadingState } from "../components/LoadingRegion";
import { useToastNotice } from "../hooks/useToastNotice";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { NavigationLink as Link } from "../components/NavigationLink";
import {
  collection,
  query,
  limit,
  orderBy,
  getDocsFromServer,
  startAfter,
  where,
  type QueryDocumentSnapshot,
  type DocumentData,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { useSession, useAccountControls } from "../session";
import { text, useLanguage } from "../i18n";
import Profile from "./learner/Profile";
import LearnerSignIn from "./learner/LearnerSignIn";
import BookmarkButton from "../components/BookmarkButton";
import { dsaProblems } from "../../../../packages/domain/src/dsa-catalog";
export default function Account({
  dark,
  onTheme,
}: {
  dark: boolean;
  onTheme: () => void;
}) {
  const user = useSession();
  // A direct identity replacement must never render the preceding owner's list.
  return (
    <AccountContent key={user?.uid ?? "guest"} dark={dark} onTheme={onTheme} />
  );
}
function AccountContent({
  dark,
  onTheme,
}: {
  dark: boolean;
  onTheme: () => void;
}) {
  const user = useSession(),
    { ready, failed } = useAccountControls(),
    { t, locale, toggle } = useLanguage(),
    location = useLocation();
  const page =
    location.pathname === "/settings"
      ? "settings"
      : location.pathname.endsWith("/saved")
        ? "saved"
        : location.pathname.endsWith("/submissions")
          ? "submissions"
          : "profile";
  const { notify } = useToastNotice();
  const [rows, setRows] = useState<{ id: string; data: DocumentData }[]>([]),
    [state, setState] = useState("loading"),
    [filter, setFilter] = useState("");
  const [editor, setEditor] = useState(() => {
      try {
        return localStorage.getItem("satsuniccode.editor") === "textarea"
          ? "textarea"
          : "monaco";
      } catch {
        return "monaco";
      }
    }),
    [storageError, setStorageError] = useState(false);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot | null>(null),
    [hasMore, setHasMore] = useState(false),
    [paging, setPaging] = useState(false),
    [pageError, setPageError] = useState(false),
    generation = useRef(0);
  async function loadPage(append = false) {
    if (!user || user.isAnonymous || !["saved", "submissions"].includes(page))
      return;
    const request = ++generation.current,
      uid = user.uid;
    setPageError(false);
    if (append) setPaging(true);
    else setState("loading");
    try {
      const snapshot = await getDocsFromServer(
        query(
          collection(
            db,
            `users/${uid}/${page === "saved" ? "bookmarks" : "submissions"}`,
          ),
          ...(page === "saved" ? [where("starred", "==", true)] : []),
          orderBy(page === "saved" ? "changedDate" : "createdDate", "desc"),
          orderBy("__name__", "desc"),
          ...(append && cursor ? [startAfter(cursor)] : []),
          limit(51),
        ),
      );
      if (request !== generation.current || auth.currentUser?.uid !== uid)
        return;
      const next = snapshot.docs
        .slice(0, 50)
        .map((d) => ({ id: d.id, data: d.data() }));
      setRows((old) =>
        append
          ? [...new Map([...old, ...next].map((r) => [r.id, r])).values()]
          : next,
      );
      setCursor(snapshot.docs.slice(0, 50).at(-1) ?? null);
      setHasMore(snapshot.docs.length > 50);
      setState("ready");
    } catch {
      if (request === generation.current) {
        if (append) setPageError(true);
        else setState("error");
      }
    } finally {
      if (request === generation.current) setPaging(false);
    }
  }
  useEffect(() => {
    setRows([]);
    setFilter("");
    setCursor(null);
    setHasMore(false);
    void loadPage();
    return () => {
      generation.current++;
    };
  }, [user?.uid, page]);
  return (
    <div className="learner-account user-content">
      {page === "settings" ? (
        <>
          <p className="muted">
            {t(
              text(
                "Tùy chọn được lưu trên trình duyệt này.",
                "Preferences are stored in this browser.",
              ),
            )}
          </p>
          <div className="account-setting-row">
            <span>{t(text("Ngôn ngữ", "Language"))}</span>
            <button onClick={toggle}>
              {locale === "en" ? "English" : "Tiếng Việt"}
            </button>
          </div>
          <div className="account-setting-row">
            <span>{t(text("Giao diện", "Appearance"))}</span>
            <button onClick={onTheme}>
              {t(dark ? text("Tối", "Dark") : text("Sáng", "Light"))}
            </button>
          </div>
          <div className="account-setting-row">
            <label htmlFor="account-editor">
              {t(text("Trình soạn thảo", "Code editor"))}
            </label>
            <select
              id="account-editor"
              value={editor}
              onChange={(e) => {
                try {
                  localStorage.setItem("satsuniccode.editor", e.target.value);
                  setEditor(e.target.value);
                  setStorageError(false);
                } catch {
                  setStorageError(true);
                  notify(
                    t(
                      text(
                        "Chưa lưu được tùy chọn. Trình duyệt có thể đang chặn bộ nhớ.",
                        "The preference was not saved. Browser storage may be blocked.",
                      ),
                    ),
                    "error",
                  );
                }
              }}
            >
              <option value="monaco">Monaco</option>
              <option value="textarea">
                {t(text("Văn bản thuần", "Plain text"))}
              </option>
            </select>
          </div>
          {storageError && (
            <p>
              {t(
                text(
                  "Chưa lưu được tùy chọn. Trình duyệt có thể đang chặn bộ nhớ.",
                  "The preference was not saved. Browser storage may be blocked.",
                ),
              )}
            </p>
          )}
        </>
      ) : !ready ? (
        <p role="status">
          {t(
            failed
              ? text(
                  "Chưa khôi phục được phiên đăng nhập. Tải lại trang để thử lại.",
                  "Your session could not be restored. Reload to retry.",
                )
              : text(
                  "Đang khôi phục phiên đăng nhập…",
                  "Restoring your session…",
                ),
          )}
        </p>
      ) : !user || user.isAnonymous ? (
        <LearnerSignIn kind={page} />
      ) : page === "profile" ? (
        <Profile key={user.uid} />
      ) : (
        <>
          {page === "saved" && (
            <label className="account-filter">
              {t(text("Tìm bài đã lưu", "Find saved problems"))}
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </label>
          )}
          {state === "loading" ? (
            <LoadingState label={t(text("Đang tải…", "Loading…"))} />
          ) : state === "error" ? (
            <p role="alert">
              {t(
                text(
                  "Chưa tải được dữ liệu. Kiểm tra kết nối và thử tải lại trang.",
                  "Your data could not be loaded. Check your connection and reload the page.",
                ),
              )}
            </p>
          ) : (
            <>
              {rows
                .filter((r) => page !== "saved" || r.data.starred === true)
                .filter(
                  (r) =>
                    page !== "saved" ||
                    (dsaProblems.find((p) => p.slug === r.id)?.title ?? r.id)
                      .toLowerCase()
                      .includes(filter.toLowerCase()),
                ).length === 0 ? (
                <p>
                  {t(
                    page === "saved"
                      ? filter
                        ? text(
                            "Không có bài phù hợp trong các mục đã tải. Tải thêm hoặc đổi từ khóa.",
                            "No matching problems in the loaded items. Load more or change the search.",
                          )
                        : text(
                            "Bạn chưa lưu bài nào.",
                            "You have no saved problems yet.",
                          )
                      : text(
                          "Bạn chưa có bài nộp được lưu.",
                          "You have no stored submissions yet.",
                        ),
                  )}
                </p>
              ) : (
                <div className="account-data-list">
                  {rows
                    .filter((r) => page !== "saved" || r.data.starred === true)
                    .filter(
                      (r) =>
                        page !== "saved" ||
                        (
                          dsaProblems.find((p) => p.slug === r.id)?.title ??
                          r.id
                        )
                          .toLowerCase()
                          .includes(filter.toLowerCase()),
                    )
                    .map((r) => (
                      <div className="account-data-row" key={r.id}>
                        {page === "saved" ? (
                          <>
                            <Link to={`/practice/${r.id}`}>
                              {dsaProblems.find((p) => p.slug === r.id)
                                ?.title ?? r.id}
                            </Link>
                            <BookmarkButton slug={r.id} />
                          </>
                        ) : (
                          <>
                            <span>
                              {String(
                                r.data.problemRevision ??
                                  r.data.challengeRevision ??
                                  r.id,
                              )}
                            </span>
                            <span>
                              {t(
                                (
                                  {
                                    ACCEPTED: text("Đúng", "Accepted"),
                                    WRONG_ANSWER: text(
                                      "Sai kết quả",
                                      "Wrong answer",
                                    ),
                                    COMPILE_ERROR: text(
                                      "Lỗi biên dịch",
                                      "Compile error",
                                    ),
                                    RUNTIME_ERROR: text(
                                      "Lỗi thực thi",
                                      "Runtime error",
                                    ),
                                    TIME_LIMIT: text(
                                      "Quá thời gian",
                                      "Time limit",
                                    ),
                                    MEMORY_LIMIT: text(
                                      "Quá bộ nhớ",
                                      "Memory limit",
                                    ),
                                  } as Record<
                                    string,
                                    { vi: string; en: string }
                                  >
                                )[r.data.verdict] ??
                                  text(
                                    "Chưa có kết quả chấm",
                                    "No graded result",
                                  ),
                              )}
                            </span>
                          </>
                        )}
                      </div>
                    ))}
                </div>
              )}
              <p className="muted">
                {t(
                  text(
                    `${rows.length} mục đã tải`,
                    `${rows.length} items loaded`,
                  ),
                )}
              </p>
              {pageError && (
                <p role="alert">
                  {t(
                    text(
                      "Chưa tải được trang tiếp theo. Thử lại để giữ các mục đang xem.",
                      "The next page could not be loaded. Retry to keep your current items.",
                    ),
                  )}
                </p>
              )}
              {hasMore && (
                <button disabled={paging} onClick={() => void loadPage(true)}>
                  {t(
                    paging
                      ? text("Đang tải…", "Loading…")
                      : text("Tải thêm", "Load more"),
                  )}
                </button>
              )}
              <button onClick={() => void loadPage()}>
                {t(text("Làm mới danh sách", "Refresh list"))}
              </button>
              {hasMore && (
                <p className="muted">
                  {t(
                    text(
                      "Còn mục chưa tải. Tìm kiếm áp dụng cho các mục đã tải.",
                      "More items are available. Search applies to loaded items.",
                    ),
                  )}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
