import { useEffect, useRef, useState } from "react";
import { text, useLanguage } from "../../i18n";
import { useUnsaved } from "../../studio/components/useUnsaved";
import {
  learnerProfileInput,
  type LearnerProfile,
  type LearnerProfileInput,
} from "../../../../../packages/contracts/src/progress";
import {
  getLearnerProfile,
  learnerError,
  learnerUncertain,
  saveLearnerProfile,
} from "./api";
import { StateNotice } from "./StateNotice";
import { accountRead, accountReadMessage } from "./account-read";

export default function ProfileForm({
  profile,
  close,
}: {
  profile: LearnerProfile;
  close: (saved?: boolean) => void;
}) {
  const { t, locale } = useLanguage(),
    dialog = useRef<HTMLDialogElement>(null),
    live = useRef(true),
    lock = useRef(false);
  const inputOf = (p: LearnerProfile): LearnerProfileInput => ({
    displayName: p.displayName,
    bio: p.bio,
    targetRole: p.targetRole,
    weeklyDayGoal: p.weeklyDayGoal,
    timezone: p.timezone,
  });
  const [input, setInput] = useState(inputOf(profile)),
    [base, setBase] = useState(profile),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [readError, setReadError] = useState(false),
    [invalid, setInvalid] = useState(false),
    [conflict, setConflict] = useState(false),
    [uncertain, setUncertain] = useState(false);
  const dirty = JSON.stringify(input) !== JSON.stringify(inputOf(base));
  useUnsaved(dirty || busy);
  useEffect(() => {
    live.current = true;
    dialog.current?.showModal();
    return () => {
      live.current = false;
    };
  }, []);
  const cancel = () => {
    if (busy) return;
    if (
      !dirty ||
      window.confirm(
        t(
          uncertain
            ? text(
                "Chưa xác nhận được lần lưu. Đóng hộp này và kiểm tra hồ sơ sau?",
                "The save is unconfirmed. Close this form and check your profile later?",
              )
            : text(
                "Bỏ các thay đổi chưa lưu?",
                "Discard your unsaved changes?",
              ),
        ),
      )
    ) {
      dialog.current?.close();
      close();
    }
  };
  const update = <K extends keyof LearnerProfileInput>(
    key: K,
    value: LearnerProfileInput[K],
  ) => setInput((old) => ({ ...old, [key]: value }));
  async function save() {
    if (lock.current || conflict) return;
    const parsed = learnerProfileInput.safeParse(input);
    if (!parsed.success) {
      setInvalid(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    setReadError(false);
    setInvalid(false);
    try {
      await saveLearnerProfile(parsed.data, base.revision);
      if (live.current) {
        dialog.current?.close();
        close(true);
      }
    } catch (e) {
      if (live.current) {
        setError(e);
        setConflict((e as { code?: string })?.code === "functions/aborted");
        setUncertain(learnerUncertain(e));
      }
    } finally {
      lock.current = false;
      if (live.current) setBusy(false);
    }
  }
  async function latest() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const value = await accountRead(getLearnerProfile);
      if (live.current) {
        setBase(value);
        setConflict(false);
        setError(null);
        setUncertain(false);
      }
    } catch (e) {
      if (live.current) {
        setReadError(true);
        setError(e);
      }
    } finally {
      lock.current = false;
      if (live.current) setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="learner-dialog"
      aria-labelledby="profile-edit-title"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <h2 id="profile-edit-title">
          {t(text("Chỉnh sửa hồ sơ học tập", "Edit learning profile"))}
        </h2>
        <p className="muted">
          {t(
            text(
              "Chỉ bạn xem được hồ sơ này. Thông tin đăng nhập giữ nguyên.",
              "Only you can view this profile. Your sign-in identity stays the same.",
            ),
          )}
        </p>
        <fieldset disabled={busy || uncertain}>
          <label>
            {t(text("Tên hiển thị", "Display name"))}
            <input
              autoFocus
              maxLength={80}
              value={input.displayName}
              onChange={(e) => update("displayName", e.target.value)}
            />
          </label>
          <small>
            {t(
              text(
                "Để trống để dùng tên tài khoản.",
                "Leave blank to use your account name.",
              ),
            )}
          </small>
          <label>
            {t(text("Giới thiệu", "About you"))}
            <textarea
              maxLength={240}
              rows={3}
              value={input.bio}
              onChange={(e) => update("bio", e.target.value)}
            />
          </label>
          <label>
            {t(text("Vai trò hướng tới", "Target role"))}
            <input
              maxLength={80}
              value={input.targetRole}
              onChange={(e) => update("targetRole", e.target.value)}
            />
          </label>
          <label>
            {t(text("Mục tiêu mỗi tuần", "Weekly goal"))}
            <select
              value={input.weeklyDayGoal ?? ""}
              onChange={(e) =>
                update(
                  "weeklyDayGoal",
                  e.target.value ? Number(e.target.value) : null,
                )
              }
            >
              <option value="">
                {t(text("Chưa đặt mục tiêu", "No goal set"))}
              </option>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {t(
                    text(
                      `${n} ngày học / tuần`,
                      `${n} learning ${n === 1 ? "day" : "days"} / week`,
                    ),
                  )}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t(text("Múi giờ IANA", "IANA timezone"))}
            <input
              list="learner-timezones"
              required
              maxLength={80}
              value={input.timezone}
              onChange={(e) => update("timezone", e.target.value)}
              aria-describedby="timezone-help"
            />
          </label>
          <datalist id="learner-timezones">
            {[
              "Asia/Ho_Chi_Minh",
              "America/Chicago",
              "America/New_York",
              "America/Los_Angeles",
              "Europe/London",
              "Asia/Tokyo",
              "UTC",
            ].map((zone) => (
              <option key={zone} value={zone} />
            ))}
          </datalist>
          <p id="timezone-help" className="muted">
            {t(
              text(
                "Tuần bắt đầu vào thứ Hai. Đổi múi giờ mở kỳ lịch mới; lịch sử cũ vẫn nằm trong hoạt động gần đây.",
                "Weeks start on Monday. Changing timezone starts a new calendar period; earlier history remains in recent activity.",
              ),
            )}
          </p>
        </fieldset>
        {invalid && (
          <p role="alert">
            {t(
              text(
                "Kiểm tra độ dài thông tin và múi giờ IANA, ví dụ Asia/Ho_Chi_Minh.",
                "Check text lengths and enter a valid IANA timezone, for example America/Chicago.",
              ),
            )}
          </p>
        )}
        {!!error && (
          <p role="alert">
            {readError
              ? accountReadMessage(error, locale === "vi")
              : learnerError(error, locale === "vi")}
          </p>
        )}
        {conflict && (
          <button type="button" disabled={busy} onClick={() => void latest()}>
            {t(
              text(
                "Tải bản mới, giữ nội dung đang nhập",
                "Load latest, keep my input",
              ),
            )}
          </button>
        )}
        <StateNotice loading={busy} />
        <div className="learner-actions">
          <button type="button" disabled={busy} onClick={cancel}>
            {t(uncertain ? text("Đóng", "Close") : text("Hủy", "Cancel"))}
          </button>
          <button className="primary" disabled={busy || conflict} type="submit">
            {t(
              uncertain
                ? text("Kiểm tra lại lần lưu", "Retry profile save")
                : text("Lưu hồ sơ", "Save profile"),
            )}
          </button>
        </div>
      </form>
    </dialog>
  );
}
