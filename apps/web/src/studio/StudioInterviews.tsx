import { useScopeLabels } from "./components/scope-labels";
import VersionHistory from "./components/VersionHistory";
import { confirmLeave } from "./components/Management";
import { useSession } from "../session";
import { useEffect, useState } from "react";
import {
  emptyInterview,
  type InterviewMaterial,
  type InterviewRecord,
} from "../../../../packages/domain/src/studio-interviews";
import type { ManagementGrant } from "../../../../packages/domain/src/studio-management";
import { Field, useWords } from "./ui";
import {
  DataTable,
  Tabs,
  Stepper,
  useCommand,
  useResource,
  ResourceState,
  Pager,
  useCursor,
  commandId,
  type Page,
} from "./components/Management";
interface Summary {
  id: string;
  title: string;
  kind: InterviewMaterial["kind"];
  revision: number;
  status: InterviewRecord["status"];
  liveRevision: number | null;
}
export default function StudioInterviews({
  management,
  reader = false,
  onDirty = () => {},
}: {
  management: ManagementGrant;
  reader?: boolean;
  onDirty?: (dirty: boolean) => void;
}) {
  const scopeLabels = useScopeLabels();
  const user = useSession();
  const { w } = useWords(),
    [org, setOrg] = useState(management.orgs[0] ?? ""),
    [id, setId] = useState<string>(),
    [kind, setKind] = useState<"question" | "template">("question"),
    cursor = useCursor(),
    a = useCommand();
  const r = useResource<Page<Summary>>(
    "listInterviewMaterials",
    {
      orgId: org,
      releasedOnly: reader,
      kind,
      ...(cursor.cursor ? { cursor: cursor.cursor } : {}),
    },
    "",
    !!org && !id,
  );
  return (
    <>
      <h1>
        {w(
          reader ? "Tài liệu phỏng vấn" : "Phỏng vấn",
          reader ? "Interview materials" : "Interviews",
        )}
      </h1>
      <Field label={w("Tổ chức", "Organization")}>
        <select
          value={org}
          onChange={(e) => {
            if (!confirmLeave()) return;
            setOrg(e.target.value);
            setId(undefined);
            cursor.reset();
          }}
        >
          {management.orgs.map((o) => (
            <option key={o} value={o}>
              {scopeLabels.org(o)} · {o}
            </option>
          ))}
        </select>
      </Field>
      {!org ? (
        <p>
          {w(
            "Bạn chưa có tổ chức được cấp quyền.",
            "No organization access is assigned.",
          )}
        </p>
      ) : id ? (
        <InterviewEditor
          key={`${org}-${id}`}
          id={id}
          org={org}
          uid={user?.uid}
          reader={reader}
          management={management}
          onDirty={onDirty}
          onBack={() => {
            setId(undefined);
            r.reload();
          }}
        />
      ) : (
        <>
          <Tabs
            value={kind}
            onChange={(v) => {
              if (!confirmLeave()) return;
              setKind(v as typeof kind);
              cursor.reset();
            }}
            tabs={[
              ["question", w("Ngân hàng câu hỏi", "Question bank")],
              ["template", w("Mẫu phỏng vấn", "Templates")],
            ]}
          />
          {!reader && management.permissions.includes("interview-edit") && (
            <button
              disabled={a.busy}
              onClick={() =>
                void a.execute<{ id: string }>(
                  "changeInterviewMaterial",
                  {
                    requestId: commandId(),
                    id: commandId(),
                    orgId: org,
                    expectedRevision: 0,
                    action: "save",
                    input: emptyInterview(kind),
                  },
                  (v) => setId(v.id),
                )
              }
            >
              + {w("Tạo mới", "Create")}
            </button>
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
                    label: w("Tên", "Title"),
                    render: (x) => x.title || w("Chưa đặt tên", "Untitled"),
                  },
                  {
                    label: w("Trạng thái", "Status"),
                    render: (x) =>
                      reader
                        ? w("Đã phát hành", "Released")
                        : x.status === "draft"
                          ? w("Bản nháp", "Draft")
                          : x.status === "review"
                            ? w("Chờ duyệt", "In review")
                            : w("Đã duyệt", "Approved"),
                  },
                  {
                    label: w("Thao tác", "Action"),
                    render: (x) => (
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
function InterviewEditor({
  id,
  org,
  reader,
  management,
  onDirty,
  onBack,
  uid,
}: {
  id: string;
  org: string;
  uid?: string;
  reader: boolean;
  management: ManagementGrant;
  onDirty: (v: boolean) => void;
  onBack: () => void;
}) {
  const { w } = useWords(),
    r = useResource<{
      record: InterviewRecord;
      versions: { revision: number; changedAtMs: number }[];
      questions: { key: string; input: InterviewMaterial }[];
    }>("getInterviewMaterial", { id, orgId: org, releasedOnly: reader }),
    a = useCommand(),
    [input, setInput] = useState<InterviewMaterial>(),
    [languageText, setLanguageText] = useState(""),
    [step, setStep] = useState(0),
    [tab, setTab] = useState("rounds"),
    [reason, setReason] = useState(""),
    [questionKey, setQuestionKey] = useState("");
  useEffect(() => {
    if (r.value) {
      setInput(r.value.record.input);
      setLanguageText(r.value.record.input.languages.join(", "));
    }
  }, [r.value]);
  const dirty =
    !!input &&
    !!r.value &&
    (JSON.stringify(input) !== JSON.stringify(r.value.record.input) ||
      languageText !== r.value.record.input.languages.join(", "));
  useEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);
  const questionPages = useCursor();
  const pickQuestions =
    !reader &&
    input?.kind === "template" &&
    step === 1 &&
    tab === "rounds" &&
    management.permissions.includes("interview-edit");
  const questions = useResource<Page<Summary>>(
    "listInterviewMaterials",
    {
      orgId: org,
      releasedOnly: true,
      kind: "question",
      ...(questionPages.cursor ? { cursor: questionPages.cursor } : {}),
    },
    "",
    pickQuestions,
  );
  if (!input || !r.value)
    return (
      <ResourceState
        error={r.error}
        refreshing={r.refreshing}
        loading={!r.value}
        reload={r.reload}
      />
    );
  const record = r.value.record,
    update = <K extends keyof InterviewMaterial>(
      key: K,
      value: InterviewMaterial[K],
    ) => setInput({ ...input, [key]: value }),
    field = (
      key:
        | "title"
        | "role"
        | "instructions"
        | "allowedTools"
        | "aiPolicy"
        | "accommodations"
        | "rights",
      label: string,
      multi = false,
    ) => (
      <Field label={label}>
        {multi ? (
          <textarea
            rows={5}
            value={input[key]}
            onChange={(e) => update(key, e.target.value)}
          />
        ) : (
          <input
            maxLength={160}
            value={input[key]}
            onChange={(e) => update(key, e.target.value)}
          />
        )}
      </Field>
    );
  const execute = (action: string, extra: Record<string, unknown> = {}) =>
    void a.execute(
      "changeInterviewMaterial",
      {
        requestId: commandId(),
        id,
        orgId: org,
        expectedRevision: record.revision,
        action,
        ...extra,
        ...(action === "save"
          ? {
              input: {
                ...input,
                languages: languageText
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean),
              },
            }
          : {}),
      },
      () => {
        onDirty(false);
        r.reload();
      },
    );
  return (
    <>
      <button
        onClick={() => {
          if (confirmLeave()) onBack();
        }}
      >
        {w("Về danh sách", "Back to list")}
      </button>
      {!reader && <h2>{input.title || w("Tài liệu mới", "New material")}</h2>}
      {reader ? (
        <InterviewPreview input={input} questions={r.value.questions} />
      ) : (
        <>
          <Stepper
            step={step}
            onChange={setStep}
            labels={[
              w("Thông tin", "Details"),
              w("Hướng dẫn", "Instructions"),
              w("Cấu trúc", "Structure"),
              w("Xem trước", "Preview"),
              w("Duyệt & phát hành", "Review & release"),
            ]}
          />
          <fieldset
            disabled={
              a.busy ||
              !management.permissions.includes("interview-edit") ||
              record.authorUid !== uid
            }
          >
            {step === 0 && (
              <>
                {field("title", w("Tên", "Title"))}
                {field("role", w("Vị trí", "Role"))}
                <Field label={w("Cấp độ", "Level")}>
                  <select
                    value={input.level}
                    onChange={(e) =>
                      update(
                        "level",
                        e.target.value as InterviewMaterial["level"],
                      )
                    }
                  >
                    <option value="junior">Junior</option>
                    <option value="mid">Mid</option>
                    <option value="senior">Senior</option>
                  </select>
                </Field>
                <Field label={w("Thời lượng (phút)", "Duration (minutes)")}>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={input.durationMinutes}
                    onChange={(e) =>
                      update("durationMinutes", Number(e.target.value))
                    }
                  />
                </Field>
                <Field
                  label={w(
                    "Ngôn ngữ (ngăn cách bằng dấu phẩy)",
                    "Languages (comma separated)",
                  )}
                >
                  <input
                    value={languageText}
                    onChange={(e) => setLanguageText(e.target.value)}
                  />
                </Field>
                {field(
                  "rights",
                  w("Nguồn & quyền sử dụng", "Source & usage rights"),
                  true,
                )}
              </>
            )}
            {step === 1 && (
              <>
                {field("instructions", w("Hướng dẫn", "Instructions"), true)}
                {field(
                  "allowedTools",
                  w(
                    "Tài liệu & công cụ được dùng",
                    "Allowed resources & tools",
                  ),
                  true,
                )}
                {field("aiPolicy", w("Quy định dùng AI", "AI policy"), true)}
                {field(
                  "accommodations",
                  w("Điều chỉnh hỗ trợ", "Accommodations"),
                  true,
                )}
              </>
            )}
            {step === 2 && (
              <>
                <Tabs
                  value={tab}
                  onChange={setTab}
                  tabs={[
                    ["rounds", w("Vòng phỏng vấn", "Rounds")],
                    ["criteria", w("Tiêu chí chấm", "Criteria")],
                  ]}
                />
                {tab === "rounds" && input.kind === "template" && (
                  <>
                    {input.rounds.map((round, i) => (
                      <fieldset key={i}>
                        <Field label={w("Tên vòng", "Round title")}>
                          <input
                            value={round.title}
                            onChange={(e) =>
                              update(
                                "rounds",
                                input.rounds.map((x, j) =>
                                  i === j ? { ...x, title: e.target.value } : x,
                                ),
                              )
                            }
                          />
                        </Field>
                        <Field
                          label={w("Thời lượng (phút)", "Duration (minutes)")}
                        >
                          <input
                            type="number"
                            min={5}
                            max={240}
                            value={round.durationMinutes}
                            onChange={(e) =>
                              update(
                                "rounds",
                                input.rounds.map((x, j) =>
                                  i === j
                                    ? {
                                        ...x,
                                        durationMinutes: Number(e.target.value),
                                      }
                                    : x,
                                ),
                              )
                            }
                          />
                        </Field>
                        <Field
                          label={w("Câu hỏi đã phát hành", "Released question")}
                        >
                          <select
                            value={questionKey}
                            onChange={(e) => setQuestionKey(e.target.value)}
                          >
                            <option value="">
                              {w("Chọn câu hỏi", "Choose question")}
                            </option>
                            {questions.value?.items.map((q) => (
                              <option
                                key={q.id}
                                value={`${q.id}--${q.liveRevision}`}
                              >
                                {q.title}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <button
                          type="button"
                          disabled={
                            !questionKey ||
                            round.questionKeys.includes(questionKey)
                          }
                          onClick={() =>
                            update(
                              "rounds",
                              input.rounds.map((x, j) =>
                                i === j
                                  ? {
                                      ...x,
                                      questionKeys: [
                                        ...x.questionKeys,
                                        questionKey,
                                      ],
                                    }
                                  : x,
                              ),
                            )
                          }
                        >
                          {w("Thêm câu hỏi", "Add question")}
                        </button>
                        {round.questionKeys.map((key) => (
                          <p key={key}>
                            {questions.value?.items.find((q) =>
                              key.startsWith(q.id + "--"),
                            )?.title ??
                              w(
                                "Câu hỏi đã ghim phiên bản",
                                "Pinned question",
                              )}{" "}
                            <button
                              type="button"
                              onClick={() =>
                                update(
                                  "rounds",
                                  input.rounds.map((x, j) =>
                                    i === j
                                      ? {
                                          ...x,
                                          questionKeys: x.questionKeys.filter(
                                            (k) => k !== key,
                                          ),
                                        }
                                      : x,
                                  ),
                                )
                              }
                            >
                              {w("Bỏ", "Remove")}
                            </button>
                          </p>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              "rounds",
                              input.rounds.filter((_, j) => i !== j),
                            )
                          }
                        >
                          {w("Bỏ vòng", "Remove round")}
                        </button>
                      </fieldset>
                    ))}
                    <button
                      type="button"
                      disabled={input.rounds.length >= 10}
                      onClick={() =>
                        update("rounds", [
                          ...input.rounds,
                          {
                            id: `round-${input.rounds.length + 1}`,
                            title: "",
                            durationMinutes: 15,
                            questionKeys: [],
                          },
                        ])
                      }
                    >
                      + {w("Thêm vòng", "Add round")}
                    </button>
                  </>
                )}
                {tab === "rounds" && input.kind === "question" && (
                  <p>
                    {w(
                      "Câu hỏi dùng hướng dẫn ở bước trước. Thêm tiêu chí để người chấm cùng cách hiểu.",
                      "The question uses the previous instructions. Add criteria for a consistent review.",
                    )}
                  </p>
                )}
                {tab === "criteria" && (
                  <>
                    {input.criteria.map((c, i) => (
                      <fieldset key={i}>
                        <Field label={w("Tiêu chí", "Criterion")}>
                          <input
                            value={c.title}
                            onChange={(e) =>
                              update(
                                "criteria",
                                input.criteria.map((x, j) =>
                                  i === j ? { ...x, title: e.target.value } : x,
                                ),
                              )
                            }
                          />
                        </Field>
                        <Field label={w("Mô tả cách chấm", "Review guidance")}>
                          <textarea
                            value={c.description}
                            onChange={(e) =>
                              update(
                                "criteria",
                                input.criteria.map((x, j) =>
                                  i === j
                                    ? { ...x, description: e.target.value }
                                    : x,
                                ),
                              )
                            }
                          />
                        </Field>
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              "criteria",
                              input.criteria.filter((_, j) => i !== j),
                            )
                          }
                        >
                          {w("Bỏ tiêu chí", "Remove criterion")}
                        </button>
                      </fieldset>
                    ))}
                    <button
                      type="button"
                      disabled={input.criteria.length >= 30}
                      onClick={() =>
                        update("criteria", [
                          ...input.criteria,
                          {
                            id: `criterion-${input.criteria.length + 1}`,
                            title: "",
                            description: "",
                          },
                        ])
                      }
                    >
                      + {w("Thêm tiêu chí", "Add criterion")}
                    </button>
                  </>
                )}
              </>
            )}
          </fieldset>
          {pickQuestions && (
            <>
              <ResourceState
                error={questions.error}
                refreshing={questions.refreshing}
                loading={!questions.value}
                reload={questions.reload}
              />
              <Pager
                cursor={questions.value?.cursor ?? null}
                canBack={questionPages.canBack}
                onBack={questionPages.back}
                onNext={() =>
                  questionPages.next(questions.value?.cursor ?? null)
                }
              />
            </>
          )}
          {step === 3 && (
            <InterviewPreview input={input} questions={r.value.questions} />
          )}
          <div className="studio-actions">
            {management.permissions.includes("interview-edit") &&
              record.authorUid === uid && (
                <button
                  disabled={a.busy}
                  onClick={() => execute("save", { input })}
                >
                  {w("Lưu nháp", "Save draft")}
                </button>
              )}
            {step === 4 && (
              <>
                {record.status === "draft" &&
                  management.permissions.includes("interview-edit") &&
                  record.authorUid === uid && (
                    <button
                      disabled={dirty || a.busy}
                      onClick={() => execute("submit")}
                    >
                      {w("Gửi duyệt", "Request review")}
                    </button>
                  )}
                {record.status === "review" &&
                  management.permissions.includes("interview-review") &&
                  record.authorUid !== uid && (
                    <>
                      <button
                        disabled={dirty || a.busy}
                        onClick={() => execute("approve")}
                      >
                        {w("Duyệt", "Approve")}
                      </button>
                      <Field label={w("Lý do cần sửa", "Reason for changes")}>
                        <textarea
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </Field>
                      <button
                        disabled={!reason || a.busy}
                        onClick={() => execute("return", { reason })}
                      >
                        {w("Yêu cầu sửa", "Request changes")}
                      </button>
                    </>
                  )}
                {record.status === "approved" &&
                  management.permissions.includes("interview-release") &&
                  record.authorUid !== uid && (
                    <button
                      disabled={
                        dirty ||
                        a.busy ||
                        record.liveRevision === record.revision
                      }
                      onClick={() => execute("release")}
                    >
                      {w("Phát hành nội bộ", "Release internally")}
                    </button>
                  )}
              </>
            )}
          </div>
          {step === 4 && (
            <VersionHistory
              key={record.revision}
              name="getInterviewMaterial"
              data={{ orgId: org, id, releasedOnly: false }}
              disabled={
                a.busy ||
                dirty ||
                !management.permissions.includes("interview-edit")
              }
              onRestore={(revision) =>
                execute("restore", { restoreRevision: revision })
              }
            />
          )}
        </>
      )}
      {a.messages}
    </>
  );
}
function InterviewPreview({
  input,
  questions = [],
}: {
  input: InterviewMaterial;
  questions?: { key: string; input: InterviewMaterial }[];
}) {
  const { w } = useWords();
  return (
    <article className="studio-panel studio-content-view">
      <h2>{input.title}</h2>
      <p>
        {input.role} ·{" "}
        {input.level === "junior"
          ? w("Sơ cấp", "Junior")
          : input.level === "mid"
            ? w("Trung cấp", "Mid-level")
            : w("Cao cấp", "Senior")}{" "}
        · {input.durationMinutes} {w("phút", "minutes")}
      </p>
      <p className="studio-prose">{input.instructions}</p>
      <h3>{w("Tài liệu & công cụ", "Resources & tools")}</h3>
      <p>{input.allowedTools}</p>
      <h3>{w("Quy định dùng AI", "AI policy")}</h3>
      <p>{input.aiPolicy}</p>
      {input.accommodations && (
        <>
          <h3>{w("Điều chỉnh hỗ trợ", "Accommodations")}</h3>
          <p>{input.accommodations}</p>
        </>
      )}
      {input.rounds.map((r) => (
        <section key={r.id}>
          <h3>
            {r.title} · {r.durationMinutes} {w("phút", "minutes")}
          </h3>
          {r.questionKeys.map((key) => {
            const q = questions.find((q) => q.key === key);
            return q ? (
              <details key={key}>
                <summary>{q.input.title}</summary>
                <p className="studio-prose">{q.input.instructions}</p>
                {q.input.criteria.map((c) => (
                  <p key={c.id}>
                    {c.title}: {c.description}
                  </p>
                ))}
              </details>
            ) : null;
          })}
          <p>
            {r.questionKeys.length}{" "}
            {w("câu hỏi đã ghim phiên bản", "pinned questions")}
          </p>
        </section>
      ))}
      {input.criteria.map((c) => (
        <section key={c.id}>
          <h3>{c.title}</h3>
          <p>{c.description}</p>
        </section>
      ))}
    </article>
  );
}
