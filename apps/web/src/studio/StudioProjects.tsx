import StudioCurriculum from "./StudioCurriculum";
import StaffPicker from "./components/StaffPicker";
import { confirmLeave } from "./components/Management";
import { useState } from "react";
import type {
  StudioGrant,
  StudioPublication,
} from "../../../../packages/domain/src/studio";
import type {
  ProjectAttempt,
  ProjectReviewRecord,
} from "../../../../packages/domain/src/studio-projects";
import { Field, useWords } from "./ui";
import StudioLibrary from "./StudioLibrary";
import {
  DataTable,
  Tabs,
  useCommand,
  useResource,
  ResourceState,
  Pager,
  useCursor,
  commandId,
  type Page,
} from "./components/Management";
import type { ManagementGrant } from "../../../../packages/domain/src/studio-management";
const resultLabels = {
  met: ["Đạt", "Met"],
  partial: ["Đạt một phần", "Partially met"],
  "not-met": ["Chưa đạt", "Not met"],
  "not-observed": ["Chưa quan sát được", "Not observed"],
} as const;
export default function StudioProjects({
  access,
  management,
  onOpen,
}: {
  access: StudioGrant | null;
  management: ManagementGrant | null;
  onOpen: (id: string) => void;
}) {
  const { w } = useWords(),
    [tab, setTab] = useState(
      access
        ? "curriculum"
        : management?.permissions.includes("project-dispatch")
          ? "dispatch"
          : "review",
    ),
    [selected, setSelected] = useState<string>();
  const tabs: [string, string][] = [];
  if (access)
    tabs.push(
      ["curriculum", w("Chặng học", "Learning stages")],
      ["content", w("Dự án & bài thực hành", "Projects & labs")],
    );
  if (management?.permissions.includes("project-dispatch"))
    tabs.push(["dispatch", w("Phân công", "Assignments")]);
  if (management?.permissions.includes("project-review"))
    tabs.push(["review", w("Bài cần chấm", "Assigned attempts")]);
  return (
    <>
      <div className="studio-heading">
        <div>
          <h1>AI Builder</h1>
          <p>
            {w(
              "Chương trình học hiện tại, dự án và kết quả đánh giá.",
              "Current curriculum, projects and assessment results.",
            )}
          </p>
        </div>
      </div>
      <Tabs
        tabs={tabs}
        value={tab}
        onChange={(v) => {
          if (!confirmLeave()) return;
          setTab(v);
          setSelected(undefined);
        }}
      />
      {tab === "curriculum" && access ? (
        <StudioCurriculum access={access} />
      ) : tab === "content" && access ? (
        <StudioLibrary
          embedded
          access={access}
          reviewOnly={false}
          onOpen={onOpen}
          initialKind="project"
        />
      ) : selected ? (
        <AttemptReview id={selected} onBack={() => setSelected(undefined)} />
      ) : (
        <AttemptQueue
          key={tab}
          assignedOnly={tab === "review"}
          onOpen={setSelected}
        />
      )}
    </>
  );
}
function AttemptQueue({
  assignedOnly,
  onOpen,
}: {
  assignedOnly: boolean;
  onOpen: (id: string) => void;
}) {
  const { w, en } = useWords(),
    cursor = useCursor(),
    r = useResource<
      Page<{
        id: string;
        title: string;
        track: string;
        status: string;
        revision: number;
        atMs: number;
        canAssign: boolean;
      }>
    >("listProjectAttempts", {
      assignedOnly,
      ...(cursor.cursor ? { cursor: cursor.cursor } : {}),
    }),
    [reviewer, setReviewer] = useState(""),
    [assignment, setAssignment] = useState<{
      id: string;
      track: string;
      revision: number;
    }>(),
    a = useCommand();
  return (
    <>
      {a.messages}
      <ResourceState
        error={r.error}
        refreshing={r.refreshing}
        loading={!r.value}
        reload={r.reload}
      />
      {!assignedOnly && assignment && (
        <section className="studio-panel">
          <h3>{w("Phân công người chấm", "Assign reviewer")}</h3>
          <StaffPicker
            kind="project"
            track={assignment.track}
            resourceId={assignment.id}
            value={reviewer}
            onChange={setReviewer}
          />
          <button
            disabled={a.busy || !reviewer}
            onClick={() =>
              void a.execute(
                "assignProjectReviewer",
                {
                  requestId: commandId(),
                  id: assignment.id,
                  expectedRevision: assignment.revision,
                  reviewerUid: reviewer,
                },
                () => {
                  setAssignment(undefined);
                  setReviewer("");
                  r.reload();
                },
              )
            }
          >
            {w("Lưu phân công", "Save assignment")}
          </button>
        </section>
      )}
      {r.value && (
        <>
          <DataTable
            rows={r.value.items}
            columns={[
              {
                label: w("Dự án", "Project"),
                render: (x) => (
                  <>
                    <strong>{x.title}</strong>
                    <small>{x.track}</small>
                  </>
                ),
              },
              {
                label: w("Trạng thái", "Status"),
                render: (x) =>
                  x.status === "reviewed"
                    ? w("Đã chấm", "Reviewed")
                    : x.status === "assigned"
                      ? w("Đã phân công", "Assigned")
                      : w("Chờ phân công", "Needs assignment"),
              },
              {
                label: w("Ngày nộp", "Submitted"),
                render: (x) =>
                  new Date(x.atMs).toLocaleDateString(en ? "en-US" : "vi-VN"),
              },
              {
                label: w("Thao tác", "Action"),
                render: (x) =>
                  assignedOnly ? (
                    <button onClick={() => onOpen(x.id)}>
                      {w("Xem & chấm", "Review")}
                    </button>
                  ) : x.canAssign === false ? (
                    <span>
                      {w(
                        "Bài của bạn cần người khác phân công.",
                        "Someone else must assign your submission.",
                      )}
                    </span>
                  ) : (
                    <button
                      disabled={a.busy || x.status === "reviewed"}
                      onClick={() => {
                        setAssignment(x);
                        setReviewer("");
                      }}
                    >
                      {w("Chọn người chấm", "Choose reviewer")}
                    </button>
                  ),
              },
            ]}
          />
          <Pager
            cursor={r.value.cursor}
            canBack={cursor.canBack}
            onBack={cursor.back}
            onNext={() => cursor.next(r.value!.cursor)}
          />
        </>
      )}
    </>
  );
}
function AttemptReview({ id, onBack }: { id: string; onBack: () => void }) {
  const { w, en } = useWords(),
    reviewPages = useCursor(),
    r = useResource<{
      attempt: ProjectAttempt;
      publication: StudioPublication;
      reviews: ProjectReviewRecord[];
      reviewsCursor: string | null;
    }>("getProjectAttempt", {
      id,
      ...(reviewPages.cursor ? { cursor: reviewPages.cursor } : {}),
    }),
    a = useCommand(),
    [feedback, setFeedback] = useState(""),
    [results, setResults] = useState<
      Record<string, { result: keyof typeof resultLabels; feedback: string }>
    >({}),
    [assetError, setAssetError] = useState("");
  const attempt = r.value?.attempt,
    p = r.value?.publication.input.project;
  async function download(assetId: string) {
    try {
      const { call } = await import("./api");
      const data = await call<{
        asset: { name: string; mime: string };
        base64: string;
      }>("getScopedAsset", { id: assetId, attemptId: id });
      const bytes = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0)),
        url = URL.createObjectURL(new Blob([bytes], { type: data.asset.mime }));
      const link = document.createElement("a");
      link.href = url;
      link.download = data.asset.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setAssetError(
        w(
          "Chưa tải được tệp. Thử lại.",
          "File could not be loaded. Try again.",
        ),
      );
    }
  }
  return (
    <>
      <button
        onClick={() => {
          if (confirmLeave()) onBack();
        }}
      >
        {w("Về danh sách", "Back to list")}
      </button>
      <ResourceState
        error={r.error}
        refreshing={r.refreshing}
        loading={!r.value}
        reload={r.reload}
      />
      {attempt && p && (
        <section className="studio-panel">
          <h2>{attempt.title}</h2>
          <a
            href={attempt.submission.repository}
            target="_blank"
            rel="noreferrer"
          >
            {w("Repo đã nộp", "Submitted repository")}
          </a>
          <p>
            {w("Commit", "Commit")}: <code>{attempt.submission.commit}</code>
          </p>
          {attempt.submission.milestones.map((m) => (
            <section key={m.id}>
              <h3>{p.milestones.find((x) => x.id === m.id)?.title ?? m.id}</h3>
              <p>{m.evidence}</p>
            </section>
          ))}
          {attempt.artifactHashes.map((x) => (
            <button key={x.id} onClick={() => void download(x.id)}>
              {w("Tải minh chứng", "Download artifact")}
            </button>
          ))}
          {assetError && <p role="alert">{assetError}</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void a.execute(
                "reviewProjectAttempt",
                {
                  requestId: commandId(),
                  id,
                  expectedRevision: attempt.revision,
                  review: {
                    results: p.criteria.map((c) => ({
                      id: c.id,
                      ...(results[c.id] ?? {
                        result: "not-observed",
                        feedback: "",
                      }),
                    })),
                    feedback,
                    ...(attempt.latestReviewId
                      ? { supersedesReviewId: attempt.latestReviewId }
                      : {}),
                  },
                },
                () => {
                  r.reload();
                  setFeedback("");
                },
              );
            }}
          >
            <fieldset disabled={a.busy}>
              {p.criteria.map((c) => (
                <section key={c.id}>
                  <h3>{c.title}</h3>
                  <p>{c.description}</p>
                  <Field label={w("Kết quả", "Result")}>
                    <select
                      value={results[c.id]?.result ?? "not-observed"}
                      onChange={(e) =>
                        setResults((s) => ({
                          ...s,
                          [c.id]: {
                            result: e.target.value as keyof typeof resultLabels,
                            feedback: s[c.id]?.feedback ?? "",
                          },
                        }))
                      }
                    >
                      {Object.entries(resultLabels).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label[en ? 1 : 0]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label={w("Nhận xét tiêu chí", "Criterion feedback")}>
                    <textarea
                      value={results[c.id]?.feedback ?? ""}
                      maxLength={2000}
                      onChange={(e) =>
                        setResults((s) => ({
                          ...s,
                          [c.id]: {
                            result: s[c.id]?.result ?? "not-observed",
                            feedback: e.target.value,
                          },
                        }))
                      }
                    />
                  </Field>
                </section>
              ))}
              <Field label={w("Phản hồi chung", "Overall feedback")}>
                <textarea
                  required
                  maxLength={4000}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </Field>
              <p>
                {w(
                  "Lưu phản hồi tạo lượt chấm mới. Kết quả đã đạt phụ thuộc điều kiện của từng mốc.",
                  "Saving creates a new review. Attained outcomes follow each milestone’s completion rules.",
                )}
              </p>
              <button>
                {attempt.latestReviewId
                  ? w("Lưu bản sửa kết quả", "Save corrected review")
                  : w("Gửi phản hồi", "Submit review")}
              </button>
            </fieldset>
          </form>
          {a.messages}
          <h3>{w("Lịch sử chấm", "Review history")}</h3>
          <Pager
            cursor={r.value!.reviewsCursor}
            canBack={reviewPages.canBack}
            onBack={reviewPages.back}
            onNext={() => reviewPages.next(r.value!.reviewsCursor)}
          />
          {r.value!.reviews.map((review) => (
            <details key={review.id}>
              <summary>
                {new Date(review.atMs).toLocaleString(en ? "en-US" : "vi-VN")}
              </summary>
              <p>{review.feedback}</p>
              {review.results.map((x) => (
                <p key={x.id}>
                  {p.criteria.find((c) => c.id === x.id)?.title}:{" "}
                  {resultLabels[x.result][en ? 1 : 0]} — {x.feedback}
                </p>
              ))}
            </details>
          ))}
        </section>
      )}
    </>
  );
}
