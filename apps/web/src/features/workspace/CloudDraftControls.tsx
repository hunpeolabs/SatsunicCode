import { LoadingState } from "../../components/LoadingRegion";
import { useEffect, useRef, useState } from "react";
import {
  doc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { useSession } from "../../session";
import { text, useLanguage } from "../../i18n";
import WorkspaceIcon from "./WorkspaceIcon";
import { parseCloudDraft } from "./drafts";

type Props = {
  revision: string;
  language: string;
  source: string;
  restore: (source: string) => void;
  compact?: boolean;
};
type State =
  | "loading"
  | "ready"
  | "saving"
  | "saved"
  | "conflict"
  | "offline"
  | "forbidden"
  | "invalid";
function failure(error: unknown): State {
  const e = error as { code?: string; message?: string };
  if (e.message === "CONFLICT") return "conflict";
  if (e.message === "INVALID_DRAFT") return "invalid";
  if (["permission-denied", "unauthenticated"].includes(e.code ?? ""))
    return "forbidden";
  return "offline";
}
export default function CloudDraftControls(props: Props) {
  const user = useSession();
  if (!user || user.isAnonymous) return null;
  return (
    <OwnerDraft
      key={`${user.uid}:${props.revision}:${props.language}`}
      {...props}
      uid={user.uid}
    />
  );
}
function OwnerDraft({
  revision,
  language,
  source,
  restore,
  compact = false,
  uid,
}: Props & { uid: string }) {
  const { t } = useLanguage();
  const [remote, setRemote] = useState<ReturnType<
    typeof parseCloudDraft
  > | null>(null);
  const [status, setStatus] = useState<State>("loading");
  const alive = useRef(true),
    busy = useRef(false);
  const ref = doc(db, `users/${uid}/drafts/${revision}-${language}-learning`);
  async function read() {
    if (busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const snapshot = await getDocFromServer(ref);
      const value = parseCloudDraft(snapshot.data(), revision, language);
      if (alive.current) {
        setRemote(value);
        setStatus("ready");
      }
    } catch (error) {
      if (alive.current) setStatus(failure(error));
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    alive.current = true;
    void read();
    return () => {
      alive.current = false;
    };
  }, []);
  async function save() {
    if (
      busy.current ||
      !remote ||
      !["ready", "saved"].includes(status) ||
      source.length > 100000
    )
      return;
    busy.current = true;
    const snapshotSource = source,
      expected = remote.revision;
    setStatus("saving");
    try {
      await runTransaction(db, async (tx) => {
        const snapshot = await tx.get(ref);
        const current = parseCloudDraft(snapshot.data(), revision, language);
        if (current.revision !== expected) throw Error("CONFLICT");
        tx.set(ref, {
          source: snapshotSource,
          language,
          challengeRevision: revision,
          context: "learning",
          revision: expected === null ? 0 : expected + 1,
          createdBy: uid,
          changedBy: uid,
          createdDate: snapshot.data()?.createdDate ?? serverTimestamp(),
          changedDate: serverTimestamp(),
          schemaVersion: 1,
        });
      });
      if (alive.current) {
        setRemote({
          revision: expected === null ? 0 : expected + 1,
          source: snapshotSource,
        });
        setStatus("saved");
      }
    } catch (error) {
      if (alive.current) setStatus(failure(error));
    } finally {
      busy.current = false;
    }
  }
  const labels: Record<State, [string, string]> = {
    loading: ["Đang kiểm tra bản đã đồng bộ…", "Checking synced draft…"],
    ready: [
      "Sẵn sàng đồng bộ. Mã đang sửa được giữ nguyên.",
      "Sync ready. Your current code is preserved.",
    ],
    saving: ["Đang đồng bộ…", "Syncing…"],
    saved: [
      "Đã đồng bộ bản mã tại thời điểm bấm lưu.",
      "The code snapshot was synced.",
    ],
    conflict: [
      "Bản trên tài khoản đã thay đổi. Kiểm tra bản mới trước khi đồng bộ; mã đang sửa vẫn được giữ.",
      "The account draft changed. Check the latest draft before syncing; your current code is preserved.",
    ],
    offline: [
      "Chưa kiểm tra được đồng bộ. Mã đang sửa vẫn được giữ. Thử kiểm tra lại khi có kết nối.",
      "Sync could not be checked. Your current code is preserved. Check again when connected.",
    ],
    forbidden: [
      "Tài khoản hiện tại không có quyền đồng bộ. Mã vẫn ở trên thiết bị này.",
      "This account cannot sync this draft. Your code remains on this device.",
    ],
    invalid: [
      "Bản trên tài khoản không hợp lệ. Giữ mã hiện tại và liên hệ hỗ trợ.",
      "The account draft is invalid. Keep your current code and contact support.",
    ],
  };
  return (
    <div className={`workspace-cloud-draft${compact ? " compact" : ""}`}>
      <button
        className={compact ? "workspace-icon-control" : undefined}
        aria-label={t(text("Đồng bộ bản nháp", "Sync draft"))}
        title={t(text("Đồng bộ bản nháp", "Sync draft"))}
        disabled={
          !remote ||
          !["ready", "saved"].includes(status) ||
          source.length > 100000
        }
        onClick={() => void save()}
      >
        <WorkspaceIcon name="sync" />
        <span className={compact ? "sr-only" : undefined}>
          {t(text("Đồng bộ bản nháp", "Sync draft"))}
        </span>
      </button>
      {remote && remote.revision !== null && (
        <button
          disabled={!["ready", "saved"].includes(status)}
          onClick={() => {
            if (
              window.confirm(
                t(
                  text(
                    "Thay mã hiện tại bằng bản đã đồng bộ? Bạn có thể hoàn tác sau khi đọc.",
                    "Replace current code with the synced draft? You can undo after loading.",
                  ),
                ),
              )
            )
              restore(remote.source);
          }}
        >
          {t(text("Đọc bản đã đồng bộ", "Load synced draft"))}
        </button>
      )}
      {(status === "offline" || status === "conflict") && (
        <button onClick={() => void read()}>
          {t(text("Kiểm tra bản mới", "Check latest draft"))}
        </button>
      )}
      {status === "loading" || status === "saving" ? <LoadingState label={text(...labels[status])} className="loading-state--compact" /> : <span
        role="status"
        className={
          compact && status === "ready"
            ? "sr-only"
            : undefined
        }
      >
        {t(text(...labels[status]))}
      </span>}
    </div>
  );
}
