import { useUnsaved } from "./components/useUnsaved";
import StaffPicker from "./components/StaffPicker";
import { confirmLeave } from "./components/Management";
import { useState } from "react";
import type {
  ManagementGrant,
  SupportCase,
} from "../../../../packages/domain/src/studio-management";
import { Field, useWords } from "./ui";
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
interface CaseSummary {
  id: string;
  category: string;
  track: string;
  status: string;
  revision: number;
  atMs: number;
  assigned?: boolean;
}
export default function StudioSupport({
  management,
  learner = false,
}: {
  management?: ManagementGrant;
  learner?: boolean;
}) {
  const { w, en } = useWords(),
    [tab, setTab] = useState(
      learner
        ? "own"
        : management?.permissions.includes("support-dispatch")
          ? "triage"
          : "assigned",
    ),
    [id, setId] = useState<string>(),
    [assignee, setAssignee] = useState(""),
    [assignment, setAssignment] = useState<CaseSummary>(),
    [reason, setReason] = useState(""),
    [hours, setHours] = useState(24),
    [assigneeExpiry, setAssigneeExpiry] = useState(0),
    cursor = useCursor(),
    a = useCommand(),
    r = useResource<Page<CaseSummary>>(
      tab === "own"
        ? "listOwnSupportCases"
        : tab === "triage"
          ? "listSupportTriage"
          : "listAssignedSupportCases",
      { ...(cursor.cursor ? { cursor: cursor.cursor } : {}) },
    );
  const tabs: [string, string][] = [];
  if (learner) tabs.push(["own", w("Yêu cầu của bạn", "Your requests")]);
  if (management?.permissions.includes("support-dispatch"))
    tabs.push(["triage", w("Phân công", "Assignments")]);
  if (management?.permissions.includes("support"))
    tabs.push(["assigned", w("Đang phụ trách", "Assigned to you")]);
  return (
    <>
      {learner ? (
        <h2>{w("Hỗ trợ", "Support")}</h2>
      ) : (
        <h1>{w("Hỗ trợ", "Support")}</h1>
      )}
      <Tabs
        value={tab}
        onChange={(v) => {
          if (!confirmLeave()) return;
          setTab(v);
          setId(undefined);
          cursor.reset();
        }}
        tabs={tabs}
      />
      {id ? (
        <SupportDetail
          key={id}
          id={id}
          staff={!learner}
          onBack={() => {
            setId(undefined);
            r.reload();
          }}
        />
      ) : (
        <>
          {learner && <OpenCase onSaved={r.reload} />}{" "}
          {tab === "triage" && assignment && (
            <section className="studio-panel" data-studio-dirty>
              <h2>
                {w("Phân công yêu cầu", "Assign request")} #
                {assignment.id.slice(0, 8)}
              </h2>
              <StaffPicker
                kind="support"
                track={assignment.track}
                resourceId={assignment.id}
                value={assignee}
                onChange={(uid, expiry) => {
                  setAssignee(uid);
                  setAssigneeExpiry(expiry ?? 0);
                }}
              />
              <Field label={w("Hạn truy cập (giờ)", "Access duration (hours)")}>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                />
              </Field>
              {assignee && (
                <p>
                  {w("Quyền đọc đến", "Read access until")}{" "}
                  {new Date(
                    Math.min(Date.now() + hours * 3600000, assigneeExpiry),
                  ).toLocaleString(en ? "en-US" : "vi-VN")}
                </p>
              )}
              <Field label={w("Lý do phân công", "Assignment reason")}>
                <input
                  value={reason}
                  minLength={5}
                  maxLength={1000}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              <button
                disabled={a.busy || !assignee || reason.length < 5}
                onClick={() =>
                  void a.execute(
                    "assignSupportCase",
                    {
                      requestId: commandId(),
                      id: assignment.id,
                      expectedRevision: assignment.revision,
                      assigneeUid: assignee,
                      accessUntilMs: Math.min(
                        Date.now() + hours * 3600000,
                        assigneeExpiry,
                      ),
                      reason,
                    },
                    () => {
                      setAssignment(undefined);
                      setAssignee("");
                      r.reload();
                    },
                  )
                }
              >
                {w("Lưu phân công", "Save assignment")}
              </button>
            </section>
          )}
          {a.messages}
          <ResourceState
            error={r.error}
            refreshing={r.refreshing}
            loading={!r.value}
            reload={r.reload}
          />
          {r.value && (
            <>
              <DataTable
                rows={r.value.items}
                columns={[
                  {
                    label: w("Yêu cầu", "Request"),
                    render: (x) => (
                      <>
                        <strong>
                          {x.category === "content"
                            ? w("Nội dung", "Content")
                            : x.category === "progress"
                              ? w("Tiến độ", "Progress")
                              : w("Kỹ thuật", "Technical")}
                        </strong>
                        <small>
                          {x.track} · #{x.id.slice(0, 8)}
                        </small>
                      </>
                    ),
                  },
                  {
                    label: w("Trạng thái", "Status"),
                    render: (x) =>
                      x.status === "closed"
                        ? w("Đã đóng", "Closed")
                        : x.assigned
                          ? w("Đã phân công", "Assigned")
                          : w("Đang mở", "Open"),
                  },
                  {
                    label: w("Ngày gửi", "Created"),
                    render: (x) =>
                      new Date(x.atMs).toLocaleString(en ? "en-US" : "vi-VN"),
                  },
                  {
                    label: w("Thao tác", "Action"),
                    render: (x) =>
                      tab === "triage" ? (
                        <button
                          disabled={a.busy}
                          onClick={() => {
                            if (!confirmLeave()) return;
                            setReason("");
                            setHours(24);
                            setAssignment(x);
                            setAssignee("");
                          }}
                        >
                          {w("Chọn người phụ trách", "Choose assignee")}
                        </button>
                      ) : (
                        <button onClick={() => setId(x.id)}>
                          {w("Mở", "Open")}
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
      )}
    </>
  );
}
function OpenCase({ onSaved }: { onSaved: () => void }) {
  const { w } = useWords(),
    [category, setCategory] = useState("technical"),
    [openedOnce, setOpenedOnce] = useState(false),
    [versionKey, setVersionKey] = useState(""),
    [track, setTrack] = useState("dsa"),
    [message, setMessage] = useState(""),
    a = useCommand(),
    versionPages = useCursor(),
    projectPages = useCursor(),
    projects = useResource<
      Page<{ versionKey: string; title: string; track: string }>
    >(
      "listOwnProjectWork",
      {
        ...(projectPages.cursor ? { cursor: projectPages.cursor } : {}),
      },
      "",
      openedOnce,
    ),
    versions = useResource<{
      enrollments: Page<{ versionKey: string; title: string; track: string }>;
    }>(
      "getOwnVersionedProgress",
      {
        ...(versionPages.cursor ? { cursor: versionPages.cursor } : {}),
      },
      "",
      openedOnce,
    );
  const choices = [
    ...(versions.value?.enrollments.items ?? []),
    ...(projects.value?.items ?? []),
  ].filter(
    (v, i, all) => all.findIndex((x) => x.versionKey === v.versionKey) === i,
  );
  return (
    <details
      className="studio-panel"
      onToggle={(event) => {
        if (event.currentTarget.open) setOpenedOnce(true);
      }}
    >
      <summary>{w("Gửi yêu cầu hỗ trợ", "Request support")}</summary>
      <SupportDraftGuard dirty={!!message} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.execute(
            "openOwnSupportCase",
            {
              requestId: commandId(),
              input: { category, versionKey, track, message },
            },
            () => {
              setMessage("");
              onSaved();
            },
          );
        }}
      >
        <fieldset disabled={a.busy}>
          <Field label={w("Nội dung đang học", "Learning version")}>
            <select
              required
              value={versionKey}
              onChange={(e) => {
                setVersionKey(e.target.value);
                setTrack(
                  choices.find((x) => x.versionKey === e.target.value)?.track ??
                    "dsa",
                );
              }}
            >
              <option value="">{w("Chọn phiên bản", "Choose version")}</option>
              {choices.map((x) => (
                <option key={x.versionKey} value={x.versionKey}>
                  {x.title}
                </option>
              ))}
            </select>
          </Field>
          <ResourceState
            error={versions.error || projects.error}
            refreshing={versions.refreshing || projects.refreshing}
            loading={openedOnce && (!versions.value || !projects.value)}
            reload={() => {
              versions.reload();
              projects.reload();
            }}
          />
          <p>{w("Lộ trình", "Roadmaps")}</p>
          <Pager
            cursor={versions.value?.enrollments.cursor ?? null}
            canBack={versionPages.canBack}
            onBack={versionPages.back}
            onNext={() =>
              versionPages.next(versions.value?.enrollments.cursor ?? null)
            }
          />
          <p>{w("Dự án", "Projects")}</p>
          <Pager
            cursor={projects.value?.cursor ?? null}
            canBack={projectPages.canBack}
            onBack={projectPages.back}
            onNext={() => projectPages.next(projects.value?.cursor ?? null)}
          />
          <Field label={w("Vấn đề", "Issue")}>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="technical">{w("Kỹ thuật", "Technical")}</option>
              <option value="content">{w("Nội dung", "Content")}</option>
              <option value="progress">{w("Tiến độ", "Progress")}</option>
            </select>
          </Field>
          <Field
            label={w("Bạn gặp vấn đề gì?", "What went wrong?")}
            hint={w(
              "Chỉ gửi thông tin cần hỗ trợ. Không gửi mật khẩu hoặc dữ liệu riêng của người khác.",
              "Share only what support needs. Do not include passwords or another person’s private data.",
            )}
          >
            <textarea
              required
              minLength={5}
              maxLength={3000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>
          <button>{w("Gửi yêu cầu", "Send request")}</button>
        </fieldset>
        {a.messages}
      </form>
    </details>
  );
}
function SupportDetail({
  id,
  staff,
  onBack,
}: {
  id: string;
  staff: boolean;
  onBack: () => void;
}) {
  const { w, en } = useWords(),
    [body, setBody] = useState(""),
    [internal, setInternal] = useState(false),
    [action, setAction] = useState("note"),
    [notesCursor, setNotesCursor] = useState<string>(),
    r = useResource<{
      case: SupportCase & { assigned: boolean; assigneeName: string | null };
      notes: Page<{
        speaker: "you" | "learner" | "support";
        id: string;
        body: string;
        internal: boolean;
        atMs: number;
      }>;
      progress: {
        source: string;
        enrollment: {
          versionKey: string;
          nodeStatus: { id: string; status: string }[];
          changedAtMs: number;
        }[];
        projects: {
          versionKey: string;
          milestoneIds: string[];
          changedAtMs: number;
        }[];
      };
    }>("getSupportCase", { id, ...(notesCursor ? { notesCursor } : {}) }),
    a = useCommand();
  return (
    <>
      {!staff && <SupportDraftGuard dirty={!!body} />}
      <button
        onClick={() => {
          if (!staff && body) {
            if (
              window.confirm(
                w(
                  "Phần đang sửa chưa được lưu. Rời trang?",
                  "Your edits have not been saved. Leave this page?",
                ),
              )
            )
              onBack();
          } else if (confirmLeave()) onBack();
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
      {r.value && (
        <>
          <section className="studio-panel">
            <h2>{w("Nội dung yêu cầu", "Request details")}</h2>
            <p className="studio-prose">{r.value.case.message}</p>
            <p>
              {r.value.case.assigned
                ? w(
                    "Đã có người phụ trách.",
                    "An assignee is handling this request.",
                  )
                : w("Đang chờ phân công.", "Awaiting assignment.")}
            </p>
            {staff && (
              <details>
                <summary>
                  {w(
                    "Tiến độ người học tự đánh dấu",
                    "Related progress · Self-reported",
                  )}
                </summary>
                {r.value.progress.enrollment.map((x) => (
                  <p key={x.versionKey}>
                    {x.nodeStatus?.filter((n) => n.status === "completed")
                      .length ?? 0}{" "}
                    {w(
                      "mốc đã tự đánh dấu hoàn thành",
                      "steps marked complete",
                    )}
                  </p>
                ))}
                {r.value.progress.projects.map((x) => (
                  <p key={x.versionKey}>
                    {x.milestoneIds.length}{" "}
                    {w(
                      "mốc dự án đã tự đánh dấu",
                      "project milestones marked complete",
                    )}
                  </p>
                ))}
              </details>
            )}
          </section>
          <h3>{w("Trao đổi", "Conversation")}</h3>
          {r.value.notes.items.map((n) => (
            <section key={n.id} className="studio-panel">
              <small>
                {new Date(n.atMs).toLocaleString(en ? "en-US" : "vi-VN")} ·{" "}
                {n.internal
                  ? w("Ghi chú nội bộ", "Internal note")
                  : n.speaker === "you"
                    ? w("Bạn", "You")
                    : n.speaker === "learner"
                      ? w("Người học", "Learner")
                      : w("Hỗ trợ", "Support")}
              </small>
              <p className="studio-prose">{n.body}</p>
            </section>
          ))}
          {r.value.notes.cursor && (
            <button onClick={() => setNotesCursor(r.value!.notes.cursor!)}>
              {w("Xem tiếp", "Next messages")}
            </button>
          )}
          <form
            className="studio-panel"
            onSubmit={(e) => {
              e.preventDefault();
              void a.execute(
                "changeSupportCase",
                {
                  requestId: commandId(),
                  id,
                  expectedRevision: r.value!.case.revision,
                  action,
                  body,
                  internal,
                },
                () => {
                  setBody("");
                  setNotesCursor(undefined);
                  r.reload();
                },
              );
            }}
          >
            <fieldset disabled={a.busy}>
              <Field label={w("Phản hồi", "Reply")}>
                <textarea
                  required
                  maxLength={3000}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </Field>
              {staff && (
                <label className="studio-check">
                  <input
                    type="checkbox"
                    checked={internal}
                    onChange={(e) => setInternal(e.target.checked)}
                  />
                  {w("Ghi chú nội bộ", "Internal note")}
                </label>
              )}
              <Field label={w("Thao tác", "Action")}>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                >
                  <option value="note">
                    {w("Gửi phản hồi", "Send reply")}
                  </option>
                  {r.value.case.status === "closed" ? (
                    <option value="reopen">
                      {w("Mở lại yêu cầu", "Reopen request")}
                    </option>
                  ) : (
                    <option value="close">
                      {w("Đóng yêu cầu", "Close request")}
                    </option>
                  )}
                </select>
              </Field>
              <button>{w("Lưu", "Save")}</button>
            </fieldset>
            {a.messages}
          </form>
        </>
      )}
    </>
  );
}

function SupportDraftGuard({ dirty }: { dirty: boolean }) {
  useUnsaved(dirty);
  return null;
}
