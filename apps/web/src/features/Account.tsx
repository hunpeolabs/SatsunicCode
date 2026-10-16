import { LoadingState } from "../components/LoadingRegion";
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
import {
  accountRead,
  accountReadDenied,
  accountReadMessage,
} from "./learner/account-read";

const problemTitles = new Map(dsaProblems.map((p) => [p.slug, p.title]));
const verdicts = {
  ACCEPTED: text("Đúng", "Accepted"),
  WRONG_ANSWER: text("Sai kết quả", "Wrong answer"),
  COMPILE_ERROR: text("Lỗi biên dịch", "Compile error"),
  RUNTIME_ERROR: text("Lỗi thực thi", "Runtime error"),
  TIME_LIMIT: text("Quá thời gian", "Time limit"),
  MEMORY_LIMIT: text("Quá bộ nhớ", "Memory limit"),
};
type Props = { dark: boolean; onTheme: () => void };
export default function Account(props: Props) {
  const user = useSession(),
    { pathname } = useLocation();
  return (
    <AccountContent key={`${user?.uid ?? "guest"}:${pathname}`} {...props} />
  );
}
function AccountContent({ dark, onTheme }: Props) {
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
  const [rows, setRows] = useState<{ id: string; data: DocumentData }[]>([]),
    [loaded, setLoaded] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [filter, setFilter] = useState("");
  const [editor, setEditor] = useState(() => {
    try {
      return localStorage.getItem("satsuniccode.editor") === "textarea"
        ? "textarea"
        : "monaco";
    } catch {
      return "monaco";
    }
  });
  const [storageError, setStorageError] = useState(false);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot | null>(null),
    [hasMore, setHasMore] = useState(false);
  const generation = useRef(0),
    lock = useRef(false),
    retryAppend = useRef(false);
  // Check persistence after existing theme/language controls run; do not claim
  // that a browser-only preference was saved when storage rejected it.
  useEffect(() => {
    if (page !== "settings") return;
    try {
      localStorage.setItem("satsuniccode.theme", dark ? "dark" : "light");
      localStorage.setItem("satsuniccode.locale", locale);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [dark, locale, page]);
  async function loadPage(append = false) {
    if (
      !user ||
      user.isAnonymous ||
      !["saved", "submissions"].includes(page) ||
      lock.current
    )
      return;
    lock.current = true;
    const request = ++generation.current,
      uid = user.uid;
    retryAppend.current = append;
    setError(null);
    setBusy(true);
    try {
      const snapshot = await accountRead(() =>
        getDocsFromServer(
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
      setLoaded(true);
    } catch (e) {
      if (request === generation.current && auth.currentUser?.uid === uid) {
        setError(e);
        if (accountReadDenied(e)) {
          setRows([]);
          setLoaded(false);
          setHasMore(false);
          setCursor(null);
        }
      }
    } finally {
      if (request === generation.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    void loadPage();
    return () => {
      generation.current++;
      lock.current = false;
    };
  }, [user?.uid, page]);
  const visibleRows = rows.filter(
    (r) =>
      page !== "saved" ||
      (r.data.starred === true &&
        (problemTitles.get(r.id) ?? r.id)
          .toLowerCase()
          .includes(filter.trim().toLowerCase())),
  );
  return (
    <div className="learner-account user-content">
      {page === "settings" ? (
        <section
          className="account-panel account-preferences"
          aria-labelledby="preferences-heading"
        >
          <div className="account-section-heading">
            <h2 id="preferences-heading">
              {t(text("Tùy chọn cá nhân", "Preferences"))}
            </h2>
            <p>
              {t(
                text(
                  "Điều chỉnh trải nghiệm học trên trình duyệt này.",
                  "Language, appearance, and editor options.",
                ),
              )}
            </p>
          </div>
          <div className="account-setting-row">
            <div>
              <span className="account-setting-label">
                {t(text("Ngôn ngữ", "Language"))}
              </span>
              <p id="language-description">
                {t(
                  text(
                    "Ngôn ngữ hiển thị của Feedcode.",
                    "The language used across Feedcode.",
                  ),
                )}
              </p>
            </div>
            <button
              id="account-language"
              aria-describedby="language-description"
              onClick={toggle}
            >
              {locale === "en" ? "English" : "Tiếng Việt"}
              <span aria-hidden="true">↔</span>
            </button>
          </div>
          <div className="account-setting-row">
            <div>
              <span className="account-setting-label">
                {t(text("Giao diện", "Appearance"))}
              </span>
              <p id="theme-description">
                {t(
                  text(
                    "Chọn giao diện phù hợp với bạn.",
                    "Choose a comfortable look for your workspace.",
                  ),
                )}
              </p>
            </div>
            <button
              id="account-theme"
              aria-describedby="theme-description"
              onClick={onTheme}
            >
              {t(dark ? text("Tối", "Dark") : text("Sáng", "Light"))}
              <span aria-hidden="true">{dark ? "☾" : "☀"}</span>
            </button>
          </div>
          <div className="account-setting-row">
            <div>
              <label htmlFor="account-editor">
                {t(text("Trình soạn thảo", "Code editor"))}
              </label>
              <p id="editor-description">
                {t(
                  text(
                    "Monaco có gợi ý code. Văn bản thuần dùng ít tài nguyên hơn.",
                    "Monaco includes code suggestions. Plain text uses fewer resources.",
                  ),
                )}
              </p>
            </div>
            <select
              id="account-editor"
              value={editor}
              aria-describedby="editor-description"
              onChange={(e) => {
                try {
                  localStorage.setItem("satsuniccode.editor", e.target.value);
                  setEditor(e.target.value);
                  setStorageError(false);
                } catch {
                  setStorageError(true);
                }
              }}
            >
              <option value="monaco">Monaco</option>
              <option value="textarea">
                {t(text("Văn bản thuần", "Plain text"))}
              </option>
            </select>
          </div>
          {storageError ? (
            <div className="learner-notice" role="alert">
              {t(
                text(
                  "Trình duyệt chưa lưu được tùy chọn. Thay đổi có thể mất khi tải lại trang.",
                  "Your browser could not save preferences. Changes may be lost when you reload.",
                ),
              )}
            </div>
          ) : (
            <p className="account-footnote">
              {t(
                text(
                  "Tùy chọn được lưu trên trình duyệt này.",
                  "Preferences are stored in this browser.",
                ),
              )}
            </p>
          )}
        </section>
      ) : !ready ? (
        <p className="learner-notice" role="status">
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
        <section
          className="account-panel account-library"
          aria-label={t(
            page === "saved"
              ? text("Bài đã lưu", "Saved problems")
              : text("Bài đã nộp", "Submissions"),
          )}
        >
          <div className="account-section-heading">
            <h2>
              {t(
                page === "saved"
                  ? text("Bộ sưu tập của bạn", "Your collection")
                  : text("Lịch sử bài nộp", "Submission history"),
              )}
            </h2>
            <p>
              {t(
                page === "saved"
                  ? text(
                      "Quay lại các bài bạn muốn luyện thêm.",
                      "Pick up the problems you want to revisit.",
                    )
                  : text(
                      "Kết quả từ các lần nộp bài đã được lưu.",
                      "Results from your stored submissions.",
                    ),
              )}
            </p>
          </div>
          {page === "saved" && (
            <label className="account-filter">
              {t(text("Tìm bài đã lưu", "Find saved problems"))}
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </label>
          )}
          {busy && (
            <LoadingState
              className="loading-state--compact"
              label={t(
                loaded
                  ? text("Đang cập nhật danh sách…", "Updating your list…")
                  : text("Đang tải danh sách…", "Loading your list…"),
              )}
            />
          )}
          {!!error && (
            <div className="learner-notice" role="alert">
              <p>{accountReadMessage(error, locale === "vi")}</p>
              {loaded && (
                <p>
                  {t(
                    text(
                      "Các mục đã tải vẫn ở đây. Danh sách có thể chưa đầy đủ hoặc chưa cập nhật.",
                      "Your loaded items are still here. The list may be incomplete or out of date.",
                    ),
                  )}
                </p>
              )}
              {!accountReadDenied(error) && (
                <button
                  disabled={busy}
                  onClick={() => void loadPage(retryAppend.current)}
                >
                  {t(text("Thử lại", "Retry"))}
                </button>
              )}
            </div>
          )}
          {loaded && (
            <>
              {visibleRows.length === 0 ? (
                <div className="account-empty">
                  <span aria-hidden="true" className="account-empty-mark">
                    {page === "saved" ? "☆" : "⌘"}
                  </span>
                  <h3>
                    {t(
                      page === "saved"
                        ? filter.trim()
                          ? text(
                              "Không tìm thấy bài phù hợp",
                              "No matching problems",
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
                  </h3>
                  <p>
                    {t(
                      page === "saved" && filter.trim()
                        ? text(
                            "Tìm kiếm trong các mục đã tải. Đổi từ khóa hoặc tải thêm nếu có.",
                            "Search covers loaded items. Try another search or load more if available.",
                          )
                        : page === "saved"
                          ? text(
                              "Lưu một bài khi luyện tập để tìm lại ở đây.",
                              "Bookmark a problem while practicing to find it here.",
                            )
                          : text(
                              "Các lần nộp được lưu sẽ xuất hiện ở đây khi có dữ liệu.",
                              "Stored submissions will appear here when available.",
                            ),
                    )}
                  </p>
                  {filter.trim() ? (
                    <button onClick={() => setFilter("")}>
                      {t(text("Xóa tìm kiếm", "Clear search"))}
                    </button>
                  ) : (
                    <Link className="button" to="/roadmaps">
                      {t(text("Khám phá lộ trình", "Explore roadmaps"))}
                    </Link>
                  )}
                </div>
              ) : (
                <div className="account-data-list">
                  {visibleRows.map((r) => (
                    <div className="account-data-row" key={r.id}>
                      {page === "saved" ? (
                        <>
                          <div>
                            <small>
                              {t(text("Bài luyện tập", "Practice problem"))}
                            </small>
                            {problemTitles.has(r.id) ? (
                              <Link
                                to={`/practice/${encodeURIComponent(r.id)}`}
                              >
                                {problemTitles.get(r.id)}
                              </Link>
                            ) : (
                              <span>
                                {t(
                                  text(
                                    "Bài hiện không khả dụng",
                                    "Problem currently unavailable",
                                  ),
                                )}
                              </span>
                            )}
                          </div>
                          <BookmarkButton slug={r.id} />
                        </>
                      ) : (
                        <>
                          <span>
                            {problemTitles.get(r.data.problemSlug) ??
                              t(text("Bài nộp", "Submission"))}
                          </span>
                          <span className="account-verdict">
                            {t(
                              typeof r.data.verdict === "string" &&
                                Object.hasOwn(verdicts, r.data.verdict)
                                ? verdicts[
                                    r.data.verdict as keyof typeof verdicts
                                  ]
                                : text(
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
              <div className="account-list-footer">
                <p className="muted">
                  {t(
                    text(
                      `${rows.length} mục đã tải`,
                      `${rows.length} items loaded`,
                    ),
                  )}
                </p>
                <div className="account-list-actions">
                  <button disabled={busy} onClick={() => void loadPage()}>
                    {t(text("Làm mới danh sách", "Refresh list"))}
                  </button>
                  {hasMore && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => void loadPage(true)}
                    >
                      {t(text("Tải thêm", "Load more"))}
                    </button>
                  )}
                </div>
              </div>
              {hasMore && (
                <p className="account-footnote">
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
        </section>
      )}
    </div>
  );
}
