import { z } from "zod/v3";

// The older progress endpoint has no response parser. Validate before account
// components interpret absence as zero or render draft/saved arrays.
export const accountProgressSchema = z.object({
  activePlan: z.string().nullable(),
  statuses: z.record(
    z.enum(["NOT_STARTED", "LEARNING", "REVIEWED", "NEEDS_REVIEW"]),
  ),
  resume: z.string().nullable(),
  drafts: z.array(
    z.object({
      id: z.string(),
      language: z.string(),
      challengeRevision: z.string(),
    }),
  ),
  saved: z.array(z.object({ id: z.string() })),
  topicRevisions: z.record(z.number().int().nonnegative()).optional(),
});

/** Read-only deadline. Never use this to infer whether a mutation committed. */
export const ACCOUNT_READ_TIMEOUT_MS = 15_000;
export function accountRead<T>(
  load: () => Promise<T>,
  timeoutMs = ACCOUNT_READ_TIMEOUT_MS,
): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return Promise.reject({ code: "account/offline" });
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject({ code: "account/timeout" }),
      timeoutMs,
    );
    Promise.resolve()
      .then(load)
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  });
}

export function accountReadCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string"
    ? code.replace(/^(functions|firestore|account)\//, "")
    : "unknown";
}
export function accountReadDenied(error: unknown): boolean {
  return (
    ["permission-denied", "unauthenticated"].includes(accountReadCode(error)) ||
    (error as { details?: { reason?: string } } | null)?.details?.reason ===
      "LEARNER_NOT_ENABLED"
  );
}
export function accountReadMessage(error: unknown, vi: boolean): string {
  const messages: Record<string, [string, string]> = {
    offline: [
      "Bạn đang ngoại tuyến. Kết nối lại rồi thử tải lại.",
      "You’re offline. Reconnect, then try again.",
    ],
    timeout: [
      "Tải dữ liệu lâu hơn dự kiến. Bạn có thể thử lại.",
      "Loading is taking longer than expected. You can try again.",
    ],
    "deadline-exceeded": [
      "Tải dữ liệu lâu hơn dự kiến. Bạn có thể thử lại.",
      "Loading is taking longer than expected. You can try again.",
    ],
    unavailable: [
      "Chưa kết nối được dịch vụ. Thử lại khi có kết nối.",
      "The service is unavailable. Retry when connected.",
    ],
    "permission-denied": [
      "Tài khoản này chưa có quyền xem dữ liệu này.",
      "This account cannot access this data.",
    ],
    unauthenticated: [
      "Phiên đăng nhập đã hết. Đăng nhập lại để tiếp tục.",
      "Your session ended. Sign in again to continue.",
    ],
    "resource-exhausted": [
      "Có nhiều yêu cầu cùng lúc. Chờ một lát rồi thử lại.",
      "There are too many requests. Wait a moment, then retry.",
    ],
  };
  const code = accountReadCode(error);
  return ((Object.hasOwn(messages, code) ? messages[code] : undefined) ?? [
    "Chưa tải được dữ liệu. Thử lại sau.",
    "Your data could not be loaded. Try again later.",
  ])[vi ? 0 : 1];
}
