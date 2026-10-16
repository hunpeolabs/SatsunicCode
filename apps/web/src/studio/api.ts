import { httpsCallable } from "firebase/functions";
import { functions, studioAppCheckConfigured } from "../firebase";
import type {
  StudioGrant,
  StudioInput,
  StudioRecord,
  StudioSummary,
  StudioSource,
  StudioPublication,
} from "../../../../packages/domain/src/studio";
export interface StudioDetail {
  record: StudioRecord;
  previewDependencies: StudioPublication["dependencies"];
  publicationsCursor: number | null;
  publications: { revision: number; publishedAtMs: number }[];
}
export interface Overview {
  complete: boolean;
  historyComplete: boolean;
  computedAtMs: number;
  total: number | null;
  groups: {
    kind: StudioInput["kind"];
    draft: number;
    review: number;
    approved: number;
    published: number;
  }[];
  history: { day: string; count: number }[];
  events: {
    action: string;
    contentId: string;
    revision: number;
    atMs: number;
  }[];
}
export interface StudioList {
  items: StudioSummary[];
  cursor: { title: string; id: string } | null;
}
export const studioApi = {
  catalog: (data: {
    kind?: StudioInput["kind"];
    search?: string;
    cursor?: StudioList["cursor"];
  }) =>
    call<{ items: StudioSource[]; cursor: StudioList["cursor"] }>(
      "listStudioCatalog",
      data,
    ),
  session: () => call<{ access: StudioGrant }>("getStudioSession", {}),
  list: (data: {
    kind?: StudioInput["kind"];
    search?: string;
    reviewOnly?: boolean;
    publishedOnly?: boolean;
    cursor?: StudioList["cursor"];
  }) => call<StudioList>("listStudioContent", data),
  detail: (id: string, beforeRevision?: number) =>
    call<StudioDetail>("getStudioContent", {
      id,
      ...(beforeRevision ? { beforeRevision } : {}),
    }),
  overview: () => call<Overview>("getStudioOverview", {}),
  change: (command: StudioChange) =>
    call<{ id: string; revision: number; status: StudioRecord["status"] }>(
      "changeStudioContent",
      command,
    ),
};
export interface StudioChange {
  requestId: string;
  id: string;
  expectedRevision: number;
  action: "save" | "submit" | "approve" | "return" | "publish" | "restore";
  input?: StudioInput;
  reason?: string;
  restoreRevision?: number;
  expectedDependencyKeys?: string[];
}
export async function call<T>(name: string, data: unknown): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    throw { code: "studio/offline" };
  if (!studioAppCheckConfigured) throw { code: "studio/not-configured" };
  return (
    await httpsCallable<unknown, T>(functions, name, { timeout: 30_000 })(data)
  ).data;
}
export function studioError(error: unknown, en: boolean): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code).replace("functions/", "")
      : "";
  const messages: Record<string, [string, string]> = {
    "studio/offline": [
      "Đang mất kết nối. Kết nối lại rồi thử lại; phần đang sửa vẫn được giữ.",
      "You are offline. Reconnect and try again; your edits are kept.",
    ],
    "studio/not-configured": [
      "Studio chưa được mở trên môi trường này.",
      "Studio is not activated in this environment.",
    ],
    "permission-denied": [
      "Bạn không có quyền thực hiện việc này.",
      "You do not have access to this action.",
    ],
    unauthenticated: ["Đăng nhập để tiếp tục.", "Sign in to continue."],
    aborted: [
      "Nội dung đã thay đổi ở nơi khác. Giữ phần đang sửa và tải bản mới để so sánh.",
      "Content changed elsewhere. Keep your edits and load the latest version to compare.",
    ],
    "already-exists": [
      "Đường dẫn hoặc yêu cầu đã được dùng. Kiểm tra lại trước khi gửi.",
      "The URL or request is already in use. Check before submitting.",
    ],
    "failed-precondition": [
      "Chưa thể thực hiện. Kiểm tra nội dung, liên kết và trạng thái duyệt.",
      "This action is not ready. Check content, links and review status.",
    ],
    "invalid-argument": [
      "Kiểm tra lại các trường trước khi gửi.",
      "Check the fields before submitting.",
    ],
    unavailable: [
      "Chưa kết nối được Studio. Phần đang sửa vẫn ở đây.",
      "Studio is unavailable. Your edits are still here.",
    ],
    "resource-exhausted": [
      "Bạn vừa thực hiện nhiều thay đổi. Chờ một phút rồi thử lại.",
      "Too many changes. Wait a minute and try again.",
    ],
    "not-found": ["Không tìm thấy nội dung.", "Content not found."],
  };
  return (messages[code] ?? [
    "Chưa xác nhận được kết quả. Giữ phần đang sửa và thử lại cùng yêu cầu.",
    "The result could not be confirmed. Keep your edits and retry the same request.",
  ])[en ? 1 : 0];
}

export function studioReadError(error: unknown, en: boolean): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code).replace("functions/", "")
      : "";
  if (
    [
      "studio/not-configured",
      "permission-denied",
      "unauthenticated",
      "not-found",
    ].includes(code)
  )
    return studioError(error, en);
  return en
    ? "Data could not be loaded. Try again."
    : "Chưa tải được dữ liệu. Thử lại.";
}
