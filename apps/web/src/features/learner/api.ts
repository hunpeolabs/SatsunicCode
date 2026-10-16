import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../../firebase";
import {
  learnerProfileSchema,
  learnerDashboardSchema,
} from "../../../../../packages/contracts/src/progress";
import type {
  LearnerDashboard,
  LearnerProfile,
  LearnerProfileInput,
  ProgressSummary,
} from "../../../../../packages/contracts/src/progress";

// Keep uncertain logical commands alive for retry, without storing private payloads.
// Pending entries are never evicted: exceeding the bound requires retry/reload.
const retryIds = new Map<string, { requestId: string; uncertain: boolean }>();
const uncertainMessage = [
  "Chưa xác nhận được kết quả. Thử lại để kiểm tra cùng yêu cầu; nội dung bạn nhập vẫn được giữ.",
  "The result could not be confirmed. Retry the same update to reconcile it; your input is kept.",
] as const;
async function call<I, O>(name: string, input: I) {
  const uid = auth.currentUser?.uid;
  if (!uid || auth.currentUser?.isAnonymous)
    throw Object.assign(new Error("Sign in required"), {
      code: "functions/unauthenticated",
    });
  const result = (await httpsCallable<I, O>(functions, name)(input)).data;
  if (auth.currentUser?.uid !== uid)
    throw Object.assign(new Error("Account changed"), {
      code: "functions/cancelled",
    });
  return result;
}
async function command<O>(
  name: string,
  input: Record<string, unknown>,
  validate?: (value: unknown) => O,
) {
  const uid = auth.currentUser?.uid;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(input)),
  );
  if (!uid || auth.currentUser?.uid !== uid)
    throw Object.assign(new Error("Account changed"), {
      code: "functions/cancelled",
    });
  const key = `${uid}:${name}:${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")}`;
  if (!retryIds.has(key) && retryIds.size >= 50)
    throw Object.assign(new Error("Retry outstanding updates first"), {
      code: "functions/resource-exhausted",
      details: { reason: "LEARNER_PENDING_CAPACITY" },
    });
  const pending = retryIds.get(key) ?? {
    requestId: crypto.randomUUID(),
    uncertain: false,
  };
  retryIds.set(key, pending);
  try {
    const result = await call<Record<string, unknown>, O>(name, {
      ...input,
      requestId: pending.requestId,
    });
    // Keep the receipt ID on malformed acknowledgements: the write may have
    // committed even though the response cannot establish success.
    const checked = validate ? validate(result) : result;
    retryIds.delete(key);
    window.dispatchEvent(new CustomEvent("learner:changed", { detail: uid }));
    return checked;
  } catch (error) {
    const code = (error as { code?: string }).code?.replace("functions/", "");
    // Admission runs before receipts. A denial now cannot disprove an earlier
    // commit whose acknowledgement was lost; keep that exact logical command.
    if (
      pending.uncertain &&
      (learnerActivationBlocked(error) ||
        code === "permission-denied" ||
        code === "unauthenticated")
    ) {
      throw Object.assign(
        new Error("Unconfirmed learning update", { cause: error }),
        {
          code: "functions/unknown",
        },
      );
    }
    if (
      [
        "invalid-argument",
        "permission-denied",
        "unauthenticated",
        "aborted",
        "already-exists",
        "resource-exhausted",
      ].includes(code ?? "") ||
      learnerActivationBlocked(error)
    )
      retryIds.delete(key);
    else pending.uncertain = true;
    throw error;
  }
}
export const getLearnerDashboard = (eventCursor?: string) =>
  call<Record<string, unknown>, LearnerDashboard>(
    "getLearnerDashboard",
    eventCursor ? { eventCursor } : {},
  ).then((value) => learnerDashboardSchema.parse(value));
export const getLearnerProfile = () =>
  call<Record<string, never>, LearnerProfile>("getLearnerProfile", {}).then(
    (value) => learnerProfileSchema.parse(value),
  );
export const saveLearnerProfile = (
  input: LearnerProfileInput,
  expectedRevision: number,
) =>
  command<LearnerProfile>(
    "changeLearnerProfile",
    { input, expectedRevision },
    (value) => learnerProfileSchema.parse(value),
  );
export const getProgress = () =>
  call<Record<string, never>, ProgressSummary>("getLearningProgress", {});
export const changeProgress = (input: Record<string, unknown>) =>
  command<{ saved: true; revision: number; changed: boolean }>(
    "changeLearningProgress",
    input,
  );

export function learnerError(error: unknown, vi: boolean) {
  if (learnerActivationBlocked(error))
    return vi
      ? "Hồ sơ và tiến độ chưa khả dụng cho tài khoản này."
      : "Profile and progress are not available for this account.";
  if (learnerPendingCapacity(error))
    return vi
      ? "Quá nhiều thay đổi chưa xác nhận. Sao chép nội dung đang sửa rồi tải lại trang để kiểm tra dữ liệu đã lưu."
      : "Too many unconfirmed changes. Copy your edits, then reload this page to check saved data.";
  const code = (error as { code?: string })?.code?.replace("functions/", "");
  const messages: Record<string, [string, string]> = {
    aborted: [
      "Dữ liệu đã đổi ở phiên khác. Tải bản mới rồi lưu lại; nội dung bạn nhập vẫn được giữ.",
      "Data changed in another session. Load the latest version before saving; your input is kept.",
    ],
    unavailable: [
      "Chưa kết nối được dịch vụ. Dữ liệu hiển thị có thể đã cũ. Thử lại khi có kết nối.",
      "The service is unavailable. Displayed data may be stale. Retry when connected.",
    ],
    "permission-denied": [
      "Tài khoản này chưa có quyền dùng tính năng. Hãy kiểm tra lại tài khoản.",
      "This account cannot use this feature. Check the signed-in account.",
    ],
    unauthenticated: [
      "Phiên đăng nhập đã hết. Đăng nhập lại để tiếp tục.",
      "Your session ended. Sign in again to continue.",
    ],
    "resource-exhausted": [
      "Có quá nhiều yêu cầu. Chờ một phút rồi thử lại.",
      "There are too many requests. Wait a minute and retry.",
    ],
    "invalid-argument": [
      "Thông tin chưa hợp lệ. Kiểm tra các trường và thử lại.",
      "Some information is invalid. Check the fields and retry.",
    ],
  };
  return (messages[code ?? ""] ?? uncertainMessage)[vi ? 0 : 1];
}

export function learnerActivationBlocked(error: unknown) {
  const value = error as {
    code?: string;
    details?: { reason?: string };
  } | null;
  return (
    ["functions/failed-precondition", "functions/permission-denied"].includes(
      value?.code ?? "",
    ) && value?.details?.reason === "LEARNER_NOT_ENABLED"
  );
}

export function learnerPendingCapacity(error: unknown) {
  const value = error as {
    code?: string;
    details?: { reason?: string };
  } | null;
  return (
    value?.code === "functions/resource-exhausted" &&
    value.details?.reason === "LEARNER_PENDING_CAPACITY"
  );
}

export function learnerUncertain(error: unknown) {
  if (learnerActivationBlocked(error)) return false;
  const code = (error as { code?: string })?.code?.replace("functions/", "");
  return ![
    "invalid-argument",
    "permission-denied",
    "unauthenticated",
    "aborted",
    "already-exists",
    "resource-exhausted",
    "cancelled",
  ].includes(code ?? "");
}
