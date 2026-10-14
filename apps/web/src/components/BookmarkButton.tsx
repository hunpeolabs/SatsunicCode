import { trackAction, trackOutcome } from "../analytics";
import { useToastNotice } from "../hooks/useToastNotice";
import WorkspaceIcon from "../features/workspace/WorkspaceIcon";
import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAccountControls, useSession } from "../session";
import { useLanguage, text } from "../i18n";
export default function BookmarkButton({
  slug,
  workspace = false,
}: {
  slug: string;
  workspace?: boolean;
}) {
  const user = useSession();
  const { requestGoogle } = useAccountControls();
  const { t } = useLanguage();
  const [starred, setStarred] = useState(false),
    [busy, setBusy] = useState(false);
  const { notify, dismiss } = useToastNotice();
  useEffect(() => {
    setStarred(false);
    if (!user || user.isAnonymous) return;
    return onSnapshot(
      doc(db, `users/${user.uid}/bookmarks/${slug}`),
      { includeMetadataChanges: true },
      (s) => {
        if (!s.metadata.hasPendingWrites)
          setStarred(s.exists() && s.data().starred === true);
      },
      () => notify(t(text("Chưa đọc được dấu đã lưu.", "Saved bookmarks could not be loaded.")), "error"),
    );
  }, [user?.uid, slug]);
  async function toggle() {
    if (busy) return;
    trackAction("bookmark_intent");
    if (!user || user.isAnonymous) {
      requestGoogle();
      return;
    }
    const nextStarred = !starred;
    setBusy(true);
    const noticeId = notify(t(text("Đang lưu dấu…", "Saving bookmark…")), "info", { pending: true });
    try {
      await setDoc(doc(db, `users/${user.uid}/bookmarks/${slug}`), {
        problemSlug: slug,
        starred: nextStarred,
        changedBy: user.uid,
        changedDate: serverTimestamp(),
        schemaVersion: 1,
      });
      trackOutcome("bookmark_saved", nextStarred ? "added" : "removed");
      notify(t(starred ? text("Đã bỏ dấu bài tập.", "Bookmark removed.") : text("Đã lưu dấu bài tập.", "Problem bookmarked.")), "success");
    } catch {
      notify(t(text("Chưa lưu được dấu", "Bookmark not saved")), "error");
    } finally {
      dismiss(noticeId);
      setBusy(false);
    }
  }
  return (
    <span className="bookmark-control">
      <button
        disabled={busy}
        aria-pressed={starred}
        onClick={() => void toggle()}
        aria-label={t(text("Đánh dấu bài tập", "Bookmark problem"))}
        title={
          !user || user.isAnonymous
            ? t(
                text(
                  "Đăng nhập bằng Google để lưu dấu",
                  "Sign in with Google to save a bookmark",
                ),
              )
            : t(
                text(
                  "Dấu chỉ được lưu sau khi Firebase xác nhận",
                  "Saved only after Firebase acknowledges",
                ),
              )
        }
      >
        {workspace ? <WorkspaceIcon name="star" /> : starred ? "★" : "☆"}
      </button>

    </span>
  );
}
