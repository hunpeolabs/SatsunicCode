import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GrowthFeature } from "../../../../../packages/contracts/src/growth";
import { useWords } from "../../studio/ui";
import { useSession } from "../../session";
import { callGrowth, growthError, growthEnabled } from "../../growth/api";
import styles from "./feedback.module.css";
interface Pending {
  requestId: string;
  capability?: string;
  input: {
    category: string;
    feature: GrowthFeature;
    body: string;
    rating?: number;
    safeRoute?: string;
  };
}
export default function FeedbackButton({
  visible,
  feature = "dsa",
}: {
  visible: boolean;
  feature?: GrowthFeature;
}) {
  const { w, en } = useWords(),
    user = useSession(),
    [open, setOpen] = useState(false),
    [body, setBody] = useState(""),
    [category, setCategory] = useState("idea"),
    [rating, setRating] = useState<number>(),
    [context, setContext] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [uncertain, setUncertain] = useState(false),
    [saved, setSaved] = useState(false),
    [caseRef, setCaseRef] = useState(""),
    dialog = useRef<HTMLDialogElement>(null),
    button = useRef<HTMLButtonElement>(null),
    dismiss = useRef<(() => void) | undefined>(undefined),
    pending = useRef<Pending | undefined>(undefined),
    epoch = useRef(0),
    cap = useRef<{ capability: string; expiresAt: number } | undefined>(
      undefined,
    );
  useEffect(() => {
    epoch.current++;
    pending.current = undefined;
    cap.current = undefined;
    setBody("");
    setRating(undefined);
    setCategory("idea");
    setContext(false);
    setCaseRef("");
    setOpen(false);
    setSaved(false);
    setBusy(false);
    setUncertain(false);
    setError("");
    return () => {
      epoch.current++;
    };
  }, [user?.uid]);
  useLayoutEffect(() => {
    if (!open) return;
    if (!visible) {
      setOpen(false);
      return;
    }
    const panel = dialog.current!,
      launcher = button.current!,
      viewport = window.visualViewport,
      reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motion: Animation | undefined,
      closing = false,
      disposed = false;
    function position() {
      const anchor = launcher.getBoundingClientRect(),
        x = viewport?.offsetLeft ?? 0,
        y = viewport?.offsetTop ?? 0,
        width = viewport?.width ?? window.innerWidth,
        height = viewport?.height ?? window.innerHeight,
        bottom = Math.min(anchor.top - 12, y + height - 12);
      panel.style.width = `${Math.min(400, width - 40)}px`;
      panel.style.maxHeight = `${Math.max(1, bottom - y - 12)}px`;
      panel.style.left = `${Math.max(x + 12, Math.min(anchor.right - panel.offsetWidth, x + width - panel.offsetWidth - 12))}px`;
      panel.style.top = `${Math.max(y + 12, bottom - panel.offsetHeight)}px`;
    }
    function atLauncher() {
      const anchor = launcher.getBoundingClientRect();
      return `translate(${anchor.left - parseFloat(panel.style.left)}px, ${anchor.top - parseFloat(panel.style.top)}px) scale(${anchor.width / panel.offsetWidth}, ${anchor.height / panel.offsetHeight})`;
    }
    function finishClose() {
      if (disposed) return;
      panel.close();
      setOpen(false);
      launcher.focus({ preventScroll: true });
    }
    function animate(frames: Keyframe[], duration: number, done?: () => void) {
      motion?.cancel();
      if (reducedMotion.matches || !panel.animate) {
        done?.();
        return;
      }
      const current = panel.animate(frames, {
        duration,
        easing: closing
          ? "cubic-bezier(.4, 0, 1, 1)"
          : "cubic-bezier(.16, 1, .3, 1)",
        fill: "both",
      });
      motion = current;
      void current.finished.then(
        () => {
          if (disposed || motion !== current) return;
          current.cancel();
          motion = undefined;
          done?.();
        },
        () => {
          if (!disposed && motion === current) done?.();
        },
      );
    }
    panel.showModal();
    position();
    animate(
      [
        { transform: atLauncher(), opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      260,
    );
    dismiss.current = () => {
      if (closing) return;
      closing = true;
      const current = getComputedStyle(panel);
      animate(
        [
          { transform: current.transform, opacity: current.opacity },
          { transform: atLauncher(), opacity: 0 },
        ],
        170,
        finishClose,
      );
    };
    function settleMotion() {
      motion?.cancel();
      motion = undefined;
      if (closing) finishClose();
    }
    function resize() {
      settleMotion();
      position();
    }
    function onMotionPreference() {
      if (reducedMotion.matches) settleMotion();
    }
    function onVisibility() {
      if (document.hidden) settleMotion();
    }
    // Observe content changes (validation, receipt, textarea resize) without
    // treating the observer's initial delivery as an interrupted entrance.
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    window.addEventListener("resize", resize);
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    reducedMotion.addEventListener("change", onMotionPreference);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      dismiss.current = undefined;
      motion?.cancel();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      reducedMotion.removeEventListener("change", onMotionPreference);
      document.removeEventListener("visibilitychange", onVisibility);
      panel.close();
    };
  }, [open, visible]);
  function close() {
    dismiss.current?.();
  }
  async function submit() {
    if (busy) return;
    const version = epoch.current;
    setBusy(true);
    setError("");
    try {
      if (!pending.current) {
        if (body.trim().length < 10) {
          setError(
            w("Viết ít nhất 10 ký tự nhé.", "Add at least 10 characters."),
          );
          return;
        }
        if (
          ((!user || user.isAnonymous) && !cap.current) ||
          ((!user || user.isAnonymous) && cap.current!.expiresAt <= Date.now())
        ) {
          const issued = await callGrowth<{
            capability: string;
            expiresAt: number;
          }>("issueFeedbackCapability", {
            requestId: crypto.randomUUID(),
          });
          if (version !== epoch.current) return;
          cap.current = issued;
        }
        if (version !== epoch.current) return;
        pending.current = {
          requestId: crypto.randomUUID(),
          ...(!user || user.isAnonymous
            ? { capability: cap.current!.capability }
            : {}),
          input: {
            category,
            feature,
            body: body.trim(),
            ...(rating ? { rating } : {}),
            ...(context
              ? {
                  safeRoute:
                    window.location.pathname === "/" ? "home" : feature,
                }
              : {}),
          },
        };
      }
      const result = await callGrowth<{ caseRef: string }>(
        "submitFeedback",
        pending.current,
      );
      if (version !== epoch.current) return;
      if (result.caseRef) {
        setSaved(true);
        setCaseRef(result.caseRef);
        setRating(undefined);
        setCategory("idea");
        setContext(false);
        setBody("");
        pending.current = undefined;
        setUncertain(false);
      }
    } catch (e) {
      if (version !== epoch.current) return;
      const code = String((e as { code?: string }).code ?? "");
      const known =
        /invalid-argument|resource-exhausted|unauthenticated|permission-denied|failed-precondition/.test(
          code,
        );
      setUncertain(!known);
      if (known) pending.current = undefined;
      setError(
        known
          ? growthError(e, en)
          : w(
              "Chưa xác nhận được góp ý đã gửi. Kiểm tra lại nhé.",
              "We could not confirm delivery. Check again.",
            ),
      );
    } finally {
      if (version === epoch.current) setBusy(false);
    }
  }
  if (!growthEnabled("feedback")) return null;
  return (
    <>
      <button
        ref={button}
        className={styles.launcher}
        hidden={!visible}
        onClick={() => {
          setOpen(true);
          setSaved(false);
        }}
        aria-label={w("Gửi góp ý", "Send feedback")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "feedback-dialog" : undefined}
        title={w("Góp ý", "Feedback")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m4 10 12-5v14L4 14v-4Zm12-2 4-2v12l-4-2M6 15l2 5h3l-2-4" />
        </svg>
      </button>
      {open && (
        <dialog
          id="feedback-dialog"
          ref={dialog}
          className={`${styles.dialog} ${styles.anchored}`}
          aria-labelledby="feedback-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
        >
          <div className={styles.heading}>
            <h2 id="feedback-title">
              {saved
                ? w("Đã nhận góp ý", "Feedback received")
                : w("Góp ý", "Feedback")}
            </h2>
            <button
              className={styles.close}
              onClick={close}
              aria-label={w("Đóng", "Close")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          {saved ? (
            <>
              <p role="status">
                {w("Cảm ơn góp ý của bạn!", "Thanks for your feedback!")}
              </p>
              <p>
                <small>
                  {w("Mã góp ý", "Reference")}: {caseRef.slice(0, 12)}
                </small>
              </p>
              <button onClick={close}>{w("Đóng", "Close")}</button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <fieldset disabled={busy || uncertain}>
                <div className={styles.row}>
                  <label className={styles.field}>
                    <span>{w("Loại", "Type")}</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {[
                        ["idea", "Ý tưởng", "Idea"],
                        ["bug", "Báo lỗi", "Bug"],
                        ["content", "Nội dung", "Content"],
                        ["other", "Khác", "Other"],
                      ].map(([v, vi, en]) => (
                        <option key={v} value={v}>
                          {w(vi!, en!)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.field}>
                    <span>{w("Đánh giá", "Rating")}</span>
                    <select
                      value={rating ?? ""}
                      onChange={(e) =>
                        setRating(
                          e.target.value ? Number(e.target.value) : undefined,
                        )
                      }
                    >
                      <option value="">{w("Tùy chọn", "Optional")}</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className={styles.field} htmlFor="feedback-message">
                  {w("Nội dung", "Message")}
                </label>
                <textarea
                  id="feedback-message"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  minLength={10}
                  maxLength={2000}
                  required
                  placeholder={w(
                    "Bạn muốn cải thiện điều gì?",
                    "What could be better?",
                  )}
                  aria-describedby={error ? "feedback-error" : undefined}
                />
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={context}
                    onChange={(e) => setContext(e.target.checked)}
                  />
                  <span>{w("Kèm trang hiện tại", "Include this page")}</span>
                </label>
              </fieldset>
              {error && (
                <p id="feedback-error" role="alert">
                  {error}
                </p>
              )}
              <div className={styles.actions}>
                <button type="button" onClick={close}>
                  {w("Để sau", "Later")}
                </button>
                <button
                  className={styles.submit}
                  type="submit"
                  disabled={busy}
                  aria-label={
                    busy
                      ? w("Đang gửi…", "Sending…")
                      : uncertain
                        ? w("Kiểm tra lại", "Check again")
                        : w("Gửi góp ý", "Send feedback")
                  }
                >
                  {busy
                    ? w("Đang gửi…", "Sending…")
                    : uncertain
                      ? w("Kiểm tra lại", "Check again")
                      : w("Gửi", "Send")}
                </button>
              </div>
            </form>
          )}
        </dialog>
      )}
    </>
  );
}
