import { useState } from "react";
import { useSession } from "../session";
import { Link, useSearchParams } from "react-router-dom";
import type { StudioPublication } from "../../../../packages/domain/src/studio";
import { useWords } from "./ui";
import {
  useResource,
  useCommand,
  ResourceState,
  commandId,
  type Page,
  Pager,
  useCursor,
} from "./components/Management";
import { useUnsaved } from "./components/useUnsaved";
import GoogleAction from "../components/GoogleAction";
import ComingSoon from "../components/ComingSoon";
import StudioSupport from "./StudioSupport";
import { OwnProjectLinks } from "../features/Projects";
export function InterviewWorkspace() {
  return <ComingSoon />;
}
export function RedeemAccess() {
  const { w } = useWords(),
    user = useSession(),
    [params] = useSearchParams(),
    [token] = useState(
      () => new URLSearchParams(location.hash.slice(1)).get("token") ?? "",
    ),
    a = useCommand();
  return (
    <section className="narrow studio-public">
      <h1>{w("Nhận quyền Studio", "Redeem Studio access")}</h1>
      {!user || user.isAnonymous ? (
        <GoogleAction>
          {w(
            "Đăng nhập đúng tài khoản được mời.",
            "Sign in with the designated account.",
          )}
        </GoogleAction>
      ) : (
        <>
          <p>
            {w(
              "Link chỉ dùng cho tài khoản đã được duyệt.",
              "This link is valid only for the approved account.",
            )}
          </p>
          <button
            disabled={a.busy || !params.get("id") || !token}
            onClick={() =>
              void a.execute(
                "redeemStudioAccessLink",
                { requestId: commandId(), id: params.get("id"), token },
                () => {
                  history.replaceState(
                    null,
                    "",
                    location.pathname + location.search,
                  );
                },
              )
            }
          >
            {w("Nhận quyền", "Redeem access")}
          </button>
          <Link to="/studio">{w("Mở Studio", "Open Studio")}</Link>
          {a.messages}
        </>
      )}
    </section>
  );
}
interface Enrollment {
  versionKey: string;
  title: string;
  revision: number;
  nodeStatus: { id: string; status: string }[];
}
export function VersionedProgress() {
  const user = useSession();
  if (!user || user.isAnonymous) return null;
  return <OwnProgress key={user.uid} />;
}
function OwnProgress() {
  const { w } = useWords(),
    pages = useCursor(),
    evidencePages = useCursor(),
    r = useResource<{
      enrollments: Page<Enrollment>;
      evidence: { id: string; skill: string; outcome: string }[];
      evidenceComplete: boolean;
      evidenceCursor: string | null;
    }>("getOwnVersionedProgress", {
      ...(pages.cursor ? { cursor: pages.cursor } : {}),
      ...(evidencePages.cursor ? { evidenceCursor: evidencePages.cursor } : {}),
    });
  return (
    <div className="studio-public">
      <h2>{w("Lộ trình theo phiên bản", "Versioned roadmaps")}</h2>
      <ResourceState error={r.error} loading={!r.value} reload={r.reload} />
      {r.value && (
        <>
          {r.value.enrollments.items.map((e) => (
            <p key={e.versionKey}>
              <Link to={`/published/${e.versionKey}`}>{e.title}</Link> ·{" "}
              {e.nodeStatus.filter((n) => n.status === "completed").length}{" "}
              {w("mốc tự đánh dấu hoàn thành", "steps marked complete")}
            </p>
          ))}
          <Pager
            cursor={r.value.enrollments.cursor}
            canBack={pages.canBack}
            onBack={pages.back}
            onNext={() => pages.next(r.value!.enrollments.cursor)}
          />
          <h3>{w("Kết quả đã được chấm", "Reviewed outcomes")}</h3>
          {r.value.evidence.map((e) => (
            <p key={e.id}>{e.skill}</p>
          ))}
          {!r.value.evidence.length && (
            <p>
              {w(
                "Chưa có kết quả đạt được ghi nhận.",
                "No attained outcomes have been recorded.",
              )}
            </p>
          )}
          <Pager
            cursor={r.value.evidenceCursor}
            canBack={evidencePages.canBack}
            onBack={evidencePages.back}
            onNext={() => evidencePages.next(r.value!.evidenceCursor)}
          />
        </>
      )}
      <OwnProjectLinks />
      <StudioSupport learner />
    </div>
  );
}
export function RoadmapProgress({
  publication: p,
}: {
  publication: StudioPublication;
}) {
  const user = useSession();
  if (!user || user.isAnonymous) return null;
  return (
    <RoadmapOwn key={`${user.uid}-${p.id}-${p.revision}`} publication={p} />
  );
}
function RoadmapOwn({ publication: p }: { publication: StudioPublication }) {
  const { w } = useWords(),
    r = useResource<{ enrollments: Page<Enrollment> }>(
      "getOwnVersionedProgress",
      { versionKey: `${p.id}--${p.revision}` },
    ),
    a = useCommand(),
    [status, setStatus] = useState<Record<string, string>>({}),
    key = `${p.id}--${p.revision}`,
    existing = r.value?.enrollments.items.find((e) => e.versionKey === key);
  useUnsaved(Object.keys(status).length > 0);
  return (
    <section className="studio-panel">
      <h2>{w("Tiến độ bạn tự đánh dấu", "Progress you mark yourself")}</h2>
      <ResourceState error={r.error} loading={!r.value} reload={r.reload} />
      {p.input.nodes.map((n) => (
        <label key={n.id} className="studio-check">
          <input
            type="checkbox"
            disabled={a.busy || !r.value}
            checked={
              (status[n.id] ??
                existing?.nodeStatus.find((x) => x.id === n.id)?.status) ===
              "completed"
            }
            onChange={(e) =>
              setStatus((old) => ({
                ...old,
                [n.id]: e.target.checked ? "completed" : "not-started",
              }))
            }
          />
          {n.title}
        </label>
      ))}
      <button
        disabled={a.busy || !r.value}
        onClick={() =>
          void a.execute(
            "changeOwnPublishedProgress",
            {
              requestId: commandId(),
              expectedRevision: existing?.revision ?? 0,
              versionKey: key,
              nodeStatus: p.input.nodes.map((n) => ({
                id: n.id,
                status:
                  status[n.id] ??
                  existing?.nodeStatus.find((x) => x.id === n.id)?.status ??
                  "not-started",
              })),
            },
            () => {
              setStatus({});
              r.reload();
            },
          )
        }
      >
        {existing
          ? w("Lưu tiến độ", "Save progress")
          : w("Tham gia lộ trình", "Join roadmap")}
      </button>
      {a.messages}
    </section>
  );
}
