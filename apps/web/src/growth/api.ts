import { httpsCallable } from "firebase/functions";
import { useEffect, useRef, useState } from "react";
import { functions, isEmulator, auth } from "../firebase";
import { useSession } from "../session";
export const growthEnabled = (kind: "growth" | "achievements" | "feedback") =>
  isEmulator ||
  {
    growth: import.meta.env.VITE_FEEDCODE_GROWTH_ENABLED,
    achievements: import.meta.env.VITE_FEEDCODE_ACHIEVEMENTS_ENABLED,
    feedback: import.meta.env.VITE_FEEDCODE_FEEDBACK_ENABLED,
  }[kind] === "true";
export async function callGrowth<T>(name: string, input: unknown): Promise<T> {
  return (await httpsCallable<unknown, T>(functions, name)(input)).data;
}
export function growthError(error: unknown, en = false) {
  const code = String((error as { code?: string })?.code ?? "");
  if (code.includes("permission-denied"))
    return en ? "You do not have access." : "Bạn chưa có quyền xem mục này.";
  if (code.includes("unauthenticated"))
    return en ? "Sign in again." : "Đăng nhập lại nhé.";
  if (code.includes("invalid-argument"))
    return en
      ? "Check the fields and try again."
      : "Kiểm tra lại thông tin nhé.";
  if (code.includes("resource-exhausted"))
    return en ? "Please try again shortly." : "Thử lại sau một chút nhé.";
  if (code.includes("aborted"))
    return en
      ? "This changed. Reload before saving; your draft is kept."
      : "Có người vừa cập nhật. Tải lại trước khi lưu; bản nháp vẫn được giữ.";
  if (code.includes("failed-precondition"))
    return en
      ? "This feature is not available yet."
      : "Tính năng này chưa sẵn sàng.";
  return en
    ? "Could not connect. Please try again."
    : "Chưa kết nối được. Thử lại nhé.";
}
export function useGrowth<T>(name: string, input: unknown, active = true) {
  const user = useSession(),
    key = JSON.stringify({ name, input, uid: user?.uid ?? "guest" }),
    [attempt, setAttempt] = useState(0),
    [state, setState] = useState<{
      key: string;
      value?: T;
      error?: unknown;
      loading: boolean;
    }>({ key, loading: true }),
    generation = useRef(0);
  useEffect(() => {
    const version = ++generation.current,
      uid = auth.currentUser?.uid;
    setState((old) => ({
      key,
      value: old.key === key ? old.value : undefined,
      loading: active,
    }));
    if (!active) return;
    void callGrowth<T>(name, input)
      .then((value) => {
        if (version === generation.current && auth.currentUser?.uid === uid)
          setState({ key, value, loading: false });
      })
      .catch((error) => {
        if (version === generation.current)
          setState((old) => ({
            key,
            value: /permission-denied|unauthenticated/.test(
              String((error as { code?: string })?.code ?? ""),
            )
              ? undefined
              : old.key === key
                ? old.value
                : undefined,
            error,
            loading: false,
          }));
      });
    return () => {
      generation.current++;
    };
  }, [key, attempt, active]);
  const current =
    state.key === key
      ? state
      : { key, loading: true, value: undefined, error: undefined };
  const forbidden = String(
    (current.error as { code?: string })?.code ?? "",
  ).match(/permission-denied|unauthenticated/);
  return {
    ...current,
    value: forbidden ? undefined : current.value,
    reload: () => setAttempt((x) => x + 1),
  };
}
